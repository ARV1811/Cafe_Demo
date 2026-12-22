"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Plus,
  QrCode,
  ReceiptText,
  Users,
  X,
} from "lucide-react";
import {
  ConsolidatedBill,
  DiningSession,
  Order,
  StaffMember,
  Table,
  TableStatus,
  TableZone,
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
import { Badge, Button } from "@/components/ui";
import { TableQrCode } from "@/components/qr-order/TableQrCode";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";

export default function AdminTablesPage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const serviceRequests = useWaiterWorkspaceStore((s) => s.requests);

  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [waiters, setWaiters] = useState<StaffMember[]>([]);
  const [sessions, setSessions] = useState<DiningSession[]>([]);
  const [sessionBills, setSessionBills] = useState<
    Record<string, ConsolidatedBill>
  >({});
  const [inspectBill, setInspectBill] = useState<ConsolidatedBill | null>(null);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [transferSource, setTransferSource] = useState<Table | null>(null);
  const [transferTargetNumber, setTransferTargetNumber] = useState<string>("");
  const [mergeSource, setMergeSource] = useState<Table | null>(null);
  const [mergePartnerNumber, setMergePartnerNumber] = useState<string>("");
  const [selectedQrTable, setSelectedQrTable] = useState<Table | null>(null);
  const [qrBaseUrl, setQrBaseUrl] = useState("");
  const [editing, setEditing] = useState<Table | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isLocal) {
      setQrBaseUrl(window.location.origin);
      return;
    }

    let cancelled = false;
    fetch("/api/lan-origin")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { origin?: string } | null) => {
        if (!cancelled) {
          setQrBaseUrl(data?.origin || window.location.origin);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrBaseUrl(window.location.origin);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [tableNumber, setTableNumber] = useState("");
  const [seats, setSeats] = useState("4");
  const [zone, setZone] = useState<TableZone>("Indoor Lounge");
  const [status, setStatus] = useState<TableStatus>("available");

  const loadData = useCallback(async () => {
    const [tRes, oRes, sRes, stRes] = await Promise.all([
      tableService.getTables(),
      orderService.getOrders(),
      diningSessionService.getAllSessions(),
      staffService.getStaff(),
    ]);
    setTables(tRes.data);
    setOrders(oRes.data);
    setWaiters(stRes.data.filter((m) => m.role === "waiter" && m.isActive));
    const active = sRes.data.filter(
      (s) => s.status !== "closed" && s.status !== "expired"
    );
    setSessions(active);

    const billsEntries = await Promise.all(
      active.map(async (session) => {
        const res = await diningSessionService.getConsolidatedBill(session.id);
        return [session.id, res.data] as const;
      })
    );
    setSessionBills(Object.fromEntries(billsEntries));
    setSelectedQrTable((prev) => prev ?? tRes.data.find((t) => t.tableNumber === "T12") ?? tRes.data[0] ?? null);
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const startEdit = (table: Table) => {
    setEditing(table);
    setTableNumber(table.tableNumber);
    setSeats(String(table.seats));
    setZone(table.zone);
    setStatus(table.status ?? "available");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim()) {
      pushToast({ title: "Enter a table number (e.g. T21)", tone: "warning" });
      return;
    }

    try {
      if (editing) {
        await tableService.updateTable(editing.id, {
          tableNumber: tableNumber.trim().toUpperCase(),
          seats: Number(seats) || 2,
          zone,
          status,
        });
        pushToast({ title: `Table ${tableNumber} updated`, tone: "success" });
      } else {
        await tableService.createTable({
          tableNumber: tableNumber.trim().toUpperCase(),
          seats: Number(seats) || 4,
          zone,
          status,
          isActive: true,
        });
        pushToast({ title: `Table ${tableNumber} created`, tone: "success" });
      }
      setEditing(null);
      setTableNumber("");
    } catch (err) {
      pushToast({
        title: "Unable to save table",
        description: err instanceof Error ? err.message : "Error",
        tone: "warning",
      });
    }
  };

  const handleRequestFinalBill = async (sessionId: string) => {
    setBusySessionId(sessionId);
    try {
      await diningSessionService.requestFinalBill(sessionId);
      pushToast({
        title: "Final bill requested",
        description: "Guest session marked as bill requested.",
        tone: "success",
      });
      await loadData();
    } catch (err) {
      pushToast({
        title: "Could not request final bill",
        description: err instanceof Error ? err.message : "Error",
        tone: "warning",
      });
    } finally {
      setBusySessionId(null);
    }
  };

  const canManageWaiterAssignment =
    currentRole === "owner" || currentRole === "manager";

  const handleCloseSession = async (sessionId: string) => {
    setBusySessionId(sessionId);
    try {
      await diningSessionService.closeSession(sessionId, {
        releaseTable: true,
        managerOverride: currentRole === "owner" || currentRole === "manager",
      });
      pushToast({
        title: "Dining session closed",
        description: "Table has been released and set to available.",
        tone: "success",
      });
      if (inspectBill?.session.id === sessionId) {
        setInspectBill(null);
      }
      await loadData();
    } catch (err) {
      pushToast({
        title: "Unable to close session",
        description: err instanceof Error ? err.message : "Error",
        tone: "warning",
      });
    } finally {
      setBusySessionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#362019]">
          Table &amp; QR{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Management
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Create dining tables, generate QR ordering links, track live occupancy, and manage active dining sessions &amp; consolidated bills.
        </p>
      </div>

      {/* Active Dining Sessions Panel */}
      <div className="rounded-3xl border border-[#7C1835]/15 bg-[#FFFBF7] p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
              <ReceiptText className="h-5 w-5 text-[#7C1835]" />
              Active Dining Sessions ({sessions.length})
            </h2>
            <p className="text-xs text-[#6E5248] mt-0.5">
              Inspect consolidated running bills, request final payment, or close settled sessions to release tables.
            </p>
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl bg-[#FFF0E5]/55 px-4 py-4 text-xs text-[#6E5248]">
            No active dining sessions right now. Open a table QR menu link to start a continuous dine-in session.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sessions.map((session) => {
              const bill = sessionBills[session.id];
              const kitchenActive =
                bill?.orders.filter((o) =>
                  ["order_placed", "accepted", "preparing", "ready"].includes(
                    o.status
                  )
                ).length ?? 0;
              const isBusy = busySessionId === session.id;

              return (
                <div
                  key={session.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#362019]/12 bg-[#FFF0E5]/45 p-4 space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xl font-bold text-[#362019]">
                          Table {session.tableNumber}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#7C1835]">
                          Session #{session.sessionCode}
                        </span>
                      </div>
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

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/80 p-2.5 text-xs">
                      <div>
                        <p className="text-[10px] text-[#6E5248]">Orders</p>
                        <p className="font-bold text-[#362019]">
                          {bill?.orderCount ?? session.orderIds.length} (
                          {bill?.totalItemsCount ?? 0} items)
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#6E5248]">Running Bill</p>
                        <p className="font-bold text-[#7C1835]">
                          {bill ? formatPrice(bill.totalPayable) : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#6E5248]">Kitchen</p>
                        <p className="font-semibold text-[#362019]">
                          {kitchenActive > 0
                            ? `${kitchenActive} active`
                            : (bill?.orderCount ?? 0) > 0
                              ? "All served"
                              : "Idle"}
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#6E5248]">
                      Started {formatTimeAgoOrClock(session.createdAt)} •{" "}
                      Payment:{" "}
                      <strong className="text-[#362019]">
                        {session.status === "paid"
                          ? `Paid (${(session.paymentMethod ?? "online").toUpperCase()})`
                          : session.status === "bill_requested"
                            ? "Final Bill Requested"
                            : "Open Tab (Pay Later)"}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[#362019]/10 pt-3">
                    {bill && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setInspectBill(bill)}
                      >
                        <ReceiptText className="h-3.5 w-3.5" />
                        View Consolidated Bill
                      </Button>
                    )}
                    {session.status === "active" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleRequestFinalBill(session.id)}
                      >
                        Request Final Bill
                      </Button>
                    )}
                    {(currentRole === "owner" ||
                      currentRole === "manager" ||
                      session.status === "paid") && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleCloseSession(session.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Close &amp; Release Table
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {tables.map((table) => {
            const tableOrders = orders.filter(
              (o) => o.tableNumber === table.tableNumber
            );
            const activeOrdersCount = tableOrders.filter(
              (o) => !["served", "cancelled"].includes(o.status)
            ).length;
            const pendingCallsCount = serviceRequests.filter(
              (r) =>
                r.tableNumber.toUpperCase() ===
                  table.tableNumber.toUpperCase() &&
                !["completed", "cancelled"].includes(r.status)
            ).length;
            const latestActivityIso =
              tableOrders[0]?.updatedAt ?? tableOrders[0]?.createdAt;
            return (
              <div
                key={table.id}
                className="flex flex-col justify-between rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-2xl font-bold text-[#362019]">
                          {table.tableNumber}
                        </span>
                        <Badge
                          variant={
                            table.status === "occupied"
                              ? "burgundy"
                              : table.status === "reserved"
                                ? "golden"
                                : table.status === "cleaning"
                                  ? "peach"
                                  : "cream"
                          }
                        >
                          {table.status ?? "available"}
                        </Badge>
                        {table.mergedWithTableNumbers &&
                          table.mergedWithTableNumbers.length > 0 && (
                            <Badge variant="outline">
                              Merged +{table.mergedWithTableNumbers.join(", ")}
                            </Badge>
                          )}
                      </div>
                      <p className="mt-1 text-xs text-[#6E5248]">
                        {table.zone} •{" "}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {table.seats} seats
                        </span>
                        {table.assignedWaiterName
                          ? ` • Server: ${table.assignedWaiterName}`
                          : " • Unassigned"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded-full bg-[#FFF0E5] px-2.5 py-0.5 font-semibold text-[#7C1835]">
                          {activeOrdersCount} active orders
                        </span>
                        {pendingCallsCount > 0 && (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-800">
                            {pendingCallsCount} pending requests
                          </span>
                        )}
                        {latestActivityIso && (
                          <span className="text-[#6E5248]">
                            • {formatTimeAgoOrClock(latestActivityIso)}
                          </span>
                        )}
                      </div>
                      {canManageWaiterAssignment && (
                        <div className="mt-2 flex items-center gap-2">
                          <label className="text-[11px] font-semibold text-[#6E5248]">
                            Waiter:
                          </label>
                          <select
                            aria-label={`Assign waiter for ${table.tableNumber}`}
                            value={table.assignedWaiterId ?? ""}
                            onChange={async (e) => {
                              const picked = waiters.find(
                                (w) => w.id === e.target.value
                              );
                              await tableService.assignWaiter(
                                table.id,
                                picked?.id,
                                picked?.name
                              );
                              pushToast({
                                title: picked
                                  ? `Assigned ${picked.name} to ${table.tableNumber}`
                                  : `Cleared waiter assignment for ${table.tableNumber}`,
                                tone: "success",
                              });
                            }}
                            className="rounded-full border border-[#362019]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#362019] focus:border-[#7C1835] focus:outline-none cursor-pointer"
                          >
                            <option value="">Unassigned (Manager Queue)</option>
                            {waiters.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={table.status ?? "available"}
                        aria-label={`Quick status for ${table.tableNumber}`}
                        onChange={async (e) => {
                          const nextStatus = e.target.value as TableStatus;
                          await tableService.updateTable(table.id, {
                            status: nextStatus,
                          });
                          pushToast({
                            title: `Table ${table.tableNumber} → ${nextStatus}`,
                            tone: "success",
                          });
                        }}
                        className="rounded-full border border-[#362019]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#7C1835] cursor-pointer"
                      >
                        <option value="available">Available</option>
                        <option value="occupied">Occupied</option>
                        <option value="reserved">Reserved</option>
                        <option value="cleaning">Cleaning</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => startEdit(table)}
                        aria-label={`Edit ${table.tableNumber}`}
                        className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {tableOrders.length > 0 && (
                    <div className="mt-3 rounded-2xl bg-[#FFF0E5]/70 p-3 text-xs">
                      <p className="font-semibold text-[#7C1835]">
                        Recent Table Orders ({tableOrders.length})
                      </p>
                      {tableOrders.slice(0, 2).map((o) => (
                        <div
                          key={o.id}
                          className="mt-1 flex items-center justify-between text-[#362019]"
                        >
                          <span>
                            #{o.orderNumber} ({o.status.replace("_", " ")})
                          </span>
                          <span className="font-bold">
                            {formatPrice(o.totalAmount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#362019]/10 pt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedQrTable(table)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E5] px-3.5 py-1.5 text-xs font-semibold text-[#7C1835] hover:bg-[#7C1835] hover:text-white transition-colors cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Generate QR
                  </button>
                  <Link
                    href={table.qrPath}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 px-3.5 py-1.5 text-xs font-semibold text-[#362019] hover:border-[#7C1835]"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open {table.tableNumber} Menu
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setTransferSource(table);
                      const target = tables.find(
                        (t) => t.tableNumber !== table.tableNumber
                      );
                      setTransferTargetNumber(target?.tableNumber ?? "");
                    }}
                    className="rounded-full border border-[#362019]/15 px-3 py-1.5 text-xs font-semibold text-[#6E5248] hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
                  >
                    Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMergeSource(table);
                      const target = tables.find(
                        (t) => t.tableNumber !== table.tableNumber
                      );
                      setMergePartnerNumber(target?.tableNumber ?? "");
                    }}
                    className="rounded-full border border-[#362019]/15 px-3 py-1.5 text-xs font-semibold text-[#6E5248] hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
                  >
                    Merge
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* QR Preview First + Create / Edit Table */}
        <div className="space-y-5 lg:col-span-4">
          {selectedQrTable && (
            <div className="rounded-3xl border border-[#7C1835]/20 bg-[#FFF0E5] p-6 text-center shadow-editorial space-y-3.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
                Scannable Table QR Stand
              </p>
              <h3 className="font-display text-2xl font-bold text-[#362019]">
                Table {selectedQrTable.tableNumber}
              </h3>

              <div className="text-left">
                <label className="text-[11px] font-semibold text-[#6E5248]">
                  Mobile LAN Base URL (scan from phone on same Wi-Fi)
                </label>
                <input
                  type="url"
                  value={qrBaseUrl}
                  onChange={(e) => setQrBaseUrl(e.target.value)}
                  placeholder="http://10.155.188.16:3005"
                  className="mt-1 w-full rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 font-mono text-xs text-[#362019]"
                />
              </div>

              <div className="flex justify-center pt-1">
                <TableQrCode
                  qrPath={selectedQrTable.qrPath}
                  tableNumber={selectedQrTable.tableNumber}
                  baseUrl={qrBaseUrl}
                />
              </div>

              <Link
                href={selectedQrTable.qrPath}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#7C1835] px-4 py-2 text-xs font-semibold text-[#FFFBF7]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Test Scan Flow on Desktop
              </Link>
            </div>
          )}

          <form
            onSubmit={handleSave}
            className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              {editing ? `Edit ${editing.tableNumber}` : "Add New Table"}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold">Table Number *</label>
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value.toUpperCase())}
                  placeholder="T20"
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm font-bold uppercase"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Seats</label>
                <input
                  type="number"
                  min={1}
                  value={seats}
                  onChange={(e) => setSeats(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold">Seating Zone</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as TableZone)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              >
                <option value="Indoor Lounge">Indoor Lounge</option>
                <option value="Garden Patio">Garden Patio</option>
                <option value="Window Alcove">Window Alcove</option>
                <option value="Chef Counter">Chef Counter</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold">Table Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TableStatus)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
                <option value="cleaning">Cleaning</option>
              </select>
            </div>

            <div className="flex gap-2">
              <Button type="submit" variant="primary" size="md" className="flex-1">
                <Plus className="h-4 w-4" />
                {editing ? "Save Table" : "Add Table"}
              </Button>
              {editing && (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setEditing(null);
                    setTableNumber("");
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Transfer Table Modal */}
      {transferSource && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 shadow-editorial space-y-4">
            <h3 className="font-display text-xl font-bold text-[#362019]">
              Transfer Table {transferSource.tableNumber}
            </h3>
            <p className="text-xs text-[#6E5248]">
              Move active dining session &amp; open orders to another table cleanly.
            </p>
            <select
              value={transferTargetNumber}
              onChange={(e) => setTransferTargetNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2.5 text-sm"
            >
              {tables
                .filter((t) => t.tableNumber !== transferSource.tableNumber)
                .map((t) => (
                  <option key={t.id} value={t.tableNumber}>
                    Table {t.tableNumber} ({t.zone} • {t.status ?? "available"})
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTransferSource(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={async () => {
                  if (!transferTargetNumber) return;
                  const targetTable = tables.find(
                    (t) => t.tableNumber === transferTargetNumber
                  );
                  cafeRepository.updateSnapshot((prev) => ({
                    ...prev,
                    tables: prev.tables.map((t) => {
                      if (t.id === transferSource.id) {
                        return { ...t, status: "cleaning", activeOrderNumber: undefined };
                      }
                      if (targetTable && t.id === targetTable.id) {
                        return {
                          ...t,
                          status: "occupied",
                          activeOrderNumber: transferSource.activeOrderNumber,
                        };
                      }
                      return t;
                    }),
                    orders: prev.orders.map((o) =>
                      o.tableNumber === transferSource.tableNumber &&
                      o.status !== "served" &&
                      o.status !== "cancelled"
                        ? { ...o, tableNumber: transferTargetNumber }
                        : o
                    ),
                    diningSessions: prev.diningSessions.map((s) =>
                      s.tableNumber === transferSource.tableNumber &&
                      (s.status === "active" || s.status === "bill_requested")
                        ? {
                            ...s,
                            tableId: targetTable?.id ?? s.tableId,
                            tableNumber: transferTargetNumber,
                          }
                        : s
                    ),
                  }));
                  pushToast({
                    title: `Transferred ${transferSource.tableNumber} → ${transferTargetNumber}`,
                    tone: "success",
                  });
                  setTransferSource(null);
                  await loadData();
                }}
              >
                Confirm Transfer
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Merge Tables Modal */}
      {mergeSource && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 shadow-editorial space-y-4">
            <h3 className="font-display text-xl font-bold text-[#362019]">
              Merge Tables with {mergeSource.tableNumber}
            </h3>
            <p className="text-xs text-[#6E5248]">
              Combine seating for larger group reservations.
            </p>
            <select
              value={mergePartnerNumber}
              onChange={(e) => setMergePartnerNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2.5 text-sm"
            >
              {tables
                .filter((t) => t.tableNumber !== mergeSource.tableNumber)
                .map((t) => (
                  <option key={t.id} value={t.tableNumber}>
                    Table {t.tableNumber} ({t.seats} seats • {t.zone})
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMergeSource(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={async () => {
                  if (!mergePartnerNumber) return;
                  const existing = mergeSource.mergedWithTableNumbers ?? [];
                  const nextMerged = Array.from(
                    new Set([...existing, mergePartnerNumber])
                  );
                  await tableService.updateTable(mergeSource.id, {
                    mergedWithTableNumbers: nextMerged,
                    status: "occupied",
                  });
                  pushToast({
                    title: `Merged ${mergeSource.tableNumber} + ${mergePartnerNumber}`,
                    tone: "success",
                  });
                  setMergeSource(null);
                  await loadData();
                }}
              >
                Merge Tables
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Consolidated Table Bill Modal */}
      {inspectBill && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/55 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 shadow-editorial space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#362019]/10 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7C1835]">
                  Consolidated Table Bill
                </p>
                <h3 className="font-display text-2xl font-bold text-[#362019]">
                  Table {inspectBill.session.tableNumber} • Session #
                  {inspectBill.session.sessionCode}
                </h3>
                <p className="text-xs text-[#6E5248] mt-0.5">
                  {inspectBill.orderCount} Orders • {inspectBill.totalItemsCount}{" "}
                  Items • Status:{" "}
                  <strong className="capitalize text-[#362019]">
                    {inspectBill.session.status.replace("_", " ")}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectBill(null)}
                aria-label="Close consolidated bill"
                className="rounded-full p-2 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {inspectBill.orders.length === 0 ? (
              <p className="rounded-2xl bg-[#FFF0E5]/60 p-4 text-xs text-[#6E5248]">
                No orders have been placed in this dining session yet.
              </p>
            ) : (
              <div className="space-y-3">
                {inspectBill.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-[#362019]/10 bg-white p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#362019]">
                        Order #{ord.orderNumber}
                      </span>
                      <Badge variant="burgundy">
                        {ord.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {ord.items.map((item, i) => (
                      <div
                        key={`${ord.id}_${i}`}
                        className="flex items-center justify-between text-[#6E5248]"
                      >
                        <span>
                          {item.quantity}× {item.name}
                          {item.customization?.selectedSize?.label
                            ? ` (${item.customization.selectedSize.label})`
                            : ""}
                          {item.customization?.selectedAddons?.length
                            ? ` + ${item.customization.selectedAddons
                                .map((a) => a.label)
                                .join(", ")}`
                            : ""}
                        </span>
                        <span className="font-semibold text-[#362019]">
                          {formatPrice(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl bg-[#FFF0E5]/70 p-4 text-xs space-y-1.5">
              <div className="flex justify-between text-[#6E5248]">
                <span>Subtotal</span>
                <span>{formatPrice(inspectBill.subtotal)}</span>
              </div>
              {inspectBill.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discounts</span>
                  <span>-{formatPrice(inspectBill.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E5248]">
                <span>Taxes (5% GST)</span>
                <span>{formatPrice(inspectBill.taxAmount)}</span>
              </div>
              {inspectBill.serviceCharge > 0 && (
                <div className="flex justify-between text-[#6E5248]">
                  <span>Service Charge</span>
                  <span>{formatPrice(inspectBill.serviceCharge)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#362019]/10 pt-2 text-base font-bold text-[#7C1835]">
                <span>Total Payable</span>
                <span>{formatPrice(inspectBill.totalPayable)}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {inspectBill.session.status === "active" && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busySessionId === inspectBill.session.id}
                  onClick={() => handleRequestFinalBill(inspectBill.session.id)}
                >
                  Request Final Bill
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={busySessionId === inspectBill.session.id}
                onClick={() => handleCloseSession(inspectBill.session.id)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Close Session &amp; Release Table
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
