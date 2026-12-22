"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  MapPin,
  PlusCircle,
  Power,
  Receipt,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import {
  ConsolidatedBill,
  DiningSession,
  Order,
  ServiceRequestRecord,
  StaffMember,
  Table,
} from "@/types";
import {
  diningSessionService,
  orderService,
  staffService,
  tableService,
} from "@/services";
import { waiterService } from "@/services/waiterService";
import { formatRequestTypeLabel } from "@/lib/waiterLabels";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

type ServiceDeskTab =
  | "all"
  | "new_calls"
  | "take_order"
  | "ready_serve"
  | "in_progress"
  | "bill_requests"
  | "completed";

function formatWaitDuration(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s wait`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m wait`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m wait`;
}

export function WaiterDashboard() {
  const pushToast = useUIStore((s) => s.pushToast);
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);
  const setActiveWaiterId = useWaiterWorkspaceStore((s) => s.setActiveWaiterId);
  const serviceRequests = useWaiterWorkspaceStore((s) => s.requests);
  const waiterPresence = useWaiterWorkspaceStore((s) => s.waiterPresence);
  const setWaiterPresence = useWaiterWorkspaceStore((s) => s.setWaiterPresence);
  const notifications = useWaiterWorkspaceStore((s) => s.notifications);

  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sessions, setSessions] = useState<DiningSession[]>([]);
  const [sessionBills, setSessionBills] = useState<
    Record<string, ConsolidatedBill>
  >({});
  const [waiters, setWaiters] = useState<StaffMember[]>([]);
  const [activeTab, setActiveTab] = useState<ServiceDeskTab>("all");
  const [inspectBill, setInspectBill] = useState<ConsolidatedBill | null>(null);
  const [inspectReadyOrder, setInspectReadyOrder] = useState<Order | null>(null);
  const [selectedItemIndices, setSelectedItemIndices] = useState<number[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadData = useCallback(async () => {
    const [tRes, oRes, sRes, stRes] = await Promise.all([
      tableService.getTables(),
      orderService.getOrders(),
      diningSessionService.getAllSessions(),
      staffService.getStaff(),
    ]);

    setTables(tRes.data);
    setOrders(oRes.data);
    const openSessions = sRes.data.filter(
      (s) => s.status === "active" || s.status === "bill_requested"
    );
    setSessions(openSessions);
    setWaiters(stRes.data.filter((m) => m.role === "waiter" && m.isActive));

    const billPairs = await Promise.all(
      openSessions.map(async (s) => {
        const b = await diningSessionService.getConsolidatedBill(s.id);
        return [s.id, b.data] as const;
      })
    );
    setSessionBills(Object.fromEntries(billPairs));
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const currentWaiter = useMemo(() => {
    if (activeWaiterId === "all") return waiters[0] ?? null;
    return waiters.find((w) => w.id === activeWaiterId) ?? waiters[0] ?? null;
  }, [activeWaiterId, waiters]);

  const effectiveWaiterFilter =
    (currentRole === "manager" || currentRole === "owner") &&
    activeWaiterId === "all"
      ? "all"
      : currentWaiter?.id ?? "all";

  const currentPresence = currentWaiter
    ? waiterPresence[currentWaiter.id]
    : undefined;
  const isOnline = currentPresence ? currentPresence.isOnline : true;

  const myTables = useMemo(() => {
    if (effectiveWaiterFilter === "all") return tables;
    return tables.filter(
      (t) =>
        t.assignedWaiterId === effectiveWaiterFilter ||
        t.assignedWaiterName === currentWaiter?.name
    );
  }, [tables, effectiveWaiterFilter, currentWaiter?.name]);

  const myTableNumbers = useMemo(
    () => new Set(myTables.map((t) => t.tableNumber.toUpperCase())),
    [myTables]
  );

  const stationLabel = useMemo(() => {
    if (effectiveWaiterFilter === "all") return "All Floor Stations";
    if (currentPresence?.station) return currentPresence.station;
    const zones = Array.from(new Set(myTables.map((t) => t.zone)));
    return zones.length > 0 ? zones.join(" & ") : "Main Dining Lounge";
  }, [effectiveWaiterFilter, currentPresence?.station, myTables]);

  const myRequests = useMemo(() => {
    return serviceRequests.filter((r) => {
      if (effectiveWaiterFilter === "all") return true;
      return (
        !r.assignedWaiterId ||
        r.assignedWaiterId === effectiveWaiterFilter ||
        myTableNumbers.has(r.tableNumber.toUpperCase())
      );
    });
  }, [serviceRequests, effectiveWaiterFilter, myTableNumbers]);

  // Orders with any item ready to serve (supports partial serving)
  const readyOrders = useMemo(() => {
    return orders.filter((o) => {
      const tableOk =
        !o.tableNumber ||
        effectiveWaiterFilter === "all" ||
        myTableNumbers.has(o.tableNumber.toUpperCase());
      if (!tableOk || o.status === "cancelled" || o.status === "served") {
        return false;
      }
      const hasReadyItem = o.items.some((it) => it.itemStatus === "ready");
      return o.status === "ready" || hasReadyItem;
    });
  }, [orders, effectiveWaiterFilter, myTableNumbers]);

  const newCallsList = myRequests.filter(
    (r) =>
      ["pending", "assigned", "escalated"].includes(r.status) &&
      r.requestType !== "take_order" &&
      r.requestType !== "request_bill"
  );
  const orderRequestsList = myRequests.filter(
    (r) =>
      r.requestType === "take_order" &&
      !["completed", "cancelled"].includes(r.status)
  );
  const inProgressList = myRequests.filter((r) =>
    ["accepted", "attending", "in_progress"].includes(r.status)
  );
  const billRequestsList = myRequests.filter(
    (r) =>
      r.requestType === "request_bill" &&
      !["completed", "cancelled"].includes(r.status)
  );
  const completedRequestsList = myRequests.filter(
    (r) => r.status === "completed"
  );
  const servedOrdersToday = orders.filter(
    (o) =>
      o.status === "served" &&
      (!o.tableNumber ||
        effectiveWaiterFilter === "all" ||
        myTableNumbers.has(o.tableNumber.toUpperCase()))
  );
  const completedServicesToday =
    completedRequestsList.length + servedOrdersToday.length;

  const activeAllRequests = myRequests.filter(
    (r) => r.status !== "completed" && r.status !== "cancelled"
  );

  const visibleRequests = useMemo(() => {
    switch (activeTab) {
      case "new_calls":
        return myRequests.filter((r) =>
          ["pending", "assigned", "escalated"].includes(r.status)
        );
      case "take_order":
        return orderRequestsList;
      case "in_progress":
        return inProgressList;
      case "bill_requests":
        return billRequestsList;
      case "completed":
        return completedRequestsList;
      case "ready_serve":
        return [];
      case "all":
      default:
        return activeAllRequests;
    }
  }, [
    activeTab,
    myRequests,
    orderRequestsList,
    inProgressList,
    billRequestsList,
    completedRequestsList,
    activeAllRequests,
  ]);

  const showReadyInCurrentTab =
    activeTab === "all" || activeTab === "ready_serve";

  const unreadAlerts = notifications.filter((n) => !n.isRead).length;
  const isManagerOrOwner =
    currentRole === "manager" || currentRole === "owner";

  const handleToggleOnline = async () => {
    if (!currentWaiter) return;
    try {
      const next = await waiterService.setPresence({
        waiterId: currentWaiter.id,
        isOnline: !isOnline,
        station: stationLabel,
      });
      setWaiterPresence(next);
      pushToast({
        title: !isOnline
          ? `${currentWaiter.name} is Online`
          : `${currentWaiter.name} marked Offline`,
        description: !isOnline
          ? "Receiving real-time calls for assigned tables."
          : "Incoming table calls will route to floor escalation.",
        tone: !isOnline ? "success" : "warning",
      });
    } catch (err) {
      pushToast({
        title: "Status update failed",
        description: err instanceof Error ? err.message : "Error",
        tone: "warning",
      });
    }
  };

  const handleRequestAction = async (
    req: ServiceRequestRecord,
    action: "accept" | "attending" | "in_progress" | "complete" | "cancel"
  ) => {
    setBusyId(req.id);
    try {
      await waiterService.updateServiceRequest({
        requestId: req.id,
        action,
        actorId: currentWaiter?.id ?? "stf-4",
        actorName: currentWaiter?.name ?? "Nora Patel",
        actorRole: currentRole,
      });
      await waiterService.fetchState({
        role: currentRole,
        waiterId: effectiveWaiterFilter,
      });
      pushToast({
        title: `Table ${req.tableNumber} • ${action.replace("_", " ")}`,
        tone: action === "cancel" ? "warning" : "success",
      });
    } catch (err) {
      pushToast({
        title: "Action could not be completed",
        description: err instanceof Error ? err.message : "Conflict error",
        tone: "warning",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenServeDrawer = (order: Order) => {
    const readyIndices = order.items
      .map((it, idx) =>
        it.itemStatus === "ready" ||
        (order.status === "ready" && it.itemStatus !== "served")
          ? idx
          : -1
      )
      .filter((i) => i >= 0);
    setSelectedItemIndices(readyIndices);
    setInspectReadyOrder(order);
  };

  const handleServeSelectedItems = async (
    order: Order,
    itemIndices?: number[]
  ) => {
    setBusyId(order.id);
    try {
      await orderService.serveOrderItems(
        order.id,
        itemIndices,
        currentWaiter?.id,
        currentWaiter?.name ?? "Waiter"
      );
      pushToast({
        title: `Served items for #${order.orderNumber}`,
        description: order.tableNumber
          ? `Delivered to Table ${order.tableNumber}.`
          : "Order delivery updated.",
        tone: "success",
      });
      setInspectReadyOrder(null);
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const billRequestedTables = sessions.filter(
    (s) => s.status === "bill_requested"
  );

  return (
    <div className="space-y-5">
      {/* Cocoa Noir Editorial Service Header */}
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D1838]">
                Brew &amp; Bite Studio
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEBDD] px-2.5 py-0.5 text-[11px] font-semibold text-[#7D1838]">
                <MapPin className="h-3 w-3" />
                {stationLabel}
              </span>
              <button
                type="button"
                onClick={handleToggleOnline}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold transition-colors cursor-pointer",
                  isOnline
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                    : "bg-rose-50 text-rose-800 border border-rose-700/20"
                )}
              >
                <Power className="h-3 w-3" />
                {isOnline ? "Online on Floor" : "Offline (Escalating)"}
              </button>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#39251F] sm:text-3xl">
              Waiter{" "}
              <span className="font-script font-normal text-[#7D1838]">
                Service Desk
              </span>
            </h1>
            <p className="text-xs text-[#6E5248] sm:text-sm">
              Signed in as{" "}
              <strong className="text-[#39251F]">
                {effectiveWaiterFilter === "all"
                  ? "All Waiters (Supervisor View)"
                  : currentWaiter?.name ?? "Floor Waiter"}
              </strong>{" "}
              • Live customer calls, kitchen ready dishes &amp; table sessions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select logged-in waiter"
              value={activeWaiterId}
              onChange={(e) => setActiveWaiterId(e.target.value)}
              className="rounded-full border border-[#362019]/15 bg-[#F7EFE7] px-3.5 py-2 text-xs font-semibold text-[#39251F] focus:border-[#7D1838] focus:outline-none cursor-pointer"
            >
              {isManagerOrOwner && (
                <option value="all">All Floor Stations</option>
              )}
              {waiters.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <Link
              href="/admin/waiter/notifications"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#362019]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#39251F] hover:border-[#7D1838]/40"
            >
              <Bell className="h-3.5 w-3.5 text-[#7D1838]" />
              Alerts ({unreadAlerts})
            </Link>

            <Link
              href="/admin/waiter/pos"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7D1838] px-4 py-2 text-xs font-semibold text-[#FFF9F3] shadow-burgundy hover:bg-[#64152F]"
            >
              <PlusCircle className="h-3.5 w-3.5 text-[#F6D398]" />
              Take Order
            </Link>
          </div>
        </div>
      </div>

      {/* 6 Summary Cards (Click to filter relevant requests) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          {
            label: "New Customer Calls",
            value: newCallsList.length,
            tone: "bg-[#FCEBDD] border-[#7D1838]/20 text-[#39251F]",
            accent: "text-[#7D1838]",
            onClick: () => setActiveTab("new_calls"),
          },
          {
            label: "Order Requests",
            value: orderRequestsList.length,
            tone: "bg-[#FFF9F3] border-[#362019]/10 text-[#39251F]",
            accent: "text-[#7D1838]",
            onClick: () => setActiveTab("take_order"),
          },
          {
            label: "Ready to Serve",
            value: readyOrders.length,
            tone: "bg-[#7D1838] border-[#7D1838] text-[#FFF9F3]",
            accent: "text-[#F6D398]",
            onClick: () => setActiveTab("ready_serve"),
          },
          {
            label: "My Assigned Tables",
            value: myTables.length,
            tone: "bg-[#FFF9F3] border-[#362019]/10 text-[#39251F]",
            accent: "text-[#7D1838]",
            href: "/admin/waiter/tables",
          },
          {
            label: "Bills Requested",
            value: Math.max(billRequestsList.length, billRequestedTables.length),
            tone: "bg-[#F6D398]/50 border-[#362019]/12 text-[#39251F]",
            accent: "text-[#7D1838]",
            onClick: () => setActiveTab("bill_requests"),
          },
          {
            label: "Completed Today",
            value: completedServicesToday,
            tone: "bg-emerald-50/75 border-emerald-700/15 text-emerald-950",
            accent: "text-emerald-800",
            onClick: () => setActiveTab("completed"),
          },
        ].map((card) =>
          card.href ? (
            <Link
              key={card.label}
              href={card.href}
              className={cn(
                "rounded-2xl border p-3.5 text-left shadow-card transition-transform hover:-translate-y-0.5",
                card.tone
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                {card.label}
              </p>
              <p className={cn("mt-1 font-display text-2xl font-bold", card.accent)}>
                {card.value}
              </p>
            </Link>
          ) : (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={cn(
                "rounded-2xl border p-3.5 text-left shadow-card transition-transform active:scale-[0.98] cursor-pointer",
                card.tone
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                {card.label}
              </p>
              <p className={cn("mt-1 font-display text-2xl font-bold", card.accent)}>
                {card.value}
              </p>
            </button>
          )
        )}
      </div>

      {/* Service Request Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            {
              id: "all",
              label: `All (${activeAllRequests.length + readyOrders.length})`,
            },
            {
              id: "new_calls",
              label: `New Calls (${
                myRequests.filter((r) =>
                  ["pending", "assigned", "escalated"].includes(r.status)
                ).length
              })`,
            },
            {
              id: "take_order",
              label: `Take Order (${orderRequestsList.length})`,
            },
            {
              id: "ready_serve",
              label: `Ready to Serve (${readyOrders.length})`,
            },
            {
              id: "in_progress",
              label: `In Progress (${inProgressList.length})`,
            },
            {
              id: "bill_requests",
              label: `Bill Requests (${billRequestsList.length})`,
            },
            {
              id: "completed",
              label: `Completed (${completedRequestsList.length})`,
            },
          ] as Array<{ id: ServiceDeskTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === tab.id
                ? "bg-[#7D1838] text-[#FFF9F3] shadow-burgundy"
                : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F] hover:border-[#7D1838]/35"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Service Request Feed */}
      {visibleRequests.length === 0 &&
      (!showReadyInCurrentTab || readyOrders.length === 0) ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="No pending service requests"
          description="You're all caught up. New customer requests will appear here automatically."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Ready to Serve Kitchen Cards */}
          {showReadyInCurrentTab &&
            readyOrders.map((order) => {
              const readyItems = order.items.filter(
                (it) =>
                  it.itemStatus === "ready" ||
                  (order.status === "ready" && it.itemStatus !== "served")
              );
              const unreadyItems = order.items.filter(
                (it) => it.itemStatus !== "ready" && it.itemStatus !== "served"
              );

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-3xl border border-[#7D1838]/25 bg-[#FFF9F3] p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#7D1838] px-3 py-0.5 text-xs font-bold text-[#F6D398]">
                          {order.tableNumber
                            ? `Table ${order.tableNumber}`
                            : order.diningMode.replace("_", " ")}
                        </span>
                        <span className="font-display text-lg font-bold text-[#39251F]">
                          Ready to Serve • #{order.orderNumber}
                        </span>
                      </div>
                      <p className="flex items-center gap-2 text-xs text-[#6E5248]">
                        <Clock className="h-3.5 w-3.5 text-[#7D1838]" />
                        <span>
                          {formatTimeAgoOrClock(order.readyAt || order.updatedAt)} (
                          {formatWaitDuration(
                            order.readyAt || order.updatedAt,
                            nowMs
                          )}
                          )
                        </span>
                        {order.assignedWaiterName && (
                          <span>• {order.assignedWaiterName}</span>
                        )}
                      </p>
                    </div>
                    <Badge variant="golden">
                      {unreadyItems.length > 0 ? "Partial Ready" : "All Ready"}
                    </Badge>
                  </div>

                  <div className="rounded-2xl bg-[#F7EFE7] p-3 text-xs space-y-1.5">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${order.id}-${idx}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[#39251F]">
                          {item.quantity}× {item.name}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                            item.itemStatus === "served"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.itemStatus === "ready" ||
                                  order.status === "ready"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-white text-[#6E5248]"
                          )}
                        >
                          {item.itemStatus === "served"
                            ? "Served"
                            : item.itemStatus === "ready" ||
                                order.status === "ready"
                              ? "Ready"
                              : "Preparing"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={busyId === order.id}
                      onClick={() => handleOpenServeDrawer(order)}
                    >
                      <Utensils className="h-3.5 w-3.5" />
                      Serve Items ({readyItems.length})
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === order.id}
                      onClick={() =>
                        handleServeSelectedItems(
                          order,
                          readyItems.map((ri) => order.items.indexOf(ri))
                        )
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Delivered
                    </Button>
                  </div>
                </motion.div>
              );
            })}

          {/* Customer Service Request Cards */}
          {visibleRequests.map((req) => {
            const session = sessions.find(
              (s) =>
                s.id === req.diningSessionId ||
                s.tableNumber.toUpperCase() === req.tableNumber.toUpperCase()
            );
            const bill = session ? sessionBills[session.id] : undefined;
            const isClosed =
              req.status === "completed" || req.status === "cancelled";

            return (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "rounded-3xl border p-4 shadow-card space-y-3",
                  req.status === "escalated"
                    ? "border-rose-700/35 bg-rose-50/40"
                    : "border-[#362019]/12 bg-[#FFF9F3]"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#39251F] px-3 py-0.5 text-xs font-bold text-[#F6D398]">
                        Table {req.tableNumber}
                      </span>
                      <span className="font-display text-lg font-bold text-[#39251F]">
                        {formatRequestTypeLabel(req.requestType)}
                      </span>
                      {req.priority === "urgent" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-800">
                          <AlertTriangle className="h-3 w-3" />
                          Urgent
                        </span>
                      )}
                      {req.priority === "high" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                          High
                        </span>
                      )}
                    </div>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-[#6E5248]">
                      <Clock className="h-3.5 w-3.5 text-[#7D1838]" />
                      <span>
                        {formatTimeAgoOrClock(req.createdAt)} •{" "}
                        {isClosed
                          ? req.status
                          : formatWaitDuration(req.createdAt, nowMs)}
                      </span>
                      <span>
                        • Server:{" "}
                        <strong className="text-[#39251F]">
                          {req.acceptedByWaiterName ??
                            req.assignedWaiterName ??
                            "Floor Queue"}
                        </strong>
                      </span>
                    </p>
                  </div>

                  <Badge
                    variant={
                      req.status === "completed"
                        ? "cream"
                        : req.status === "escalated"
                          ? "peach"
                          : "burgundy"
                    }
                  >
                    {req.status.replace("_", " ")}
                  </Badge>
                </div>

                <div className="rounded-2xl bg-[#FCEBDD]/55 p-3 text-xs text-[#39251F] space-y-1">
                  <p className="font-medium">{req.requestDescription}</p>
                  {req.escalationReason && (
                    <p className="text-[11px] font-semibold text-rose-800">
                      Escalation: {req.escalationReason}
                    </p>
                  )}
                </div>

                {!isClosed && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {["pending", "assigned", "escalated"].includes(
                      req.status
                    ) && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={busyId === req.id}
                        onClick={() => handleRequestAction(req, "accept")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Accept Request
                      </Button>
                    )}

                    {req.requestType === "take_order" ? (
                      <>
                        <Link
                          href={`/admin/waiter/pos?table=${encodeURIComponent(req.tableNumber)}`}
                        >
                          <Button type="button" variant="secondary" size="sm">
                            <ClipboardList className="h-3.5 w-3.5" />
                            Take Order (POS)
                          </Button>
                        </Link>
                        <Link
                          href={`/menu?table=${encodeURIComponent(req.tableNumber)}&waiterMode=1`}
                        >
                          <Button type="button" variant="outline" size="sm">
                            <ExternalLink className="h-3.5 w-3.5" />
                            Menu Waiter Mode
                          </Button>
                        </Link>
                      </>
                    ) : req.requestType === "request_bill" ? (
                      <>
                        {bill && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setInspectBill(bill)}
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Consolidated Bill ({formatPrice(bill.totalPayable)})
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === req.id}
                          onClick={async () => {
                            if (session && session.status === "active") {
                              await diningSessionService.requestFinalBill(
                                session.id
                              );
                            }
                            await handleRequestAction(req, "attending");
                          }}
                        >
                          Notify Billing Desk
                        </Button>
                      </>
                    ) : (
                      req.status === "accepted" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === req.id}
                          onClick={() => handleRequestAction(req, "attending")}
                        >
                          Mark as Attending
                        </Button>
                      )
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === req.id}
                      onClick={() => handleRequestAction(req, "complete")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      {req.requestType === "request_bill"
                        ? "Mark Attended"
                        : "Complete Request"}
                    </Button>

                    {isManagerOrOwner && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === req.id}
                        onClick={() => handleRequestAction(req, "cancel")}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Partial / Item-Level Serving Drawer Modal */}
      {inspectReadyOrder && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#39251F]/50 p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#362019]/15 bg-[#FFF9F3] p-6 shadow-editorial space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D1838]">
                  Verify &amp; Serve Order
                </p>
                <h2 className="font-display text-2xl font-bold text-[#39251F]">
                  {inspectReadyOrder.tableNumber
                    ? `Table ${inspectReadyOrder.tableNumber} • `
                    : ""}
                  #{inspectReadyOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectReadyOrder(null)}
                className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FCEBDD] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {inspectReadyOrder.items.map((item, idx) => {
                const alreadyServed = item.itemStatus === "served";
                const isReady =
                  item.itemStatus === "ready" ||
                  inspectReadyOrder.status === "ready";
                const checked = selectedItemIndices.includes(idx);

                return (
                  <label
                    key={`${inspectReadyOrder.id}_pick_${idx}`}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-2xl border p-3 text-xs",
                      alreadyServed
                        ? "border-emerald-700/20 bg-emerald-50/70 opacity-75"
                        : isReady
                          ? "border-[#7D1838]/30 bg-white cursor-pointer"
                          : "border-[#362019]/10 bg-[#F7EFE7]/80 opacity-65"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        disabled={alreadyServed || !isReady}
                        checked={alreadyServed ? true : checked}
                        onChange={(e) => {
                          setSelectedItemIndices((prev) =>
                            e.target.checked
                              ? [...prev, idx]
                              : prev.filter((x) => x !== idx)
                          );
                        }}
                        className="h-4 w-4 accent-[#7D1838]"
                      />
                      <span className="font-semibold text-[#39251F]">
                        {item.quantity}× {item.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#7D1838]">
                      {alreadyServed
                        ? "Served"
                        : isReady
                          ? "Ready"
                          : "In Kitchen"}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                className="flex-1"
                onClick={() => setInspectReadyOrder(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                className="flex-1"
                disabled={selectedItemIndices.length === 0 || busyId !== null}
                onClick={() =>
                  handleServeSelectedItems(
                    inspectReadyOrder,
                    selectedItemIndices
                  )
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                Serve Selected ({selectedItemIndices.length})
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Consolidated Table Bill Modal */}
      {inspectBill && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#39251F]/50 p-4">
          <div className="w-full max-w-lg rounded-3xl border border-[#362019]/15 bg-[#FFF9F3] p-6 shadow-editorial space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D1838]">
                  Consolidated Session Bill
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

            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {inspectBill.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#362019]/10 bg-[#F7EFE7]/65 p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between font-bold text-[#39251F]">
                    <span>Order #{ord.orderNumber}</span>
                    <span>{formatPrice(ord.totalAmount)}</span>
                  </div>
                  {ord.items.map((it, idx) => (
                    <div
                      key={`${ord.id}-i-${idx}`}
                      className="flex justify-between text-[#6E5248]"
                    >
                      <span>
                        {it.quantity}× {it.name}
                      </span>
                      <span>{formatPrice(it.lineTotal)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="border-t border-[#362019]/10 pt-3 flex items-center justify-between text-base font-bold text-[#7D1838]">
              <span>Total Payable (incl. GST)</span>
              <span>{formatPrice(inspectBill.totalPayable)}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {inspectBill.session.status === "active" && (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="flex-1"
                  onClick={async () => {
                    await diningSessionService.requestFinalBill(
                      inspectBill.session.id
                    );
                    pushToast({
                      title: `Final bill requested for Table ${inspectBill.session.tableNumber}`,
                      tone: "success",
                    });
                    setInspectBill(null);
                  }}
                >
                  Send Bill Request to Cashier
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setInspectBill(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
