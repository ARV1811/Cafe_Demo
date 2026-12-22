"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChefHat,
  ExternalLink,
  Kanban,
  QrCode,
  Sparkles,
  Utensils,
} from "lucide-react";
import { Order, OrderStatus, StaffMember } from "@/types";
import { orderService, staffService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { useUIStore } from "@/store";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button, EmptyState } from "@/components/ui";
import { OrderDetailDrawer } from "@/components/admin/OrderDetailDrawer";
import { cn } from "@/lib/utils";

const STATUS_TABS: Array<{ id: OrderStatus | "all"; label: string }> = [
  { id: "all", label: "All Orders" },
  { id: "order_placed", label: "New Queue" },
  { id: "accepted", label: "Accepted" },
  { id: "preparing", label: "Preparing" },
  { id: "ready", label: "Ready" },
  { id: "served", label: "Served" },
  { id: "cancelled", label: "Cancelled" },
];

export default function AdminOrdersPage() {
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const pushToast = useUIStore((s) => s.pushToast);

  const [orders, setOrders] = useState<Order[]>([]);
  const [chefs, setChefs] = useState<StaffMember[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadOrders = useCallback(async () => {
    const [oRes, sRes] = await Promise.all([
      orderService.getOrders(),
      staffService.getStaff(),
    ]);
    setOrders(oRes.data);
    setChefs(sRes.data.filter((s) => s.role === "chef" && s.isActive));
    setSelectedOrder((prev) =>
      prev ? oRes.data.find((o) => o.id === prev.id) ?? null : null
    );
  }, []);

  useEffect(() => {
    loadOrders();
    return cafeRepository.subscribe(loadOrders);
  }, [loadOrders]);

  // Sequential queue order for incoming unaccepted orders (oldest first)
  const incomingQueueIds = [...orders]
    .filter((o) => o.status === "order_placed")
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
    .map((o) => o.id);

  const filtered = orders
    .filter((o) => statusFilter === "all" || o.status === statusFilter)
    .sort((a, b) => {
      if (statusFilter === "order_placed") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const handleAdvance = async (order: Order) => {
    const defaultChef = chefs[0];
    if (order.status === "order_placed") {
      await orderService.acceptOrder(order.id, defaultChef?.id, defaultChef?.name);
    } else if (order.status === "accepted") {
      await orderService.startPreparing(order.id);
    } else if (order.status === "preparing") {
      await orderService.markReady(order.id);
    } else if (order.status === "ready") {
      await orderService.markServed(order.id);
    }
    pushToast({
      title: `Updated #${order.orderNumber}`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Live{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Orders Queue
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Chronological order queue &amp; instant ticket inspection.
          </p>
        </div>

        <Link href="/admin/kitchen">
          <Button variant="primary" size="md">
            <Kanban className="h-4 w-4" />
            Open Kanban View
          </Button>
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => {
          const count =
            tab.id === "all"
              ? orders.length
              : orders.filter((o) => o.status === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer",
                statusFilter === tab.id
                  ? "bg-[#7C1835] text-[#FFFBF7]"
                  : "border border-[#362019]/12 bg-[#FFFBF7] text-[#362019]"
              )}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No orders in this stage"
          description="Incoming table QR and checkout orders appear here immediately."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((order) => {
            const queuePos = incomingQueueIds.indexOf(order.id);
            const canAdvance =
              order.status === "order_placed" ||
              order.status === "accepted" ||
              order.status === "preparing" ||
              (order.status === "ready" && currentRole !== "chef");

            return (
              <div
                key={order.id}
                className="flex flex-col justify-between rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card"
              >
                <div
                  onClick={() => setSelectedOrder(order)}
                  className="cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#362019]/10 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {queuePos >= 0 && (
                          <span className="rounded-full bg-[#7C1835] px-2.5 py-0.5 text-[11px] font-bold text-[#F6D398]">
                            Position #{queuePos + 1}
                          </span>
                        )}
                        <span className="font-display text-xl font-bold text-[#362019]">
                          #{order.orderNumber}
                        </span>
                        <Badge
                          variant={
                            order.status === "served"
                              ? "golden"
                              : order.status === "cancelled"
                                ? "outline"
                                : "burgundy"
                          }
                        >
                          {order.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#6E5248]">
                        {formatTimeAgoOrClock(order.createdAt)} • Est.{" "}
                        {order.estimatedPrepMinutes}m • Chef:{" "}
                        {order.assignedChefName || "Open"}
                      </p>
                    </div>

                    {order.tableNumber ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0E5] px-3 py-1 text-xs font-bold text-[#7C1835]">
                        <QrCode className="h-3.5 w-3.5" />
                        Table {order.tableNumber}
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#FFF0E5] px-3 py-1 text-xs font-semibold capitalize text-[#362019]">
                        {order.diningMode.replace("_", " ")}
                      </span>
                    )}
                  </div>

                  <ul className="mt-3 space-y-1.5 text-sm">
                    {order.items.map((item, i) => (
                      <li
                        key={`${item.menuItemId}-${i}`}
                        className="flex items-center justify-between"
                      >
                        <span className="text-[#362019]">
                          <strong>{item.quantity}×</strong> {item.name}
                        </span>
                        {currentRole !== "chef" && (
                          <span className="text-xs font-semibold text-[#6E5248]">
                            {formatPrice(item.lineTotal)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {order.orderInstructions && (
                    <p className="mt-3 rounded-xl bg-[#FFF0E5] px-3 py-2 text-xs text-[#7C1835]">
                      Note: {order.orderInstructions}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#362019]/10 pt-3.5">
                  <div>
                    {currentRole !== "chef" ? (
                      <span className="font-display text-lg font-bold text-[#7C1835]">
                        {formatPrice(order.totalAmount)}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[#6E5248]">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} dishes
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentRole !== "chef" && (
                      <Link
                        href={`/orders/${order.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 px-3 py-1.5 text-xs font-semibold text-[#362019] hover:border-[#7C1835]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Guest View
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="rounded-full border border-[#362019]/15 px-3 py-1.5 text-xs font-semibold text-[#362019] hover:border-[#7C1835] cursor-pointer"
                    >
                      Details
                    </button>

                    {canAdvance && (
                      <button
                        type="button"
                        onClick={() => handleAdvance(order)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#7C1835] px-4 py-1.5 text-xs font-semibold text-[#FFFBF7] hover:bg-[#5E1027] cursor-pointer"
                      >
                        {order.status === "order_placed" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Accept
                          </>
                        ) : order.status === "accepted" ? (
                          <>
                            <ChefHat className="h-3.5 w-3.5" />
                            Start Prep
                          </>
                        ) : order.status === "preparing" ? (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            Mark Ready
                          </>
                        ) : (
                          <>
                            <Utensils className="h-3.5 w-3.5" />
                            Mark Served
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <OrderDetailDrawer
        order={selectedOrder}
        role={currentRole}
        chefs={chefs}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
