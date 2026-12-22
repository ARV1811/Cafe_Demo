"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, History, Search } from "lucide-react";
import { Order } from "@/types";
import { orderService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { formatRequestTypeLabel } from "@/lib/waiterLabels";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function WaiterOrderHistoryPage() {
  const requests = useWaiterWorkspaceStore((s) => s.requests);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"orders" | "requests">("orders");

  const loadData = useCallback(async () => {
    const res = await orderService.getOrders();
    setOrders(res.data.filter((o) => o.status === "served" || o.status === "cancelled"));
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const completedRequests = requests.filter(
    (r) => r.status === "completed" || r.status === "cancelled"
  );

  const filteredOrders = orders.filter(
    (o) =>
      !search.trim() ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      (o.tableNumber ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredRequests = completedRequests.filter(
    (r) =>
      !search.trim() ||
      r.tableNumber.toLowerCase().includes(search.toLowerCase()) ||
      r.requestDescription.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D1838]">
            Shift Logs
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#39251F] sm:text-3xl">
            Service &amp; Order{" "}
            <span className="font-script font-normal text-[#7D1838]">
              History
            </span>
          </h1>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search table or order #..."
            className="w-full rounded-full border border-[#362019]/15 bg-white py-2 pl-10 pr-4 text-xs text-[#39251F] focus:border-[#7D1838] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setView("orders")}
          className={cn(
            "rounded-full px-4 py-2 text-xs font-semibold cursor-pointer",
            view === "orders"
              ? "bg-[#7D1838] text-[#FFF9F3]"
              : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F]"
          )}
        >
          Served Orders ({filteredOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setView("requests")}
          className={cn(
            "rounded-full px-4 py-2 text-xs font-semibold cursor-pointer",
            view === "requests"
              ? "bg-[#7D1838] text-[#FFF9F3]"
              : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F]"
          )}
        >
          Completed Requests ({filteredRequests.length})
        </button>
      </div>

      {view === "orders" ? (
        filteredOrders.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title="No completed orders found"
            description="Served table orders appear here once delivered."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredOrders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-4 shadow-card space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#39251F] px-2.5 py-0.5 text-xs font-bold text-[#F6D398]">
                      {ord.tableNumber ? `Table ${ord.tableNumber}` : ord.diningMode}
                    </span>
                    <span className="font-display text-lg font-bold text-[#39251F]">
                      #{ord.orderNumber}
                    </span>
                  </div>
                  <Badge variant="cream">{ord.status}</Badge>
                </div>
                <p className="text-xs text-[#6E5248]">
                  {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(", ")}
                </p>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-[#362019]/10">
                  <span className="text-[#6E5248]">
                    {formatTimeAgoOrClock(ord.servedAt ?? ord.updatedAt)} •{" "}
                    {ord.servedByName ?? ord.assignedWaiterName ?? "Floor Team"}
                  </span>
                  <span className="font-bold text-[#7D1838]">
                    {formatPrice(ord.totalAmount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No completed service calls yet"
          description="Attended customer calls and bill requests will be logged here."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-4 shadow-card space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-bold text-[#39251F]">
                  Table {req.tableNumber} • {formatRequestTypeLabel(req.requestType)}
                </span>
                <Badge variant="cream">{req.status}</Badge>
              </div>
              <p className="text-xs text-[#6E5248]">{req.requestDescription}</p>
              <p className="text-[11px] text-[#6E5248]">
                Handled by {req.acceptedByWaiterName ?? req.assignedWaiterName ?? "Staff"} •{" "}
                {formatTimeAgoOrClock(req.completedAt ?? req.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
