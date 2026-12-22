"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Phone,
  Plus,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import { Reservation, ReservationStatus, Table } from "@/types";
import { reservationService, tableService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function AdminReservationsPage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "all">(
    "all"
  );
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");

  // New reservation form
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [partySize, setPartySize] = useState("4");
  const [tableId, setTableId] = useState("");
  const [reservedTime, setReservedTime] = useState(() => {
    const dt = new Date(Date.now() + 2 * 3_600_000);
    dt.setMinutes(0, 0, 0);
    return dt.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async () => {
    const [rRes, tRes] = await Promise.all([
      reservationService.getReservations(),
      tableService.getTables(),
    ]);
    setReservations(rRes.data);
    setTables(tRes.data);
    setTableId((prev) => prev || tRes.data[0]?.id || "");
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestPhone.trim() || !tableId) {
      pushToast({
        title: "Enter guest name, phone, and table",
        tone: "warning",
      });
      return;
    }
    const table = tables.find((t) => t.id === tableId);
    await reservationService.createReservation({
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      partySize: Math.max(1, Number(partySize) || 2),
      tableId,
      tableNumber: table?.tableNumber ?? "T04",
      reservedAt: new Date(reservedTime).toISOString(),
      durationMinutes: 90,
      notes: notes.trim() || undefined,
    });
    setGuestName("");
    setGuestPhone("");
    setNotes("");
    pushToast({
      title: `Reservation created for ${guestName.trim()}`,
      tone: "success",
    });
    await loadData();
  };

  const handleStatusUpdate = async (id: string, status: ReservationStatus) => {
    await reservationService.updateReservationStatus(id, status);
    pushToast({ title: `Reservation marked ${status}`, tone: "success" });
    await loadData();
  };

  const filtered = reservations.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (dateFilter && !r.reservedAt.startsWith(dateFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.guestPhone.toLowerCase().includes(q) ||
        r.tableNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Table{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Reservations
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Manage upcoming dining bookings, guest party sizes, seatings, and reservation history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter reservations by date"
            className="rounded-full border border-[#362019]/15 bg-[#FFFBF7] px-3.5 py-2 text-xs"
          />
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E5248]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest or table..."
              className="rounded-full border border-[#362019]/15 bg-[#FFFBF7] py-2 pl-9 pr-3.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["all", "confirmed", "seated", "completed", "cancelled"] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold capitalize cursor-pointer",
                statusFilter === st
                  ? "bg-[#7C1835] text-white"
                  : "border border-[#362019]/12 bg-[#FFFBF7] text-[#362019]"
              )}
            >
              {st}
            </button>
          )
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Reservations List */}
        <div className="space-y-3 lg:col-span-8">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-6 w-6" />}
              title="No matching reservations"
              description="Adjust your date/status filters or book a new table on the right."
            />
          ) : (
            filtered.map((res) => (
              <div
                key={res.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-bold text-[#362019]">
                      {res.guestName}
                    </span>
                    <span className="rounded-full bg-[#FFF0E5] px-2.5 py-0.5 text-xs font-bold text-[#7C1835]">
                      Table {res.tableNumber}
                    </span>
                    <Badge
                      variant={
                        res.status === "confirmed"
                          ? "golden"
                          : res.status === "seated"
                            ? "burgundy"
                            : res.status === "completed"
                              ? "cream"
                              : "outline"
                      }
                    >
                      {res.status}
                    </Badge>
                  </div>
                  <p className="flex flex-wrap items-center gap-3 text-xs text-[#6E5248]">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-[#7C1835]" />
                      {new Date(res.reservedAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#7C1835]" />
                      {res.partySize} guests
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-[#7C1835]" />
                      {res.guestPhone}
                    </span>
                  </p>
                  {res.notes && (
                    <p className="text-xs italic text-[#7C1835]">
                      Note: {res.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {res.status === "confirmed" && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => handleStatusUpdate(res.id, "seated")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Seat Guests
                    </Button>
                  )}
                  {(res.status === "confirmed" || res.status === "seated") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleStatusUpdate(res.id, "completed")}
                    >
                      Complete
                    </Button>
                  )}
                  {res.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(res.id, "cancelled")}
                      className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 px-3 py-1.5 text-xs font-semibold text-[#6E5248] hover:text-[#7C1835] cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* New Reservation Form */}
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4 lg:col-span-4 h-fit"
        >
          <h2 className="font-display text-xl font-bold text-[#362019]">
            New Reservation
          </h2>
          <div>
            <label className="text-xs font-semibold">Guest Name *</label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Rohan Sharma"
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Phone *</label>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold">Party Size</label>
              <input
                type="number"
                min={1}
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Assign Table</label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.seats}s)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold">Date &amp; Time</label>
            <input
              type="datetime-local"
              value={reservedTime}
              onChange={(e) => setReservedTime(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Birthday, high chair, allergy..."
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
            />
          </div>
          <Button type="submit" variant="primary" size="md" className="w-full">
            <Plus className="h-4 w-4" />
            Book Table
          </Button>
        </form>
      </div>
    </div>
  );
}
