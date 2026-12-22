"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  ChefHat,
  Clock,
  Flame,
  Kanban,
  QrCode,
  Sparkles,
  Utensils,
} from "lucide-react";
import { Order, StaffMember } from "@/types";
import { orderService, staffService } from "@/services";
import { KitchenQueuePayload } from "@/services/mock/order.mock";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";
import { OrderDetailDrawer } from "@/components/admin/OrderDetailDrawer";

function getMinutesWaiting(iso: string): number {
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
}

export function ChefKitchenDashboard() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [queue, setQueue] = useState<KitchenQueuePayload>({
    sequentialNewOrders: [],
    acceptedOrders: [],
    preparingOrders: [],
    readyOrders: [],
    servedOrders: [],
    cancelledOrders: [],
  });
  const [chefs, setChefs] = useState<StaffMember[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [tick, setTick] = useState(0);

  const loadKitchen = useCallback(async () => {
    const [qRes, sRes] = await Promise.all([
      orderService.getKitchenQueue(),
      staffService.getStaff(),
    ]);
    setQueue(qRes.data);
    setChefs(sRes.data.filter((s) => s.role === "chef" && s.isActive));
  }, []);

  useEffect(() => {
    loadKitchen();
    return cafeRepository.subscribe(loadKitchen);
  }, [loadKitchen]);

  // Refresh waiting duration badges every 30s
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const allActive = [
    ...queue.sequentialNewOrders,
    ...queue.acceptedOrders,
    ...queue.preparingOrders,
  ];
  const delayedOrders = allActive.filter(
    (o) => getMinutesWaiting(o.createdAt) >= o.estimatedPrepMinutes
  );

  const avgPrepMinutes =
    allActive.length > 0
      ? Math.round(
          allActive.reduce((sum, o) => sum + o.estimatedPrepMinutes, 0) /
            allActive.length
        )
      : 14;

  const workloadPct = Math.min(100, allActive.length * 16);

  const handleQuickAccept = async (order: Order) => {
    const chef = chefs[0];
    await orderService.acceptOrder(order.id, chef?.id, chef?.name);
    pushToast({
      title: `Accepted #${order.orderNumber}`,
      description: "Queue positions updated for remaining orders.",
      tone: "success",
    });
  };

  return (
    <div className="space-y-7" data-tick={tick}>
      {/* Kitchen Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
            Kitchen Display System
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
            Chef Kitchen{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Station
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Chronological incoming queue (oldest first) &amp; parallel cooking tickets.
          </p>
        </div>

        <Link href="/admin/kitchen">
          <Button variant="primary" size="lg">
            <Kanban className="h-4 w-4" />
            Open Full Kitchen Kanban Board
          </Button>
        </Link>
      </div>

      {/* Chef-Specific KPIs (Zero revenue or marketing metrics) */}
      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-3xl border border-[#7C1835]/20 bg-[#7C1835] p-4 text-[#FFFBF7] shadow-burgundy">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F6D398]">
            New Orders
          </p>
          <p className="mt-2 font-display text-3xl font-bold">
            {queue.sequentialNewOrders.length}
          </p>
          <p className="mt-1 text-[11px] text-[#FFF0E5]/80">Awaiting accept</p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
            Accepted
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#362019]">
            {queue.acceptedOrders.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6E5248]">Ready to fire</p>
        </div>

        <div className="rounded-3xl border border-[#F6A078]/40 bg-[#FFFBF7] p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7C1835]">
            Preparing
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#7C1835]">
            {queue.preparingOrders.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6E5248]">On oven &amp; grill</p>
        </div>

        <div className="rounded-3xl border border-emerald-700/20 bg-emerald-50/70 p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
            Ready Pass
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-900">
            {queue.readyOrders.length}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800">For pickup/table</p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
            Completed
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#362019]">
            {queue.servedOrders.length + 24}
          </p>
          <p className="mt-1 text-[11px] text-[#6E5248]">Served today</p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#F6D398]/45 p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#362019]">
            Avg Prep / Delays
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#362019]">
            {avgPrepMinutes}m{" "}
            <span className="text-sm font-semibold text-[#7C1835]">
              ({delayedOrders.length} late)
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[#6E5248]">
            Workload {workloadPct}%
          </p>
        </div>
      </div>

      {/* Sequential New Orders Queue (Oldest First) */}
      <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
              Chronological Intake (Oldest First)
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-[#362019]">
              Sequential New Orders Queue
            </h2>
          </div>
          <Badge variant="burgundy">
            {queue.sequentialNewOrders.length} Waiting
          </Badge>
        </div>

        {queue.sequentialNewOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#362019]/15 p-8 text-center text-sm text-[#6E5248]">
            All incoming orders have been accepted! Check Preparing tickets below.
          </div>
        ) : (
          <div className="space-y-3">
            {queue.sequentialNewOrders.map((order, idx) => {
              const waitMins = getMinutesWaiting(order.createdAt);
              const dishCount = order.items.reduce((s, i) => s + i.quantity, 0);
              return (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col gap-4 rounded-2xl border border-[#362019]/12 bg-[#FFF0E5]/55 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div
                    onClick={() => setSelectedOrder(order)}
                    className="flex flex-1 items-start gap-4 cursor-pointer"
                  >
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#7C1835] text-[#FFFBF7]">
                      <span className="text-[9px] uppercase text-[#F6D398]">
                        Pos
                      </span>
                      <span className="font-display text-lg font-bold leading-none">
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-bold text-[#362019]">
                          Order #{order.orderNumber}
                        </span>
                        {order.tableNumber ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#7C1835]">
                            <QrCode className="h-3 w-3" />
                            Table {order.tableNumber}
                          </span>
                        ) : (
                          <Badge variant="cream">{order.diningMode}</Badge>
                        )}
                        {order.diningSessionId && (
                          <span className="rounded-full bg-[#FFF0E5] border border-[#7C1835]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#7C1835]">
                            Session #{order.diningSessionId.replace(/^ds_(seed_)?/, "").replace(/_/g, "-").slice(0, 12)}
                          </span>
                        )}
                        {(order.priority === "high" ||
                          order.priority === "urgent") && (
                          <Badge variant="peach">{order.priority}</Badge>
                        )}
                        {order.allergenNotes && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#7C1835]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#7C1835]">
                            <AlertTriangle className="h-3 w-3" />
                            {order.allergenNotes}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#6E5248]">
                        Received {formatTimeAgoOrClock(order.createdAt)} •{" "}
                        <strong>{dishCount} dishes</strong> • Est.{" "}
                        {order.estimatedPrepMinutes}m • Waiting{" "}
                        <strong className="text-[#7C1835]">{waitMins}m</strong>
                      </p>

                      <p className="text-xs font-medium text-[#362019]">
                        {order.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(" • ")}
                      </p>
                      {order.orderInstructions && (
                        <p className="text-[11px] font-semibold text-[#7C1835]">
                          Note: {order.orderInstructions}
                        </p>
                      )}
                      {order.kitchenNudgedAt && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6A078]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#7C1835]">
                          Waiter Check-In Requested
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      onClick={() => setSelectedOrder(order)}
                    >
                      Details
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      onClick={() => handleQuickAccept(order)}
                    >
                      <Check className="h-4 w-4" />
                      Accept Order
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Parallel Cooking Grid (Accepted + Preparing + Ready) */}
      <div className="grid gap-6 lg:grid-cols-3">
        {[
          {
            title: "Accepted (Ready to Fire)",
            orders: queue.acceptedOrders,
            actionLabel: "Start Preparing",
            icon: ChefHat,
            onAction: (id: string) => orderService.startPreparing(id),
          },
          {
            title: "Preparing Now",
            orders: queue.preparingOrders,
            actionLabel: "Mark Ready",
            icon: Flame,
            onAction: (id: string) => orderService.markReady(id),
          },
          {
            title: "Ready at Pass",
            orders: queue.readyOrders,
            actionLabel: "Inspect Ticket",
            icon: Sparkles,
            onAction: null,
          },
        ].map((col) => {
          const ColIcon = col.icon;
          return (
            <div
              key={col.title}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#362019]/10 pb-3">
                <span className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#362019]">
                  <ColIcon className="h-4 w-4 text-[#7C1835]" />
                  {col.title}
                </span>
                <Badge variant="cream">{col.orders.length}</Badge>
              </div>

              {col.orders.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#6E5248]">
                  No tickets in this stage
                </p>
              ) : (
                <div className="space-y-2.5">
                  {col.orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/45 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="font-display text-base font-bold text-[#362019] hover:text-[#7C1835] cursor-pointer"
                        >
                          #{order.orderNumber}
                        </button>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1835]">
                          <Clock className="h-3 w-3" />
                          {getMinutesWaiting(order.createdAt)}m
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5248]">
                        {order.tableNumber
                          ? `Table ${order.tableNumber}`
                          : order.diningMode}
                        {order.diningSessionId &&
                          ` • Session #${order.diningSessionId.replace(/^ds_(seed_)?/, "").replace(/_/g, "-").slice(0, 10)}`}{" "}
                        • Chef: {order.assignedChefName || "Open"}
                      </p>
                      <p className="text-xs font-medium text-[#362019]">
                        {order.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(", ")}
                      </p>
                      {(order.allergenNotes || order.orderInstructions) && (
                        <p className="rounded-xl bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#7C1835]">
                          {order.allergenNotes ? `Allergy: ${order.allergenNotes} • ` : ""}
                          {order.orderInstructions}
                        </p>
                      )}
                      {col.onAction ? (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          className="w-full mt-1"
                          onClick={() => col.onAction!(order.id)}
                        >
                          {col.actionLabel}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full mt-1"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Utensils className="h-3.5 w-3.5" />
                          View Pass Ticket
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <OrderDetailDrawer
        order={selectedOrder}
        role="chef"
        chefs={chefs}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
