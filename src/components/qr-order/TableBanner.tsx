"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  Gamepad2,
  QrCode,
  Receipt,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useTableSession } from "@/features/table-order/useTableSession";
import { diningSessionService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { formatPrice } from "@/lib/formatters";
import { Button } from "@/components/ui";
import { ServiceAssistanceCard } from "./ServiceAssistanceCard";

export function TableBanner() {
  const router = useRouter();
  const [navigatingToBill, setNavigatingToBill] = useState(false);
  const {
    tableNumber,
    tableDetails,
    activeSession,
    sessionBill,
    lastPlacedOrder,
    setLastPlacedOrder,
    waiterMode,
    setWaiterMode,
    selectTable,
    clearTableSession,
    refreshSessionStats,
  } = useTableSession();
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const openTableModal = useUIStore((s) => s.openTableModal);
  const allTables = cafeRepository.getSnapshot().tables.filter((t) => t.isActive);
  const canUseWaiterMode =
    currentRole === "waiter" ||
    currentRole === "manager" ||
    currentRole === "owner";

  if (!tableNumber) {
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/75 px-4 py-3 text-sm">
        <div className="flex items-center gap-2.5 text-[#362019]">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7C1835]/10 text-[#7C1835]">
            <QrCode className="h-4 w-4" />
          </span>
          <div>
            <p className="font-medium leading-tight">
              Dining inside Brew &amp; Bite Cafe?
            </p>
            <p className="text-xs text-[#6E5248]">
              Select your table number to order multiple times &amp; pay one consolidated bill later.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openTableModal}
          className="rounded-full bg-[#7C1835] px-4 py-1.5 text-xs font-semibold text-[#FFFBF7] transition-colors hover:bg-[#5E1027] cursor-pointer"
        >
          Set Table QR
        </button>
      </div>
    );
  }

  const targetSession = sessionBill?.session ?? activeSession;
  const orderCount = sessionBill?.orderCount ?? targetSession?.orderIds.length ?? 0;
  const totalItems = sessionBill?.totalItemsCount ?? 0;
  const runningTotal = sessionBill?.totalPayable ?? 0;

  const billingHref = targetSession
    ? `/billing?session=${encodeURIComponent(targetSession.id)}`
    : `/billing?table=${encodeURIComponent(tableNumber)}`;

  const handleGoToBilling = async () => {
    if (navigatingToBill) return;
    setNavigatingToBill(true);
    try {
      if (targetSession && targetSession.status === "active") {
        await diningSessionService.requestFinalBill(targetSession.id);
      }
    } catch {
      // Proceed to billing even if request status update fails
    } finally {
      setNavigatingToBill(false);
      router.push(billingHref);
    }
  };

  return (
    <div className="mb-5 space-y-3">
      {/* Persistent Dining Session Indicator */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[#7C1835]/20 bg-[#7C1835] px-4 py-4 text-[#FFFBF7] shadow-burgundy sm:px-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFFBF7]/15 text-[#F6D398]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#F6D398]">
                  Table {tableNumber}
                  {tableDetails?.zone ? ` • ${tableDetails.zone}` : ""}
                </span>
                {activeSession && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#FFFBF7]">
                    Session #{activeSession.sessionCode}
                  </span>
                )}
              </div>

              {/* Live Session Counters */}
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                <span className="font-semibold">
                  {orderCount} {orderCount === 1 ? "Order" : "Orders"} Placed
                </span>
                <span className="text-white/45">•</span>
                <span>
                  {totalItems} Total {totalItems === 1 ? "Item" : "Items"}
                </span>
                <span className="text-white/45">•</span>
                <span className="font-bold text-[#F6D398]">
                  Running Total {formatPrice(runningTotal)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUseWaiterMode && !waiterMode && (
              <button
                type="button"
                onClick={() => setWaiterMode(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F6D398]/50 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#F6D398] hover:bg-white/20 cursor-pointer"
              >
                Waiter Mode
              </button>
            )}

            {orderCount > 0 && (
              <button
                type="button"
                disabled={navigatingToBill}
                onClick={handleGoToBilling}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F6D398] px-3.5 py-1.5 text-xs font-bold text-[#362019] transition-colors hover:bg-[#efc378] cursor-pointer disabled:opacity-70"
              >
                <Receipt className="h-3.5 w-3.5" />
                {navigatingToBill
                  ? "Opening Bill..."
                  : "Complete Dining & Pay Bill"}
              </button>
            )}

            <button
              type="button"
              onClick={openTableModal}
              className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-white/10 cursor-pointer"
            >
              Switch
            </button>

            <button
              type="button"
              onClick={clearTableSession}
              aria-label="Exit table session"
              title="Exit QR table mode"
              className="rounded-full p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Waiter Assisted Ordering Controls */}
      {waiterMode && (
        <div className="rounded-3xl border border-[#7D1838]/30 bg-[#39251F] p-4 text-[#FFF9F3] shadow-editorial flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FCEBDD] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7D1838]">
                Waiter Assisted Ordering Mode
              </span>
              {activeSession && (
                <span className="text-xs font-semibold text-[#F6D398]">
                  Session #{activeSession.sessionCode} Verified
                </span>
              )}
            </div>
            <p className="text-xs text-[#FFF0E5]/80">
              Using the shared customer menu &amp; cart. Orders attach directly to Table {tableNumber}&apos;s active dining session.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select assigned table in waiter mode"
              value={tableNumber}
              onChange={(e) => selectTable(e.target.value)}
              className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FFF9F3] focus:outline-none cursor-pointer"
            >
              {allTables.map((t) => (
                <option
                  key={t.id}
                  value={t.tableNumber}
                  className="bg-[#39251F] text-[#FFF9F3]"
                >
                  Table {t.tableNumber} ({t.zone})
                </option>
              ))}
            </select>
            <Link
              href={`/admin/waiter/pos?table=${encodeURIComponent(tableNumber)}`}
              className="rounded-full bg-[#FCEBDD] px-3 py-1.5 text-xs font-semibold text-[#7D1838] hover:bg-white"
            >
              Dedicated Waiter POS
            </Link>
            <Link
              href="/admin"
              className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-[#FFF9F3] hover:bg-white/10"
            >
              Service Desk
            </Link>
            <button
              type="button"
              onClick={() => setWaiterMode(false)}
              className="rounded-full border border-white/20 px-3 py-1.5 text-xs text-[#FFF0E5]/85 hover:bg-white/10 cursor-pointer"
            >
              Exit Waiter Mode
            </button>
          </div>
        </div>
      )}

      {/* Customer Service Assistance & Live Request Tracking */}
      {!waiterMode && (
        <ServiceAssistanceCard
          tableNumber={tableNumber}
          diningSessionId={activeSession?.id}
          onBillRequested={refreshSessionStats}
        />
      )}

      {/* Inline Non-Redirecting Order Confirmation Banner */}
      <AnimatePresence>
        {lastPlacedOrder && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className="flex flex-col gap-3 rounded-3xl border border-emerald-700/25 bg-emerald-50/90 p-4 text-emerald-950 shadow-card sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <CheckCircle2 className="h-3 w-3" />
                  Order #{lastPlacedOrder.orderNumber} Placed
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900">
                  <Clock className="h-3.5 w-3.5" />
                  Est. {lastPlacedOrder.estimatedPrepMinutes} min
                </span>
              </div>
              <p className="text-xs text-emerald-900">
                Sent directly to the kitchen! Your dining session stays open — add more anytime or pay when finished.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setLastPlacedOrder(null)}
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                Continue Ordering
              </Button>
              <Link
                href={`/orders/${lastPlacedOrder.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-800/25 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                Track &amp; Play Games
              </Link>
              {(targetSession || tableNumber) && (
                <button
                  type="button"
                  onClick={handleGoToBilling}
                  className="inline-flex items-center gap-1 rounded-full border border-[#7C1835]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#7C1835] hover:bg-[#FFF0E5] cursor-pointer"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  Pay Bill Later
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
