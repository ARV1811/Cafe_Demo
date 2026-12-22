"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, Utensils } from "lucide-react";
import { Order, StaffMember } from "@/types";
import { orderService, staffService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function WaiterReadyToServePage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);

  const [orders, setOrders] = useState<Order[]>([]);
  const [waiters, setWaiters] = useState<StaffMember[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<string, number[]>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [oRes, sRes] = await Promise.all([
      orderService.getOrders(),
      staffService.getStaff(),
    ]);
    setOrders(oRes.data);
    setWaiters(sRes.data.filter((s) => s.role === "waiter" && s.isActive));
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const currentWaiter =
    activeWaiterId === "all"
      ? waiters[0]
      : waiters.find((w) => w.id === activeWaiterId) ?? waiters[0];

  const readyQueue = orders.filter((o) => {
    if (o.status === "cancelled" || o.status === "served") return false;
    return (
      o.status === "ready" || o.items.some((it) => it.itemStatus === "ready")
    );
  });

  const handleServeItems = async (order: Order, indices: number[]) => {
    if (indices.length === 0) return;
    setBusyOrderId(order.id);
    try {
      await orderService.serveOrderItems(
        order.id,
        indices,
        currentWaiter?.id,
        currentWaiter?.name ?? "Waiter"
      );
      pushToast({
        title: `Served ${indices.length} item(s) • #${order.orderNumber}`,
        description: order.tableNumber
          ? `Delivered to Table ${order.tableNumber}.`
          : "Order delivery updated.",
        tone: "success",
      });
      await loadData();
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-5 shadow-card">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D1838]">
          Kitchen Pass Integration
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#39251F] sm:text-3xl">
          Ready to{" "}
          <span className="font-script font-normal text-[#7D1838]">Serve</span>
        </h1>
        <p className="mt-1 text-xs text-[#6E5248] sm:text-sm">
          Serve individual ready items as soon as they leave the kitchen pass without waiting for remaining dishes.
        </p>
      </div>

      {readyQueue.length === 0 ? (
        <EmptyState
          icon={<Utensils className="h-6 w-6" />}
          title="No dishes waiting at the kitchen pass"
          description="When chefs mark an item or full order ready, it appears here immediately."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {readyQueue.map((order) => {
            const readyIndices = order.items
              .map((it, idx) =>
                it.itemStatus === "ready" ||
                (order.status === "ready" && it.itemStatus !== "served")
                  ? idx
                  : -1
              )
              .filter((idx) => idx >= 0);

            const checkedIndices = selectedMap[order.id] ?? readyIndices;

            return (
              <div
                key={order.id}
                className="rounded-3xl border border-[#7D1838]/25 bg-[#FFF9F3] p-5 shadow-card space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#7D1838] px-3 py-0.5 text-xs font-bold text-[#F6D398]">
                        {order.tableNumber
                          ? `Table ${order.tableNumber}`
                          : order.diningMode.replace("_", " ")}
                      </span>
                      <span className="font-display text-xl font-bold text-[#39251F]">
                        #{order.orderNumber}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6E5248]">
                      <Clock className="h-3.5 w-3.5 text-[#7D1838]" />
                      Updated {formatTimeAgoOrClock(order.updatedAt)}
                    </p>
                  </div>
                  <Badge variant="golden">
                    {readyIndices.length}/{order.items.length} Ready
                  </Badge>
                </div>

                <div className="space-y-2">
                  {order.items.map((item, idx) => {
                    const isServed = item.itemStatus === "served";
                    const isReady =
                      item.itemStatus === "ready" || order.status === "ready";
                    const isChecked = checkedIndices.includes(idx);

                    return (
                      <label
                        key={`${order.id}-item-${idx}`}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-2xl border p-3 text-xs",
                          isServed
                            ? "border-emerald-700/20 bg-emerald-50/75 opacity-75"
                            : isReady
                              ? "border-[#7D1838]/25 bg-white cursor-pointer"
                              : "border-[#362019]/10 bg-[#F7EFE7]/80 opacity-65"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            disabled={isServed || !isReady}
                            checked={isServed ? true : isChecked}
                            onChange={(e) => {
                              setSelectedMap((prev) => {
                                const curr = prev[order.id] ?? readyIndices;
                                const next = e.target.checked
                                  ? [...curr, idx]
                                  : curr.filter((x) => x !== idx);
                                return { ...prev, [order.id]: next };
                              });
                            }}
                            className="h-4 w-4 accent-[#7D1838]"
                          />
                          <div>
                            <p className="font-bold text-[#39251F]">
                              {item.quantity}× {item.name}
                            </p>
                            {item.customization.specialNote && (
                              <p className="text-[11px] text-[#7D1838]">
                                {item.customization.specialNote}
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                            isServed
                              ? "bg-emerald-100 text-emerald-800"
                              : isReady
                                ? "bg-amber-100 text-amber-900"
                                : "bg-white text-[#6E5248]"
                          )}
                        >
                          {isServed
                            ? "Served"
                            : isReady
                              ? "Ready"
                              : "Preparing"}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={
                      checkedIndices.length === 0 || busyOrderId === order.id
                    }
                    onClick={() => handleServeItems(order, checkedIndices)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Serve Selected ({checkedIndices.length})
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      readyIndices.length === 0 || busyOrderId === order.id
                    }
                    onClick={() => handleServeItems(order, readyIndices)}
                  >
                    Mark All Ready Delivered
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
