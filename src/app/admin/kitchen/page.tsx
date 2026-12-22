"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  ChefHat,
  Clock,
  GripVertical,
  Plus,
  QrCode,
} from "lucide-react";
import { Order, OrderStatus, StaffMember } from "@/types";
import { orderService, staffService } from "@/services";
import { KitchenQueuePayload } from "@/services/mock/order.mock";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { useUIStore } from "@/store";
import { formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";
import { OrderDetailDrawer } from "@/components/admin/OrderDetailDrawer";
import { cn } from "@/lib/utils";

const COLUMNS: Array<{
  id: OrderStatus;
  title: string;
  accent: string;
  nextStatus?: OrderStatus;
  nextLabel?: string;
}> = [
  {
    id: "order_placed",
    title: "New Orders",
    accent: "border-[#7C1835]/30 bg-[#FFF0E5]/80",
    nextStatus: "preparing",
    nextLabel: "Start Preparing",
  },
  {
    id: "preparing",
    title: "Preparing",
    accent: "border-[#F6A078]/60 bg-[#FFFBF7]",
    nextStatus: "ready",
    nextLabel: "Mark Ready",
  },
  {
    id: "ready",
    title: "Ready to Serve",
    accent: "border-emerald-700/30 bg-emerald-50/40",
    nextStatus: "served",
    nextLabel: "Complete",
  },
  {
    id: "served",
    title: "Completed",
    accent: "border-[#362019]/15 bg-[#FFFBF7]/80",
  },
];

function playSoftKitchenChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Audio playback may require prior user interaction
  }
}

export default function KitchenKanbanPage() {
  const currentRole = useAdminRoleStore((s) => s.currentRole);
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
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<OrderStatus | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const loadBoard = useCallback(async () => {
    const [qRes, sRes] = await Promise.all([
      orderService.getKitchenQueue(),
      staffService.getStaff(),
    ]);
    setQueue(qRes.data);
    setChefs(sRes.data.filter((s) => s.role === "chef" && s.isActive));

    // Keep open drawer synchronized if an update happened
    setSelectedOrder((prev) => {
      if (!prev) return null;
      const all = [
        ...qRes.data.sequentialNewOrders,
        ...qRes.data.acceptedOrders,
        ...qRes.data.preparingOrders,
        ...qRes.data.readyOrders,
        ...qRes.data.servedOrders,
        ...qRes.data.cancelledOrders,
      ];
      return all.find((o) => o.id === prev.id) ?? prev;
    });
  }, []);

  useEffect(() => {
    loadBoard();
    return cafeRepository.subscribe(loadBoard);
  }, [loadBoard]);

  const getOrdersForColumn = (colId: OrderStatus): Order[] => {
    switch (colId) {
      case "order_placed":
        return queue.sequentialNewOrders;
      case "preparing":
        return [...queue.acceptedOrders, ...queue.preparingOrders];
      case "ready":
        return queue.readyOrders;
      case "served":
        return queue.servedOrders;
      default:
        return [];
    }
  };

  const moveOrderToStatus = async (order: Order, targetStatus: OrderStatus) => {
    if (order.status === targetStatus) return;

    const defaultChef = chefs[0];
    if (targetStatus === "accepted") {
      await orderService.acceptOrder(
        order.id,
        order.assignedChefId ?? defaultChef?.id,
        order.assignedChefName ?? defaultChef?.name
      );
    } else if (targetStatus === "preparing") {
      await orderService.startPreparing(order.id);
    } else if (targetStatus === "ready") {
      await orderService.markReady(order.id);
    } else if (targetStatus === "served") {
      await orderService.markServed(order.id);
    } else {
      await orderService.updateOrderStatus(order.id, targetStatus);
    }

    pushToast({
      title: `Order #${order.orderNumber} → ${targetStatus.replace("_", " ")}`,
      tone: "success",
    });
  };

  const handleDropOnColumn = async (targetCol: OrderStatus) => {
    setDragOverCol(null);
    if (!draggedOrderId) return;
    const allOrders = [
      ...queue.sequentialNewOrders,
      ...queue.acceptedOrders,
      ...queue.preparingOrders,
      ...queue.readyOrders,
      ...queue.servedOrders,
    ];
    const order = allOrders.find((o) => o.id === draggedOrderId);
    setDraggedOrderId(null);
    if (order) {
      await moveOrderToStatus(order, targetCol);
    }
  };

  const handleSimulateIncoming = async () => {
    const tables = ["T01", "T04", "T07", "T12", "T15", "T18"];
    const pickedTable = tables[Math.floor(Math.random() * tables.length)];
    const res = await orderService.createOrder({
      items: [
        {
          menuItemId: "pizza-margherita-burrata",
          name: "Burrata & Basil Margherita",
          image: "/images/hero-pizza.jpg",
          quantity: 1,
          unitPrice: 499,
          lineTotal: 499,
          customization: { selectedAddons: [] },
        },
        {
          menuItemId: "drink-iced-caramel-latte",
          name: "Iced Salted Caramel Espresso",
          image: "/images/drinks-showcase.jpg",
          quantity: 1,
          unitPrice: 219,
          lineTotal: 219,
          customization: { selectedAddons: [] },
        },
      ],
      diningMode: "dine_in",
      tableNumber: pickedTable,
      customer: { name: "Table Guest", phone: "+91 98765 43210" },
      paymentMethod: "upi",
      paymentStatus: "paid",
      subtotal: 718,
      discountAmount: 0,
      taxAmount: 36,
      deliveryFee: 0,
      totalAmount: 754,
    });

    if (soundEnabled) playSoftKitchenChime();
    pushToast({
      title: `New Ticket #${res.data.orderNumber}`,
      description: `Added to sequential queue for Table ${pickedTable}.`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
            Sequential Queue + Parallel Kitchen Workflow
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
            Kitchen{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Kanban Board
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Drag cards between columns or tap quick stage buttons. New Orders stay ordered oldest-first.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#362019]/15 bg-[#FFFBF7] px-3.5 py-2 text-xs font-semibold text-[#362019] cursor-pointer"
          >
            {soundEnabled ? (
              <Bell className="h-3.5 w-3.5 text-[#7C1835]" />
            ) : (
              <BellOff className="h-3.5 w-3.5 text-[#6E5248]" />
            )}
            {soundEnabled ? "Chime On" : "Muted"}
          </button>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSimulateIncoming}
          >
            <Plus className="h-4 w-4" />
            Simulate Incoming Order
          </Button>
        </div>
      </div>

      {/* Horizontal Responsive Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {COLUMNS.map((col) => {
          const colOrders = getOrdersForColumn(col.id);
          const isDropTarget = dragOverCol === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={() => handleDropOnColumn(col.id)}
              className={cn(
                "flex min-w-[290px] flex-1 flex-col rounded-3xl border p-4 transition-all",
                col.accent,
                isDropTarget && "ring-2 ring-[#7C1835] scale-[1.01]"
              )}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between border-b border-[#362019]/10 pb-3">
                <h2 className="font-display text-base font-bold text-[#362019]">
                  {col.title}
                </h2>
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#7C1835] px-2 text-xs font-bold text-[#FFFBF7]">
                  {colOrders.length}
                </span>
              </div>

              {/* Cards Stack */}
              <div className="flex-1 space-y-3">
                <AnimatePresence mode="popLayout">
                  {colOrders.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-[#362019]/15 py-10 text-center text-xs text-[#6E5248]">
                      Drop ticket here
                    </p>
                  ) : (
                    colOrders.map((order, idx) => {
                      const waitMins = Math.max(
                        0,
                        Math.round(
                          (Date.now() - new Date(order.createdAt).getTime()) /
                            60_000
                        )
                      );
                      const dishCount = order.items.reduce(
                        (s, i) => s + i.quantity,
                        0
                      );
                      const isDelayed =
                        col.id !== "served" &&
                        waitMins >= order.estimatedPrepMinutes;

                      return (
                        <motion.div
                          key={order.id}
                          layout
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.22 }}
                          draggable
                          onDragStart={() => setDraggedOrderId(order.id)}
                          onDragEnd={() => {
                            setDraggedOrderId(null);
                            setDragOverCol(null);
                          }}
                          className={cn(
                            "group rounded-2xl border p-3.5 shadow-card transition-shadow hover:shadow-editorial cursor-grab active:cursor-grabbing space-y-2.5",
                            isDelayed
                              ? "border-[#7C1835] bg-[#FFF0E5]/85 ring-1 ring-[#7C1835]/30"
                              : "border-[#362019]/12 bg-white"
                          )}
                        >
                          <div
                            onClick={() => setSelectedOrder(order)}
                            className="cursor-pointer space-y-2"
                          >
                            {/* Top Row: Position / Order # / Drag handle */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {col.id === "order_placed" && (
                                  <span className="rounded-full bg-[#7C1835] px-2 py-0.5 text-[10px] font-bold text-[#F6D398]">
                                    Pos #{idx + 1}
                                  </span>
                                )}
                                <span className="font-display text-base font-bold text-[#362019]">
                                  #{order.orderNumber}
                                </span>
                                {isDelayed && (
                                  <Badge variant="burgundy">DELAYED</Badge>
                                )}
                                {(order.priority === "high" ||
                                  order.priority === "urgent") && (
                                  <Badge variant="peach">{order.priority}</Badge>
                                )}
                              </div>
                              <GripVertical className="h-4 w-4 shrink-0 text-[#6E5248]/50" />
                            </div>

                            {/* Table + Wait Time */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E5248]">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 font-semibold text-[#7C1835]">
                                  <QrCode className="h-3 w-3" />
                                  {order.tableNumber
                                    ? `Table ${order.tableNumber}`
                                    : order.diningMode.replace("_", " ")}
                                </span>
                                {order.diningSessionId && (
                                  <span className="rounded-full bg-[#FFF0E5] px-2 py-0.5 text-[10px] font-semibold text-[#7C1835]">
                                    Session #{order.diningSessionId.replace(/^ds_(seed_)?/, "").replace(/_/g, "-").slice(0, 12)}
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTimeAgoOrClock(order.createdAt)} ({waitMins}m)
                              </span>
                            </div>

                            {/* Items Summary */}
                            <p className="text-xs font-medium text-[#362019] line-clamp-2">
                              {dishCount} items:{" "}
                              {order.items
                                .map((i) => `${i.quantity}× ${i.name}`)
                                .join(", ")}
                            </p>

                            {col.id === "preparing" && (
                              <div
                                className="flex flex-wrap gap-1.5 pt-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {order.items.map((item, itemIdx) => {
                                  const isDone =
                                    item.itemStatus === "ready" ||
                                    item.itemStatus === "served";
                                  return (
                                    <button
                                      key={`${order.id}-ki-${itemIdx}`}
                                      type="button"
                                      disabled={isDone}
                                      onClick={async () => {
                                        await orderService.markItemReady(
                                          order.id,
                                          [itemIdx]
                                        );
                                        pushToast({
                                          title: `${item.quantity}× ${item.name} Ready`,
                                          description: order.tableNumber
                                            ? `Notified waiter for Table ${order.tableNumber}.`
                                            : "Marked ready for pickup.",
                                          tone: "success",
                                        });
                                      }}
                                      className={cn(
                                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer",
                                        isDone
                                          ? "border-emerald-700/20 bg-emerald-50 text-emerald-800 cursor-default"
                                          : "border-[#7C1835]/25 bg-[#FFF0E5] text-[#7C1835] hover:bg-[#7C1835] hover:text-white"
                                      )}
                                    >
                                      {item.quantity}× {item.name.slice(0, 18)}{" "}
                                      {isDone ? "✓" : "→ Ready"}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* Chef & Dietary Notes */}
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                              <span className="inline-flex items-center gap-1 text-[#6E5248]">
                                <ChefHat className="h-3 w-3 text-[#7C1835]" />
                                {order.assignedChefName || "Unassigned"}
                              </span>
                              <span className="text-[#6E5248]">
                                Est. {order.estimatedPrepMinutes}m
                              </span>
                            </div>

                            {(order.allergenNotes || order.orderInstructions) && (
                              <div className="rounded-xl bg-[#FFF0E5] px-2.5 py-1.5 text-[11px] text-[#7C1835]">
                                {order.allergenNotes && (
                                  <span className="inline-flex items-center gap-1 font-bold mr-1">
                                    <AlertTriangle className="h-3 w-3" />
                                    {order.allergenNotes}:
                                  </span>
                                )}
                                <span className="line-clamp-1">
                                  {order.orderInstructions}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Next Stage Touch Button */}
                          {col.nextStatus && col.nextLabel && (
                            <button
                              type="button"
                              onClick={() =>
                                moveOrderToStatus(order, col.nextStatus!)
                              }
                              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#7C1835] py-2 text-xs font-semibold text-[#FFFBF7] transition-colors hover:bg-[#5E1027] cursor-pointer"
                            >
                              <span>{col.nextLabel}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      <OrderDetailDrawer
        order={selectedOrder}
        role={currentRole}
        chefs={chefs}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
