"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChefHat,
  Kanban,
  QrCode,
  ReceiptText,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  ConsolidatedBill,
  DiningSession,
  MenuItem,
  Order,
  StaffMember,
  Table,
} from "@/types";
import {
  diningSessionService,
  menuService,
  orderService,
  staffService,
  tableService,
} from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";
import { OrderDetailDrawer } from "@/components/admin/OrderDetailDrawer";

export function ManagerDashboard() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [activeSessions, setActiveSessions] = useState<
    { session: DiningSession; bill: ConsolidatedBill }[]
  >([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadData = useCallback(async () => {
    const [oRes, mRes, tRes, sRes, dsRes] = await Promise.all([
      orderService.getOrders(),
      menuService.getMenu({ includeDrafts: true, includeDisabledCategories: true }),
      tableService.getTables(),
      staffService.getStaff(),
      diningSessionService.getAllSessions(),
    ]);
    setOrders(oRes.data);
    setMenuItems(mRes.data);
    setTables(tRes.data);
    setStaff(sRes.data);

    const openSessions = dsRes.data.filter(
      (s) =>
        s.status === "active" ||
        s.status === "bill_requested" ||
        s.status === "paid"
    );
    const bills = await Promise.all(
      openSessions.map(async (session) => {
        const res = await diningSessionService.getConsolidatedBill(session.id);
        return { session, bill: res.data };
      })
    );
    setActiveSessions(bills);
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const chefs = staff.filter((s) => s.role === "chef" && s.isActive);
  const waiters = staff.filter((s) => s.role === "waiter" && s.isActive);
  const activeKitchenOrders = orders.filter(
    (o) =>
      o.status === "order_placed" ||
      o.status === "accepted" ||
      o.status === "preparing" ||
      o.status === "ready"
  );
  const delayedOrders = activeKitchenOrders.filter(
    (o) =>
      (Date.now() - new Date(o.createdAt).getTime()) / 60_000 >=
      o.estimatedPrepMinutes
  );
  const availableItems = menuItems.filter(
    (m) => m.availabilityStatus === "available" && m.publishStatus === "published"
  );
  const unavailableItems = menuItems.filter(
    (m) => m.availabilityStatus !== "available" || m.publishStatus !== "published"
  );
  const occupiedTables = tables.filter((t) => t.status === "occupied").length;

  const toggleDishStock = async (item: MenuItem) => {
    const next =
      item.availabilityStatus === "available" ? "out_of_stock" : "available";
    await menuService.updateAvailability(item.id, next);
    pushToast({
      title: `${item.name} → ${next.replace("_", " ")}`,
      tone: "success",
    });
  };

  const handleAssignTableWaiter = async (table: Table, waiterId: string) => {
    const waiter = waiters.find((w) => w.id === waiterId);
    await tableService.assignWaiter(
      table.id,
      waiter?.id,
      waiter?.name
    );
    pushToast({
      title: `Table ${table.tableNumber} assigned to ${waiter?.name || "Unassigned"}`,
      tone: "success",
    });
  };

  const handleTableStatusChange = async (
    table: Table,
    nextStatus: "available" | "occupied" | "reserved"
  ) => {
    await tableService.updateTable(table.id, { status: nextStatus });
    pushToast({
      title: `Table ${table.tableNumber} marked ${nextStatus}`,
      tone: "success",
    });
  };

  const handleResolveDelay = async (order: Order) => {
    await orderService.updatePriority(
      order.id,
      "urgent",
      "Escalated by Manager to clear prep delay"
    );
    pushToast({
      title: `Order #${order.orderNumber} Escalated`,
      description: "Flagged Urgent on the Kitchen Display Board.",
      tone: "success",
    });
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
            Floor &amp; Kitchen Supervision
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
            Manager{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Operations
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Supervise active kitchen tickets, assign chefs, monitor delays, and balance table occupancy.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/tables">
            <Button variant="outline" size="md">
              <QrCode className="h-4 w-4" />
              Table Floor
            </Button>
          </Link>
          <Link href="/admin/kitchen">
            <Button variant="primary" size="md">
              <Kanban className="h-4 w-4" />
              Kitchen Kanban Board
            </Button>
          </Link>
        </div>
      </div>

      {/* Operations KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-[#7C1835]/20 bg-[#7C1835] p-5 text-[#FFFBF7] shadow-burgundy">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#F6D398]">
              Active Kitchen
            </span>
            <ChefHat className="h-5 w-5 text-[#F6D398]" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold">
            {activeKitchenOrders.length} Orders
          </p>
          <p className="mt-1 text-xs text-[#FFF0E5]/85">
            {orders.length + 28} total today
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
              Delayed Tickets
            </span>
            <AlertTriangle className="h-5 w-5 text-[#7C1835]" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#7C1835]">
            {delayedOrders.length}
          </p>
          <p className="mt-1 text-xs text-[#6E5248]">
            Past estimated prep window
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
              Table Occupancy
            </span>
            <QrCode className="h-5 w-5 text-[#7C1835]" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#362019]">
            {occupiedTables} / {tables.length}
          </p>
          <p className="mt-1 text-xs text-[#6E5248]">
            Active QR &amp; reserved tables
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#F6D398]/50 p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#362019]">
              Menu Availability
            </span>
            <UtensilsCrossed className="h-5 w-5 text-[#7C1835]" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#362019]">
            {availableItems.length} Live
          </p>
          <p className="mt-1 text-xs text-[#6E5248]">
            {unavailableItems.length} unavailable / draft
          </p>
        </div>
      </div>

      {/* Active Dine-In Sessions Overview */}
      <div className="rounded-3xl border border-[#7C1835]/15 bg-[#FFFBF7] p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
              <QrCode className="h-5 w-5 text-[#7C1835]" />
              Active Dining Sessions ({activeSessions.length})
            </h2>
            <p className="text-xs text-[#6E5248] mt-0.5">
              Live running table tabs across dine-in tables • Total Open Tab:{" "}
              <strong className="text-[#7C1835]">
                {formatPrice(
                  activeSessions.reduce(
                    (acc, entry) => acc + entry.bill.totalPayable,
                    0
                  )
                )}
              </strong>
            </p>
          </div>
          <Link href="/admin/tables">
            <Button variant="outline" size="sm">
              Manage Table Bills
            </Button>
          </Link>
        </div>

        {activeSessions.length === 0 ? (
          <p className="rounded-2xl bg-[#FFF0E5]/55 px-4 py-3 text-xs text-[#6E5248]">
            No active dine-in sessions right now. Sessions open automatically when guests scan a table QR code.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeSessions.map(({ session, bill }) => {
              const preparingCount = bill.orders.filter((o) =>
                ["order_placed", "accepted", "preparing", "ready"].includes(
                  o.status
                )
              ).length;
              return (
                <div
                  key={session.id}
                  className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold text-[#362019]">
                      Table {session.tableNumber}
                    </span>
                    <Badge
                      variant={
                        session.status === "paid"
                          ? "cream"
                          : session.status === "bill_requested"
                            ? "golden"
                            : "burgundy"
                      }
                    >
                      {session.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-semibold text-[#7C1835]">
                    Session #{session.sessionCode}
                  </p>
                  <div className="flex items-center justify-between text-xs text-[#6E5248]">
                    <span>
                      {bill.orderCount} orders • {bill.totalItemsCount} items
                    </span>
                    <span className="font-bold text-[#362019]">
                      {formatPrice(bill.totalPayable)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6E5248]">
                    Kitchen:{" "}
                    {preparingCount > 0
                      ? `${preparingCount} ticket${preparingCount > 1 ? "s" : ""} active`
                      : bill.orderCount > 0
                        ? "All orders served"
                        : "Browsing menu"}{" "}
                    • Payment:{" "}
                    <strong className="text-[#362019]">
                      {session.status === "paid"
                        ? "Paid"
                        : session.status === "bill_requested"
                          ? "Bill Requested"
                          : "Pay Later"}
                    </strong>
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Table Status & Waiter Assignments */}
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#7C1835]" />
            Table Status &amp; Waiter Assignments
          </h2>
          <Link
            href="/admin/tables"
            className="text-xs font-semibold text-[#7C1835] hover:underline"
          >
            Full Floor Setup
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => (
            <div
              key={table.id}
              className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/45 p-3.5 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-display text-lg font-bold text-[#362019]">
                    {table.tableNumber}
                  </span>
                  <span className="ml-2 text-[#6E5248]">{table.zone}</span>
                </div>
                <select
                  value={table.status ?? "available"}
                  onChange={(e) =>
                    handleTableStatusChange(
                      table,
                      e.target.value as "available" | "occupied" | "reserved"
                    )
                  }
                  aria-label={`Table ${table.tableNumber} status`}
                  className="rounded-full border border-[#362019]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#7C1835] cursor-pointer"
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="reserved">Reserved</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6E5248]">Waiter:</span>
                <select
                  value={table.assignedWaiterId ?? ""}
                  onChange={(e) =>
                    handleAssignTableWaiter(table, e.target.value)
                  }
                  aria-label={`Assign waiter for ${table.tableNumber}`}
                  className="rounded-xl border border-[#362019]/15 bg-white px-2.5 py-1 text-[11px] font-medium text-[#362019] cursor-pointer"
                >
                  <option value="">Unassigned</option>
                  {waiters.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chef Workload + Quick Stock Toggle */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#7C1835]" />
            Staff &amp; Chef Workload
          </h2>
          <div className="space-y-3">
            {staff.map((member) => {
              const assignedCount = activeKitchenOrders.filter(
                (o) => o.assignedChefId === member.id
              ).length;
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7C1835] text-xs font-bold text-white">
                      {member.avatarInitials}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#362019]">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-[#6E5248]">
                        {member.role.toUpperCase()} • {member.shift}
                      </p>
                    </div>
                  </div>
                  {member.role === "chef" && (
                    <Badge variant="burgundy">{assignedCount} active</Badge>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Dish Stock Control */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Quick Dish Availability Control
            </h2>
            <Link
              href="/admin/menu"
              className="text-xs font-semibold text-[#7C1835] hover:underline"
            >
              Full Menu
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {menuItems.slice(0, 6).map((item) => {
              const isLive = item.availabilityStatus === "available";
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/45 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#362019]">
                      {item.name}
                    </p>
                    <p className="text-[11px] capitalize text-[#6E5248]">
                      {item.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDishStock(item)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                      isLive
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-[#7C1835] text-white"
                    }`}
                  >
                    {isLive ? "Available" : "Out of Stock"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Tickets Supervision Table */}
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-[#7C1835]" />
            Active Tickets &amp; Chef Assignment
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#362019]/10 text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
                <th className="pb-3">Order</th>
                <th className="pb-3">Table / Mode</th>
                <th className="pb-3">Assigned Chef</th>
                <th className="pb-3">Priority</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#362019]/8">
              {orders.slice(0, 6).map((order) => (
                <tr key={order.id} className="hover:bg-[#FFF0E5]/40">
                  <td className="py-3 font-bold text-[#362019]">
                    #{order.orderNumber}
                    <span className="block text-[11px] font-normal text-[#6E5248]">
                      {formatTimeAgoOrClock(order.createdAt)}
                    </span>
                  </td>
                  <td className="py-3 text-xs">
                    {order.tableNumber
                      ? `Table ${order.tableNumber}`
                      : order.diningMode}
                    {order.diningSessionId && (
                      <span className="block text-[10px] font-semibold text-[#7C1835]">
                        Session #{order.diningSessionId.replace(/^ds_(seed_)?/, "").replace(/_/g, "-").slice(0, 12)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-xs font-medium">
                    {order.assignedChefName || "Unassigned"}
                  </td>
                  <td className="py-3">
                    <Badge
                      variant={
                        order.priority === "urgent" || order.priority === "high"
                          ? "peach"
                          : "cream"
                      }
                    >
                      {order.priority ?? "normal"}
                    </Badge>
                  </td>
                  <td className="py-3">
                    <Badge variant="burgundy">
                      {order.status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {(Date.now() - new Date(order.createdAt).getTime()) /
                        60_000 >=
                        order.estimatedPrepMinutes &&
                        order.status !== "served" &&
                        order.status !== "cancelled" &&
                        order.priority !== "urgent" && (
                          <button
                            type="button"
                            onClick={() => handleResolveDelay(order)}
                            className="rounded-full bg-[#F6A078]/35 px-2.5 py-1 text-[11px] font-bold text-[#7C1835] hover:bg-[#F6A078]/60 cursor-pointer"
                          >
                            Resolve Delay
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-full border border-[#7C1835]/25 px-3 py-1 text-xs font-semibold text-[#7C1835] hover:bg-[#7C1835] hover:text-white cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <OrderDetailDrawer
        order={selectedOrder}
        role="manager"
        chefs={chefs}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
