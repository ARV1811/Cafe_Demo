"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  Droplets,
  HelpCircle,
  Receipt,
  Send,
  Sparkles,
  Utensils,
} from "lucide-react";
import { useWaiterRealtime } from "@/hooks/useWaiterRealtime";
import { formatRequestTypeLabel } from "@/lib/waiterLabels";
import { waiterService } from "@/services/waiterService";
import { useUIStore } from "@/store";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { ServiceRequestRecord, ServiceRequestType } from "@/types";
import { cn } from "@/lib/utils";
import { formatTimeAgoOrClock } from "@/lib/formatters";

const OTHER_OPTIONS: Array<{
  type: ServiceRequestType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "need_water", label: "Need Water", icon: Droplets },
  { type: "extra_cutlery", label: "Extra Cutlery", icon: Utensils },
  { type: "menu_recommendation", label: "Menu Recommendation", icon: Sparkles },
  { type: "napkins", label: "Napkins", icon: ClipboardList },
  { type: "other_request", label: "Other Request", icon: HelpCircle },
];

function getCustomerStages(req: ServiceRequestRecord): Array<{
  key: string;
  label: string;
  done: boolean;
  active: boolean;
}> {
  const s = req.status;
  const acceptedOrPast = [
    "accepted",
    "attending",
    "in_progress",
    "completed",
  ].includes(s);
  const attendingOrPast = ["attending", "in_progress", "completed"].includes(
    s
  );
  const completed = s === "completed";

  if (req.requestType === "take_order") {
    return [
      {
        key: "assigned",
        label: "Waiter Assigned",
        done: true,
        active: !acceptedOrPast,
      },
      {
        key: "arriving",
        label: "Waiter Arriving",
        done: acceptedOrPast,
        active: acceptedOrPast && !attendingOrPast,
      },
      {
        key: "taking",
        label: "Order Being Taken",
        done: attendingOrPast,
        active: attendingOrPast && !completed,
      },
      {
        key: "completed",
        label: "Order Captured",
        done: completed,
        active: completed,
      },
    ];
  }

  if (req.requestType === "request_bill") {
    return [
      {
        key: "sent",
        label: "Bill Request Sent",
        done: true,
        active: !acceptedOrPast,
      },
      {
        key: "preparing",
        label: "Being Prepared",
        done: acceptedOrPast && !completed,
        active: acceptedOrPast && !attendingOrPast,
      },
      {
        key: "ready",
        label: "Bill Ready",
        done: attendingOrPast || completed,
        active: attendingOrPast || completed,
      },
    ];
  }

  return [
    {
      key: "sent",
      label: "Request Sent",
      done: true,
      active: !acceptedOrPast,
    },
    {
      key: "accepted",
      label: "Waiter Accepted",
      done: acceptedOrPast,
      active: acceptedOrPast && !attendingOrPast,
    },
    {
      key: "attending",
      label: "Waiter Attending",
      done: attendingOrPast,
      active: attendingOrPast && !completed,
    },
    {
      key: "completed",
      label: "Completed",
      done: completed,
      active: completed,
    },
  ];
}

export function ServiceAssistanceCard({
  tableNumber,
  diningSessionId,
  onBillRequested,
}: {
  tableNumber: string;
  diningSessionId?: string;
  onBillRequested?: () => void;
}) {
  const pushToast = useUIStore((s) => s.pushToast);
  const { syncNow } = useWaiterRealtime({
    mode: "customer",
    tableNumber,
    enabled: Boolean(tableNumber),
  });

  const allRequests = useWaiterWorkspaceStore((s) => s.requests);
  const [otherOpen, setOtherOpen] = useState(false);
  const [selectedOther, setSelectedOther] =
    useState<ServiceRequestType>("need_water");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState<string | null>(null);

  const tableRequests = allRequests.filter(
    (r) =>
      r.tableNumber.toUpperCase() === tableNumber.toUpperCase() &&
      r.status !== "cancelled"
  );
  const activeRequests = tableRequests
    .filter((r) => r.status !== "completed")
    .slice(0, 3);
  const recentlyCompleted = tableRequests
    .filter(
      (r) =>
        r.status === "completed" &&
        Date.now() - new Date(r.completedAt ?? r.createdAt).getTime() <
          20 * 60_000
    )
    .slice(0, 1);

  const visibleTrackerList = [...activeRequests, ...recentlyCompleted];

  const handleSend = async (
    requestType: ServiceRequestType,
    customDescription?: string
  ) => {
    setSending(requestType);
    try {
      await waiterService.createServiceRequest({
        tableNumber,
        diningSessionId,
        requestType,
        requestDescription: customDescription?.trim() || undefined,
      });
      await syncNow();
      pushToast({
        title: `${formatRequestTypeLabel(requestType)} Sent`,
        description: `Your table request for Table ${tableNumber} is with our floor service team.`,
        tone: "success",
      });
      if (requestType === "request_bill") {
        onBillRequested?.();
      }
      setNote("");
      setOtherOpen(false);
    } catch (err) {
      pushToast({
        title: "Could not reach floor desk",
        description:
          err instanceof Error ? err.message : "Please try again in a moment.",
        tone: "warning",
      });
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-4 shadow-card space-y-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D1838]">
            Table Service Assistance
          </p>
          <p className="text-xs text-[#6E5248]">
            Tap any option below to notify your table server instantly.
          </p>
        </div>
        <span className="rounded-full bg-[#FCEBDD] px-3 py-1 text-[11px] font-semibold text-[#7D1838]">
          Table {tableNumber}
        </span>
      </div>

      {/* 4 Main Customer Service Actions */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          disabled={sending !== null}
          onClick={() => handleSend("call_waiter", note)}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#7D1838] px-3 py-2.5 text-xs font-semibold text-[#FFF9F3] shadow-xs transition-colors hover:bg-[#64152F] disabled:opacity-60 cursor-pointer"
        >
          <BellRing className="h-4 w-4 text-[#F6D398]" />
          <span>{sending === "call_waiter" ? "Sending..." : "Call Waiter"}</span>
        </button>

        <button
          type="button"
          disabled={sending !== null}
          onClick={() =>
            handleSend(
              "take_order",
              note || "Guest would like a waiter to take their order at the table."
            )
          }
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#7D1838]/25 bg-[#FCEBDD]/75 px-3 py-2.5 text-xs font-semibold text-[#7D1838] transition-colors hover:bg-[#FCEBDD] disabled:opacity-60 cursor-pointer"
        >
          <ClipboardList className="h-4 w-4" />
          <span>
            {sending === "take_order" ? "Sending..." : "Take My Order"}
          </span>
        </button>

        <button
          type="button"
          disabled={sending !== null}
          onClick={() => handleSend("request_bill", note)}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#362019]/15 bg-[#F6D398]/45 px-3 py-2.5 text-xs font-semibold text-[#39251F] transition-colors hover:bg-[#F6D398]/70 disabled:opacity-60 cursor-pointer"
        >
          <Receipt className="h-4 w-4 text-[#7D1838]" />
          <span>
            {sending === "request_bill" ? "Sending..." : "Request Bill"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setOtherOpen((v) => !v)}
          className={cn(
            "flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer",
            otherOpen
              ? "border-[#7D1838] bg-[#7D1838]/10 text-[#7D1838]"
              : "border-[#362019]/15 bg-white text-[#39251F] hover:border-[#7D1838]/40"
          )}
        >
          <HelpCircle className="h-4 w-4 text-[#7D1838]" />
          <span>Other Assistance</span>
        </button>
      </div>

      {/* Expandable Other Assistance Selector + Optional Message */}
      <AnimatePresence>
        {otherOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl border border-[#362019]/12 bg-[#F7EFE7]/80 p-3.5 space-y-3"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5248]">
              Choose what you need
            </p>
            <div className="flex flex-wrap gap-2">
              {OTHER_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = selectedOther === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setSelectedOther(opt.type)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                      active
                        ? "border-[#7D1838] bg-[#7D1838] text-[#FFF9F3]"
                        : "border-[#362019]/15 bg-white text-[#39251F] hover:border-[#7D1838]/40"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={140}
                placeholder="Optional short message (e.g., 2 glasses cold water)..."
                className="flex-1 rounded-full border border-[#362019]/15 bg-white px-4 py-2 text-xs text-[#39251F] focus:border-[#7D1838] focus:outline-none"
              />
              <button
                type="button"
                disabled={sending !== null}
                onClick={() => handleSend(selectedOther, note)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#7D1838] px-4 py-2 text-xs font-semibold text-[#FFF9F3] hover:bg-[#64152F] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sending === selectedOther ? "Sending..." : "Send Request"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Customer Live Service Request Tracker */}
      {visibleTrackerList.length > 0 && (
        <div className="space-y-2.5 border-t border-[#362019]/10 pt-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5248]">
            Live Service Request Status
          </p>
          <div className="space-y-2">
            {visibleTrackerList.map((req) => {
              const stages = getCustomerStages(req);
              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#362019]/10 bg-white p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={cn(
                          "h-4 w-4",
                          req.status === "completed"
                            ? "text-emerald-700"
                            : "text-[#7D1838]"
                        )}
                      />
                      <span className="text-xs font-bold text-[#39251F]">
                        {formatRequestTypeLabel(req.requestType)}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6E5248]">
                      {formatTimeAgoOrClock(req.createdAt)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                    {stages.map((st) => (
                      <div
                        key={st.key}
                        className={cn(
                          "rounded-xl px-2 py-1.5 text-center text-[10px] font-semibold transition-colors",
                          st.active
                            ? "bg-[#7D1838] text-[#FFF9F3]"
                            : st.done
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-700/20"
                              : "bg-[#F7EFE7] text-[#6E5248]"
                        )}
                      >
                        {st.label}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
