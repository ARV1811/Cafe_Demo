"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  requestWaiterBrowserPush,
  waiterService,
} from "@/services/waiterService";
import { useUIStore } from "@/store";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

type NotificationFilter = "all" | "unread" | "ready" | "escalations";

export default function WaiterNotificationsPage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const notifications = useWaiterWorkspaceStore((s) => s.notifications);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);
  const soundEnabled = useWaiterWorkspaceStore((s) => s.soundEnabled);
  const setSoundEnabled = useWaiterWorkspaceStore((s) => s.setSoundEnabled);
  const browserPushEnabled = useWaiterWorkspaceStore(
    (s) => s.browserPushEnabled
  );
  const setBrowserPushEnabled = useWaiterWorkspaceStore(
    (s) => s.setBrowserPushEnabled
  );
  const setNotifications = useWaiterWorkspaceStore((s) => s.setNotifications);
  const connected = useWaiterWorkspaceStore((s) => s.connected);

  const [filter, setFilter] = useState<NotificationFilter>("all");

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.isRead;
    if (filter === "ready") return n.notificationType === "KitchenItemReady";
    if (filter === "escalations") {
      return n.notificationType === "CustomerServiceRequestEscalated";
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleEnableBrowserPush = async () => {
    const permission = await requestWaiterBrowserPush();
    if (permission === "granted") {
      setBrowserPushEnabled(true);
      pushToast({
        title: "Browser Push Enabled",
        description: "Device alerts are active alongside live in-app alerts.",
        tone: "success",
      });
    } else {
      setBrowserPushEnabled(false);
      pushToast({
        title: "In-App Alerts Active",
        description:
          permission === "unsupported"
            ? "Browser push is unavailable; live SSE alerts stay active."
            : "Browser push permission not granted; live in-app sound & toasts continue working.",
        tone: "warning",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D1838]">
            {connected ? "SSE Stream Active" : "Reconnecting Stream..."}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#39251F] sm:text-3xl">
            Live{" "}
            <span className="font-script font-normal text-[#7D1838]">
              Notifications
            </span>
          </h1>
          <p className="mt-1 text-xs text-[#6E5248] sm:text-sm">
            Real-time customer table calls, kitchen ready dishes, and escalations assigned to you.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#362019]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#39251F] cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#7D1838]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#6E5248]" />
            )}
            {soundEnabled ? "Sound On" : "Muted"}
          </button>

          <button
            type="button"
            onClick={handleEnableBrowserPush}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold cursor-pointer",
              browserPushEnabled
                ? "border-emerald-700/25 bg-emerald-50 text-emerald-800"
                : "border-[#362019]/15 bg-white text-[#39251F]"
            )}
          >
            <Smartphone className="h-3.5 w-3.5" />
            {browserPushEnabled ? "Push Active" : "Enable Device Push"}
          </button>

          {unreadCount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={async () => {
                const next = await waiterService.markNotifications({
                  markAllRead: true,
                  waiterId: activeWaiterId,
                });
                setNotifications(next);
              }}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read ({unreadCount})
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "all", label: `All (${notifications.length})` },
            { id: "unread", label: `Unread (${unreadCount})` },
            {
              id: "ready",
              label: `Kitchen Ready (${
                notifications.filter(
                  (n) => n.notificationType === "KitchenItemReady"
                ).length
              })`,
            },
            {
              id: "escalations",
              label: `Escalations (${
                notifications.filter(
                  (n) =>
                    n.notificationType === "CustomerServiceRequestEscalated"
                ).length
              })`,
            },
          ] as Array<{ id: NotificationFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer",
              filter === tab.id
                ? "bg-[#7D1838] text-[#FFF9F3]"
                : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No pending alerts"
          description="You're caught up on all notifications. New calls and ready tickets appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={cn(
                "flex flex-col gap-3 rounded-3xl border p-4 shadow-card sm:flex-row sm:items-center sm:justify-between",
                n.isRead
                  ? "border-[#362019]/10 bg-[#FFF9F3]"
                  : "border-[#7D1838]/30 bg-[#FCEBDD]/55"
              )}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <BellRing
                    className={cn(
                      "h-4 w-4",
                      n.isRead ? "text-[#6E5248]" : "text-[#7D1838]"
                    )}
                  />
                  <span className="font-display text-base font-bold text-[#39251F]">
                    {n.title}
                  </span>
                  {!n.isRead && <Badge variant="burgundy">Unread</Badge>}
                  {n.isCompleted && <Badge variant="cream">Completed</Badge>}
                </div>
                <p className="text-xs text-[#39251F]/85">{n.message}</p>
                <p className="text-[11px] text-[#6E5248]">
                  {formatTimeAgoOrClock(n.createdAt)} • Target:{" "}
                  {n.userName || n.targetRole}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!n.isRead && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const next = await waiterService.markNotifications({
                        notificationId: n.id,
                      });
                      setNotifications(next);
                    }}
                  >
                    Mark Read
                  </Button>
                )}

                {!n.isCompleted && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      if (n.serviceRequestId) {
                        await waiterService
                          .updateServiceRequest({
                            requestId: n.serviceRequestId,
                            action: "complete",
                          })
                          .catch(() => {});
                      }
                      const next = await waiterService.markNotifications({
                        notificationId: n.id,
                        markCompleted: true,
                      });
                      setNotifications(next);
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Completed
                  </Button>
                )}

                <Link href="/admin">
                  <Button type="button" variant="ghost" size="sm">
                    <ClipboardList className="h-3.5 w-3.5" />
                    Service Desk
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
