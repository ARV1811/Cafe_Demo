"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { diningSessionService, tableService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useCartStore, useOrderStore, useTableStore, useUIStore } from "@/store";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { cafeRepository as repo } from "@/repositories/cafeRepository";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { ConsolidatedBill } from "@/types";

/**
 * Manages table QR identification, persistent Dining Session lifecycle,
 * live session bill stats, and continuous Dine-In ordering without checkout redirect.
 */
export function useTableSession() {
  const searchParams = useSearchParams();
  const queryTable = searchParams.get("table");
  const queryWaiterMode = searchParams.get("waiterMode");

  const tableNumber = useTableStore((s) => s.tableNumber);
  const tableDetails = useTableStore((s) => s.tableDetails);
  const activeSession = useTableStore((s) => s.activeSession);
  const lastPlacedOrder = useTableStore((s) => s.lastPlacedOrder);
  const isQrSession = useTableStore((s) => s.isQrSession);
  const waiterMode = useTableStore((s) => s.waiterMode);
  const setTableSession = useTableStore((s) => s.setTableSession);
  const setActiveSession = useTableStore((s) => s.setActiveSession);
  const setLastPlacedOrder = useTableStore((s) => s.setLastPlacedOrder);
  const setWaiterMode = useTableStore((s) => s.setWaiterMode);
  const clearTableSession = useTableStore((s) => s.clearTableSession);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);

  const items = useCartStore((s) => s.items);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const clearCart = useCartStore((s) => s.clearCart);
  const setDiningMode = useCartStore((s) => s.setDiningMode);
  const totals = useCartTotals();

  const setActiveOrder = useOrderStore((s) => s.setActiveOrder);
  const pushToast = useUIStore((s) => s.pushToast);

  const [loadingTable, setLoadingTable] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [sessionBill, setSessionBill] = useState<ConsolidatedBill | null>(null);

  const ensureSessionForTable = useCallback(
    async (targetTableNumber: string) => {
      const clean = targetTableNumber.trim().toUpperCase();
      if (!clean) return null;

      setLoadingTable(true);
      setDiningMode("dine_in");
      try {
        const [tableRes, existingSessionRes] = await Promise.all([
          tableService.getTableDetails(clean),
          diningSessionService.getActiveSession(clean),
        ]);

        const session =
          existingSessionRes.data ??
          (await diningSessionService.createSession(clean)).data;

        setTableSession(tableRes.data.tableNumber, tableRes.data, true, session);
        return session;
      } catch {
        setTableSession(clean, null, true, null);
        return null;
      } finally {
        setLoadingTable(false);
      }
    },
    [setDiningMode, setTableSession]
  );

  // Automatically hydrate when QR ?table=Txx opens or when a persisted table exists
  useEffect(() => {
    if (queryWaiterMode === "1" || queryWaiterMode === "true") {
      setWaiterMode(true);
    } else if (queryWaiterMode === "0" || queryWaiterMode === "false") {
      setWaiterMode(false);
    }
  }, [queryWaiterMode, setWaiterMode]);

  useEffect(() => {
    const incomingTable = queryTable?.trim().toUpperCase();
    const target = incomingTable || tableNumber;
    if (!target) return;

    // Only re-initialize if URL table differs or no active session is loaded
    if (
      incomingTable &&
      (incomingTable !== tableNumber || !activeSession || activeSession.status === "closed" || activeSession.status === "expired")
    ) {
      ensureSessionForTable(incomingTable);
    } else if (target && !activeSession) {
      ensureSessionForTable(target);
    }
  }, [queryTable, tableNumber, activeSession, ensureSessionForTable]);

  // Keep session & running bill synchronized with repository changes
  const refreshSessionStats = useCallback(async () => {
    if (!tableNumber) {
      setSessionBill(null);
      return;
    }

    const res = await diningSessionService.getActiveSession(tableNumber);
    const liveSession = res.data;
    const currentActive = useTableStore.getState().activeSession;

    if (!liveSession) {
      // If session expired or was closed by manager/payment, clear active session
      if (currentActive && currentActive.status !== "closed") {
        setActiveSession(null);
      }
      setSessionBill(null);
      return;
    }

    const changed =
      !currentActive ||
      currentActive.id !== liveSession.id ||
      currentActive.status !== liveSession.status ||
      currentActive.orderIds.length !== liveSession.orderIds.length ||
      currentActive.updatedAt !== liveSession.updatedAt;

    if (changed) {
      setActiveSession(liveSession);
    }

    try {
      const billRes = await diningSessionService.getConsolidatedBill(liveSession.id);
      setSessionBill(billRes.data);
    } catch {
      setSessionBill(null);
    }
  }, [tableNumber, setActiveSession]);

  useEffect(() => {
    refreshSessionStats();
    return cafeRepository.subscribe(() => {
      refreshSessionStats();
    });
  }, [refreshSessionStats]);

  const selectTable = async (nextTableNumber: string) => {
    await ensureSessionForTable(nextTableNumber);
  };

  /**
   * Places an individual order inside the active dining session WITHOUT redirecting to checkout.
   */
  const placeDineInOrder = async (orderInstructions?: string) => {
    if (!tableNumber || !items.length || placingOrder) return null;

    setPlacingOrder(true);
    try {
      let session = activeSession;
      if (!session || session.status === "closed" || session.status === "expired") {
        session = await ensureSessionForTable(tableNumber);
      }
      if (!session) {
        throw new Error("Could not initialize your table dining session.");
      }

      const waiterStaff =
        waiterMode && activeWaiterId !== "all"
          ? repo.getSnapshot().staff.find((s) => s.id === activeWaiterId)
          : undefined;

      const res = await diningSessionService.addOrder(session.id, {
        items: items.map((item) => ({
          menuItemId: item.menuItem.id,
          name: item.menuItem.name,
          image: item.menuItem.image,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          customization: item.customization,
        })),
        tableNumber: session.tableNumber,
        customer: {
          name: session.guestName || `Table ${session.tableNumber} Guest`,
          phone: session.guestPhone || "",
        },
        paymentMethod: "upi",
        couponCode: appliedCoupon?.code,
        orderInstructions: orderInstructions?.trim() || undefined,
        createdByRole: waiterMode ? "waiter" : "customer",
        createdByWaiterId: waiterStaff?.id,
        createdByWaiterName: waiterStaff?.name,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        deliveryFee: 0,
        totalAmount: totals.total,
      });

      const { session: updatedSession, order } = res.data;
      setActiveSession(updatedSession);
      setActiveOrder(order);
      setLastPlacedOrder(order);
      clearCart();

      pushToast({
        title: `Order #${order.orderNumber} Sent to Kitchen`,
        description: `Est. ${order.estimatedPrepMinutes}m • Session #${updatedSession.sessionCode} stays open.`,
        tone: "success",
      });

      return order;
    } catch (err) {
      pushToast({
        title: "Could not send order",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "warning",
      });
      return null;
    } finally {
      setPlacingOrder(false);
    }
  };

  return {
    tableNumber,
    tableDetails,
    activeSession,
    sessionBill,
    lastPlacedOrder,
    setLastPlacedOrder,
    isQrSession,
    waiterMode,
    setWaiterMode,
    loadingTable,
    placingOrder,
    selectTable,
    placeDineInOrder,
    clearTableSession,
    refreshSessionStats,
  };
}
