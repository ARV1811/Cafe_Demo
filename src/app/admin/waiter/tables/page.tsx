"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  PlusCircle,
  Receipt,
  Users,
  X,
} from "lucide-react";
import {
  ConsolidatedBill,
  DiningSession,
  Order,
  StaffMember,
  Table,
} from "@/types";
import {
  diningSessionService,
  orderService,
  staffService,
  tableService,
} from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

type ComputedTableStatus =
  | "Ready to Serve"
  | "Bill Requested"
  | "In Kitchen"
  | "Ordering"
  | "Occupied"
  | "Cleaning"
  | "Available";

function getStatusBadgeTone(status: ComputedTableStatus): string {
  switch (status) {
    case "Ready to Serve":
      return "bg-[#7D1838] text-[#F6D398]";
    case "Bill Requested":
      return "bg-amber-100 text-amber-900 border border-amber-700/20";
    case "In Kitchen":
      return "bg-[#FCEBDD] text-[#7D1838]";
    case "Ordering":
    case "Occupied":
      return "bg-[#39251F] text-[#FFF9F3]";
    case "Cleaning":
      return "bg-sky-100 text-sky-900";
    case "Available":
    default:
      return "bg-emerald-50 text-emerald-800 border border-emerald-700/20";
  }
}

export default function WaiterMyTablesPage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);
  const requests = useWaiterWorkspaceStore((s) => s.requests);

  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sessions, setSessions] = useState<DiningSession[]>([]);
  const [sessionBills, setSessionBills] = useState<
    Record<string, ConsolidatedBill>
  >({});
  const [waiters, setWaiters] = useState<StaffMember[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [inspectOrdersTable, setInspectOrdersTable] = useState<Table | null>(
    null
  );
  const [inspectBill, setInspectBill] = useState<ConsolidatedBill | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [tRes, oRes, sRes, stRes] = await Promise.all([
      tableService.getTables(),
      orderService.getOrders(),
      diningSessionService.getAllSessions(),
      staffService.getStaff(),
    ]);
    setTables(tRes.data);
    setOrders(oRes.data);
    const open = sRes.data.filter(
      (s) => s.status === "active" || s.status === "bill_requested"
    );
    setSessions(open);
    setWaiters(stRes.data.filter((m) => m.role === "waiter" && m.isActive));

    const billEntries = await Promise.all(
      open.map(async (sess) => {
        const b = await diningSessionService.getConsolidatedBill(sess.id);
        return [sess.id, b.data] as const;
      })
    );
    setSessionBills(Object.fromEntries(billEntries));
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const activeWaiter = useMemo(() => {
    if (activeWaiterId === "all") return waiters[0] ?? null;
    return waiters.find((w) => w.id === activeWaiterId) ?? waiters[0] ?? null;
  }, [activeWaiterId, waiters]);

  const isSupervisorView =
    (currentRole === "manager" || currentRole === "owner") &&
    activeWaiterId === "all";

  const assignedTables = useMemo(() => {
    const base = isSupervisorView
      ? tables
      : tables.filter(
          (t) =>
            !t.assignedWaiterId ||
            t.assignedWaiterId === activeWaiter?.id ||
            t.assignedWaiterName === activeWaiter?.name
        );

    return base.map((t) => {
      const session = sessions.find(
        (s) => s.tableNumber.toUpperCase() === t.tableNumber.toUpperCase()
      );
      const bill = session ? sessionBills[session.id] : undefined;
      const tableOrders = orders.filter(
        (o) =>
          o.tableNumber?.toUpperCase() === t.tableNumber.toUpperCase() &&
          (session ? o.diningSessionId === session.id : o.status !== "cancelled")
      );
      const pendingCalls = requests.filter(
        (r) =>
          r.tableNumber.toUpperCase() === t.tableNumber.toUpperCase() &&
          !["completed", "cancelled"].includes(r.status)
      );
      const readyCount = tableOrders.filter(
        (o) =>
          o.status === "ready" ||
          o.items.some((it) => it.itemStatus === "ready")
      ).length;
      const kitchenCount = tableOrders.filter((o) =>
        ["order_placed", "accepted", "preparing"].includes(o.status)
      ).length;

      let computedStatus: ComputedTableStatus = "Available";
      if (readyCount > 0) computedStatus = "Ready to Serve";
      else if (session?.status === "bill_requested") computedStatus = "Bill Requested";
      else if (kitchenCount > 0) computedStatus = "In Kitchen";
      else if (pendingCalls.some((r) => r.requestType === "take_order"))
        computedStatus = "Ordering";
      else if (t.status === "cleaning") computedStatus = "Cleaning";
      else if (session || t.status === "occupied") computedStatus = "Occupied";

      const timestamps = [
        session?.updatedAt,
        ...tableOrders.map((o) => o.updatedAt),
        ...pendingCalls.map((r) => r.createdAt),
      ].filter(Boolean) as string[];
      const lastActivity =
        timestamps.sort(
          (a, b) => new Date(b).getTime() - new Date(a).getTime()
        )[0] ?? null;

      const kitchenLabel =
        readyCount > 0
          ? `${readyCount} ready to serve`
          : kitchenCount > 0
            ? `${kitchenCount} preparing`
            : tableOrders.length > 0
              ? "All served"
              : "No active ticket";

      return {
        table: t,
        session,
        bill,
        tableOrders,
        pendingCalls,
        computedStatus,
        kitchenLabel,
        lastActivity,
      };
    });
  }, [
    tables,
    sessions,
    sessionBills,
    orders,
    requests,
    isSupervisorView,
    activeWaiter?.id,
    activeWaiter?.name,
  ]);

  const filteredTables = assignedTables.filter(
    (entry) => statusFilter === "all" || entry.computedStatus === statusFilter
  );

  const handleOpenTableSession = async (table: Table) => {
    setBusyId(table.id);
    try {
      const res = await diningSessionService.createSession(table.tableNumber);
      pushToast({
        title: `Table ${table.tableNumber} Session Ready`,
        description: `Active Session #${res.data.sessionCode}`,
        tone: "success",
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestBill = async (session: DiningSession) => {
    setBusyId(session.id);
    try {
      await diningSessionService.requestFinalBill(session.id);
      pushToast({
        title: `Final Bill Requested — Table ${session.tableNumber}`,
        description: "Cashier desk has been notified.",
        tone: "success",
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D1838]">
            Assigned Dining Section
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#39251F] sm:text-3xl">
            My{" "}
            <span className="font-script font-normal text-[#7D1838]">
              Tables
            </span>
          </h1>
          <p className="mt-1 text-xs text-[#6E5248] sm:text-sm">
            Track live dining sessions, running bills, kitchen tickets, and pending guest requests.
          </p>
        </div>

        <Link href="/admin/waiter/pos">
          <Button type="button" variant="primary" size="md">
            <PlusCircle className="h-4 w-4" />
            Take New Order
          </Button>
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          "all",
          "Ready to Serve",
          "Bill Requested",
          "In Kitchen",
          "Ordering",
          "Occupied",
          "Cleaning",
          "Available",
        ].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
              statusFilter === st
                ? "bg-[#7D1838] text-[#FFF9F3]"
                : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F]"
            )}
          >
            {st === "all" ? `All (${assignedTables.length})` : st}
          </button>
        ))}
      </div>

      {filteredTables.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No tables match this filter"
          description="Select another table status pill to view your assigned section."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTables.map(
            ({
              table,
              session,
              bill,
              tableOrders,
              pendingCalls,
              computedStatus,
              kitchenLabel,
              lastActivity,
            }) => (
              <div
                key={table.id}
                className="flex flex-col justify-between rounded-3xl border border-[#362019]/12 bg-[#FFF9F3] p-5 shadow-card space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-2xl font-bold text-[#39251F]">
                          Table {table.tableNumber}
                        </span>
                        {pendingCalls.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                            <BellRing className="h-3 w-3" />
                            {pendingCalls.length} Call(s)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6E5248]">
                        {table.zone} • {table.seats} Seats •{" "}
                        {table.assignedWaiterName || "Unassigned"}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-bold",
                        getStatusBadgeTone(computedStatus)
                      )}
                    >
                      {computedStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F7EFE7] p-3 text-xs">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#6E5248]">
                        Session
                      </p>
                      <p className="font-bold text-[#39251F]">
                        {session ? `#${session.sessionCode}` : "No open tab"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#6E5248]">
                        Running Bill
                      </p>
                      <p className="font-bold text-[#7D1838]">
                        {bill ? formatPrice(bill.totalPayable) : "₹0"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#6E5248]">
                        Orders &amp; Kitchen
                      </p>
                      <p className="font-semibold text-[#39251F]">
                        {tableOrders.length} ({kitchenLabel})
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#6E5248]">
                        Last Activity
                      </p>
                      <p className="font-semibold text-[#39251F] flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#7D1838]" />
                        {lastActivity ? formatTimeAgoOrClock(lastActivity) : "Idle"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#362019]/10 pt-3">
                  {!session && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={busyId === table.id}
                      onClick={() => handleOpenTableSession(table)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Open Table
                    </Button>
                  )}

                  <Link
                    href={`/admin/waiter/pos?table=${encodeURIComponent(table.tableNumber)}`}
                  >
                    <Button type="button" variant="primary" size="sm">
                      <ClipboardList className="h-3.5 w-3.5" />
                      Take Order
                    </Button>
                  </Link>

                  <Link
                    href={`/menu?table=${encodeURIComponent(table.tableNumber)}&waiterMode=1`}
                  >
                    <Button type="button" variant="outline" size="sm">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Menu Mode
                    </Button>
                  </Link>

                  {tableOrders.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInspectOrdersTable(table)}
                    >
                      View Orders ({tableOrders.length})
                    </Button>
                  )}

                  {bill && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInspectBill(bill)}
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      Bill
                    </Button>
                  )}

                  {pendingCalls.length > 0 && (
                    <Link href="/admin">
                      <Button type="button" variant="secondary" size="sm">
                        Respond ({pendingCalls.length})
                      </Button>
                    </Link>
                  )}

                  {session && session.status === "active" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === session.id}
                      onClick={() => handleRequestBill(session)}
                    >
                      Request Final Bill
                    </Button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Inspect Table Orders Modal */}
      {inspectOrdersTable && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#39251F]/50 p-4">
          <div className="w-full max-w-lg rounded-3xl border border-[#362019]/15 bg-[#FFF9F3] p-6 shadow-editorial space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D1838]">
                  Table Order Feed
                </p>
                <h2 className="font-display text-2xl font-bold text-[#39251F]">
                  Table {inspectOrdersTable.tableNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectOrdersTable(null)}
                className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FCEBDD] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {orders
                .filter(
                  (o) =>
                    o.tableNumber?.toUpperCase() ===
                    inspectOrdersTable.tableNumber.toUpperCase()
                )
                .map((o) => (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-[#362019]/10 bg-white p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#39251F]">
                        #{o.orderNumber}
                      </span>
                      <Badge variant="burgundy">
                        {o.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {o.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-[#6E5248]">
                        <span>
                          {it.quantity}× {it.name}
                        </span>
                        <span className="font-semibold text-[#39251F]">
                          {it.itemStatus ?? o.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Inspect Consolidated Bill Modal */}
      {inspectBill && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#39251F]/50 p-4">
          <div className="w-full max-w-lg rounded-3xl border border-[#362019]/15 bg-[#FFF9F3] p-6 shadow-editorial space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D1838]">
                  Consolidated Session Tab
                </p>
                <h2 className="font-display text-2xl font-bold text-[#39251F]">
                  Table {inspectBill.session.tableNumber} • #
                  {inspectBill.session.sessionCode}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectBill(null)}
                className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FCEBDD] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
              {inspectBill.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#362019]/10 bg-[#F7EFE7] p-3 space-y-1"
                >
                  <div className="flex justify-between font-bold text-[#39251F]">
                    <span>Ticket #{ord.orderNumber}</span>
                    <span>{formatPrice(ord.totalAmount)}</span>
                  </div>
                  {ord.items.map((it, i) => (
                    <div key={i} className="flex justify-between text-[#6E5248]">
                      <span>
                        {it.quantity}× {it.name}
                      </span>
                      <span>{formatPrice(it.lineTotal)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-[#362019]/10 pt-3 font-bold text-[#7D1838]">
              <span>Running Total (incl. GST)</span>
              <span>{formatPrice(inspectBill.totalPayable)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
