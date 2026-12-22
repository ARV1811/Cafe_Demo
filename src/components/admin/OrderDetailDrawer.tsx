"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  ChefHat,
  Clock,
  Flame,
  QrCode,
  Sparkles,
  UserCheck,
  Utensils,
  X,
  XCircle,
} from "lucide-react";
import { Order, OrderPriority, StaffMember, StaffRole } from "@/types";
import { orderService } from "@/services";
import { useUIStore } from "@/store";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { SPRING_DRAWER } from "@/components/animations/presets";
import { cn } from "@/lib/utils";

interface OrderDetailDrawerProps {
  order: Order | null;
  role: StaffRole;
  chefs: StaffMember[];
  onClose: () => void;
}

export function OrderDetailDrawer({
  order,
  role,
  chefs,
  onClose,
}: OrderDetailDrawerProps) {
  const pushToast = useUIStore((s) => s.pushToast);

  const [busy, setBusy] = useState(false);
  const [confirmNext, setConfirmNext] = useState<{
    label: string;
    action: () => Promise<{ message?: string }>;
  } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [priorityReason, setPriorityReason] = useState("");

  if (!order) return null;

  const canManageOps = role === "owner" || role === "manager";
  const defaultChef = chefs[0];

  const runAction = async (fn: () => Promise<{ message?: string }>) => {
    setBusy(true);
    try {
      const res = await fn();
      pushToast({
        title: res.message || `Order #${order.orderNumber} updated`,
        tone: "success",
      });
    } catch (err) {
      pushToast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "warning",
      });
    } finally {
      setBusy(false);
      setConfirmNext(null);
    }
  };

  const handleAssignChef = async (chefId: string) => {
    if (!chefId) return;
    await runAction(() => orderService.assignChef(order.id, chefId));
  };

  const handlePriorityChange = async (priority: OrderPriority) => {
    await runAction(() =>
      orderService.updatePriority(
        order.id,
        priority,
        priorityReason.trim() || `Adjusted by ${role}`
      )
    );
  };

  return (
    <AnimatePresence>
      {order && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-[#362019]/50 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SPRING_DRAWER}
            aria-label={`Order ${order.orderNumber} details`}
            className="fixed inset-y-0 right-0 z-[85] flex w-full max-w-lg flex-col bg-[#FFFBF7] shadow-editorial"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#362019]/10 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#362019]">
                    #{order.orderNumber}
                  </h2>
                  <Badge variant="burgundy">
                    {order.status.replace("_", " ")}
                  </Badge>
                  {(order.priority === "high" ||
                    order.priority === "urgent") && (
                    <Badge variant="peach">{order.priority} Priority</Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#6E5248]">
                  Received at {formatTimeAgoOrClock(order.createdAt)} •{" "}
                  {order.tableNumber
                    ? `Table ${order.tableNumber}`
                    : order.diningMode.replace("_", " ")}
                  {order.diningSessionId && (
                    <>
                      {" • "}
                      <span className="font-semibold text-[#7C1835]">
                        Session #{order.diningSessionId.replace(/^ds_(seed_)?/, "").replace(/_/g, "-")}
                      </span>
                    </>
                  )}
                  {" • "}Est. {order.estimatedPrepMinutes}m prep
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close order drawer"
                className="rounded-full p-2 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Guest & Table Info */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-4 text-xs">
                <div>
                  <p className="text-[#6E5248]">Guest</p>
                  <p className="font-bold text-[#362019]">
                    {order.customer.name || "Guest"}
                  </p>
                  <p className="text-[#6E5248]">{order.customer.phone}</p>
                </div>
                <div>
                  <p className="text-[#6E5248]">Assigned Chef</p>
                  <p className="inline-flex items-center gap-1 font-bold text-[#7C1835]">
                    <ChefHat className="h-3.5 w-3.5" />
                    {order.assignedChefName || "Unassigned"}
                  </p>
                  {order.tableNumber && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[#362019] font-semibold">
                      <QrCode className="h-3 w-3" />
                      Table {order.tableNumber}
                    </p>
                  )}
                </div>
              </div>

              {/* Allergens & Special Instructions */}
              {(order.allergenNotes || order.orderInstructions) && (
                <div className="space-y-2 rounded-2xl border border-[#7C1835]/20 bg-[#FFF0E5] p-4">
                  {order.allergenNotes && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C1835]">
                      <AlertTriangle className="h-4 w-4" />
                      Allergen Alert: {order.allergenNotes}
                    </p>
                  )}
                  {order.orderInstructions && (
                    <p className="text-xs text-[#362019]">
                      <strong>Kitchen Note:</strong> {order.orderInstructions}
                    </p>
                  )}
                </div>
              )}

              {/* Dishes List */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                  Ordered Dishes ({order.items.reduce((s, i) => s + i.quantity, 0)})
                </p>
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.menuItemId}-${idx}`}
                    className="rounded-2xl border border-[#362019]/10 bg-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#362019]">
                          <span className="mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#7C1835] text-xs text-white">
                            {item.quantity}
                          </span>
                          {item.name}
                        </p>
                        {item.customization?.selectedSize && (
                          <p className="mt-1 text-xs text-[#6E5248]">
                            Size: {item.customization.selectedSize.label}
                          </p>
                        )}
                        {item.customization?.selectedAddons?.length > 0 && (
                          <p className="mt-0.5 text-xs text-[#7C1835]">
                            Add-ons:{" "}
                            {item.customization.selectedAddons
                              .map((a) => a.label)
                              .join(", ")}
                          </p>
                        )}
                        {item.customization?.specialNote && (
                          <p className="mt-0.5 text-xs italic text-[#6E5248]">
                            Note: &ldquo;{item.customization.specialNote}&rdquo;
                          </p>
                        )}
                      </div>
                      {role !== "chef" && (
                        <span className="text-sm font-bold text-[#362019]">
                          {formatPrice(item.lineTotal)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Timestamps */}
              <div className="rounded-2xl border border-[#362019]/10 bg-white p-4 space-y-1.5 text-xs text-[#6E5248]">
                <p className="font-semibold text-[#362019] flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#7C1835]" />
                  Kitchen Timestamps
                </p>
                <p>Received: {formatTimeAgoOrClock(order.createdAt)}</p>
                {order.acceptedAt && (
                  <p>Accepted: {formatTimeAgoOrClock(order.acceptedAt)}</p>
                )}
                {order.preparingStartedAt && (
                  <p>
                    Prep Started:{" "}
                    {formatTimeAgoOrClock(order.preparingStartedAt)}
                  </p>
                )}
                {order.readyAt && (
                  <p>Ready: {formatTimeAgoOrClock(order.readyAt)}</p>
                )}
                {order.servedAt && (
                  <p>Served: {formatTimeAgoOrClock(order.servedAt)}</p>
                )}
                {order.cancelReason && (
                  <p className="text-[#7C1835] font-semibold">
                    Cancelled: {order.cancelReason}
                  </p>
                )}
              </div>

              {/* Manager & Owner Controls: Chef Assignment + Priority Override */}
              {canManageOps &&
                order.status !== "served" &&
                order.status !== "cancelled" && (
                  <div className="space-y-3 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7C1835]">
                      Supervisor Controls
                    </p>

                    <div>
                      <label className="text-[11px] font-semibold text-[#6E5248]">
                        Assign / Reassign Chef
                      </label>
                      <div className="mt-1 flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-[#7C1835]" />
                        <select
                          value={order.assignedChefId ?? ""}
                          disabled={busy}
                          onChange={(e) => handleAssignChef(e.target.value)}
                          className="flex-1 rounded-full border border-[#362019]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#362019]"
                        >
                          <option value="">Select a chef...</option>
                          {chefs.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#6E5248]">
                        Manual Priority Override (Preserves Received Timestamp)
                      </label>
                      <input
                        type="text"
                        value={priorityReason}
                        onChange={(e) => setPriorityReason(e.target.value)}
                        placeholder="Optional reason (e.g., VIP / allergy rush)"
                        className="mt-1 w-full rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 text-xs"
                      />
                      <div className="mt-2 flex gap-2">
                        {(["normal", "high", "urgent"] as OrderPriority[]).map(
                          (p) => (
                            <button
                              key={p}
                              type="button"
                              disabled={busy}
                              onClick={() => handlePriorityChange(p)}
                              className={cn(
                                "flex-1 rounded-full border py-1.5 text-xs font-semibold capitalize cursor-pointer",
                                (order.priority ?? "normal") === p
                                  ? "border-[#7C1835] bg-[#7C1835] text-white"
                                  : "border-[#362019]/15 bg-white text-[#362019]"
                              )}
                            >
                              {p}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}

              {/* Cancellation Box (Authorized roles only) */}
              {showCancelBox && canManageOps && (
                <div className="space-y-2 rounded-2xl border border-[#7C1835]/30 bg-[#7C1835]/5 p-4">
                  <label className="text-xs font-bold text-[#7C1835]">
                    Cancellation Reason *
                  </label>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="e.g., Guest left / out of key ingredient"
                    className="w-full rounded-xl border border-[#7C1835]/25 bg-white px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={busy || !cancelReason.trim()}
                      onClick={() =>
                        runAction(() =>
                          orderService.cancelOrder(order.id, cancelReason.trim())
                        ).then(() => {
                          setShowCancelBox(false);
                          setCancelReason("");
                        })
                      }
                    >
                      Confirm Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCancelBox(false)}
                    >
                      Back
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Stage Actions */}
            <div className="border-t border-[#362019]/10 bg-[#FFF0E5]/65 p-5 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {order.status === "order_placed" && (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={busy}
                    className="flex-1"
                    onClick={() =>
                      setConfirmNext({
                        label: `Accept Order #${order.orderNumber}?`,
                        action: () =>
                          orderService.acceptOrder(
                            order.id,
                            defaultChef?.id,
                            defaultChef?.name
                          ),
                      })
                    }
                  >
                    <Check className="h-4 w-4" />
                    Accept Order
                  </Button>
                )}

                {order.status === "accepted" && (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={busy}
                    className="flex-1"
                    onClick={() =>
                      runAction(() => orderService.startPreparing(order.id))
                    }
                  >
                    <Flame className="h-4 w-4" />
                    Start Preparing
                  </Button>
                )}

                {order.status === "preparing" && (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={busy}
                    className="flex-1"
                    onClick={() =>
                      setConfirmNext({
                        label: `Mark Order #${order.orderNumber} Ready?`,
                        action: () => orderService.markReady(order.id),
                      })
                    }
                  >
                    <Sparkles className="h-4 w-4" />
                    Mark as Ready
                  </Button>
                )}

                {order.status === "ready" && canManageOps && (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={busy}
                    className="flex-1"
                    onClick={() =>
                      setConfirmNext({
                        label: `Mark Order #${order.orderNumber} Served / Completed?`,
                        action: () => orderService.markServed(order.id),
                      })
                    }
                  >
                    <Utensils className="h-4 w-4" />
                    Mark Served
                  </Button>
                )}

                {canManageOps &&
                  order.status !== "served" &&
                  order.status !== "cancelled" &&
                  !showCancelBox && (
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => setShowCancelBox(true)}
                    >
                      <XCircle className="h-4 w-4 text-[#7C1835]" />
                      Cancel
                    </Button>
                  )}
              </div>
            </div>
          </motion.aside>

          <ConfirmModal
            open={Boolean(confirmNext)}
            tone="primary"
            title={confirmNext?.label || "Confirm Status Update"}
            description="This updates the live kitchen board and guest order tracker immediately."
            confirmLabel="Confirm Update"
            loading={busy}
            onConfirm={() => {
              if (confirmNext) runAction(confirmNext.action);
            }}
            onCancel={() => setConfirmNext(null)}
          />
        </>
      )}
    </AnimatePresence>
  );
}
