"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  playWaiterNotificationSound,
  showWaiterBrowserPush,
  triggerWaiterVibration,
  waiterService,
} from "@/services/waiterService";
import { useUIStore } from "@/store";
import { useAdminRoleStore } from "@/store/useAdminRoleStore";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { StaffRole, WaiterRealtimeEvent } from "@/types";

interface UseWaiterRealtimeOptions {
  mode: "staff" | "customer";
  tableNumber?: string | null;
  enabled?: boolean;
}

/**
 * Connects clients to `/api/events` SSE stream and keeps Waiter Service Requests,
 * Notifications, Presence, Orders, and Sessions synchronized across desktop and mobile.
 */
export function useWaiterRealtime(options: UseWaiterRealtimeOptions) {
  const { mode, tableNumber, enabled = true } = options;
  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);
  const setConnected = useWaiterWorkspaceStore((s) => s.setConnected);
  const setSyncedData = useWaiterWorkspaceStore((s) => s.setSyncedData);
  const pushToast = useUIStore((s) => s.pushToast);

  const seenEventIdsRef = useRef<Set<string>>(new Set());

  const effectiveRole: StaffRole =
    mode === "customer" ? "waiter" : currentRole;
  const effectiveWaiterId =
    effectiveRole === "owner" || effectiveRole === "manager"
      ? activeWaiterId
      : activeWaiterId === "all"
        ? "stf-4"
        : activeWaiterId;

  const syncNow = useCallback(async () => {
    if (!enabled) return;
    if (mode === "customer" && !tableNumber) return;

    try {
      const data = await waiterService.fetchState({
        role: effectiveRole,
        waiterId: mode === "customer" ? undefined : effectiveWaiterId,
        table: mode === "customer" ? tableNumber ?? undefined : undefined,
        reconcile: true,
      });

      setSyncedData({
        requests: data.serviceRequests,
        notifications: data.notifications,
        waiterPresence: data.waiterPresence,
        updatedAt: data.updatedAt,
      });
    } catch {
      // Offline / transient network retry handled by periodic + SSE reconnect
    }
  }, [enabled, mode, tableNumber, effectiveRole, effectiveWaiterId, setSyncedData]);

  useEffect(() => {
    if (!enabled) return;
    if (mode === "customer" && !tableNumber) return;

    syncNow();

    const qs = new URLSearchParams();
    qs.set("role", effectiveRole);
    if (mode === "customer" && tableNumber) {
      qs.set("table", tableNumber);
    } else {
      qs.set("waiterId", effectiveWaiterId);
    }

    const source = new EventSource(`/api/events?${qs.toString()}`);

    source.addEventListener("connected", () => {
      setConnected(true);
    });

    const handleRealtimeEvent = (raw: MessageEvent) => {
      try {
        const parsed = JSON.parse(raw.data) as WaiterRealtimeEvent;
        if (seenEventIdsRef.current.has(parsed.id)) return;
        seenEventIdsRef.current.add(parsed.id);
        if (seenEventIdsRef.current.size > 200) {
          seenEventIdsRef.current.clear();
        }

        if (mode === "staff") {
          const prefs = useWaiterWorkspaceStore.getState();
          const notif = parsed.payload?.notification as
            | { title?: string; message?: string }
            | undefined;

          if (
            parsed.event === "WaiterNotificationReceived" ||
            parsed.event === "KitchenItemReady" ||
            parsed.event === "BillRequested" ||
            parsed.event === "CustomerServiceRequestCreated"
          ) {
            if (prefs.soundEnabled) {
              playWaiterNotificationSound(
                parsed.event === "BillRequested" ? "urgent" : "normal"
              );
            }
            triggerWaiterVibration();
            if (notif?.title) {
              pushToast({
                title: notif.title,
                description: notif.message,
                tone: parsed.event === "KitchenItemReady" ? "success" : "burgundy",
              });
              if (prefs.browserPushEnabled) {
                showWaiterBrowserPush(notif.title, notif.message || "");
              }
            }
          }
        } else if (
          mode === "customer" &&
          parsed.event === "CustomerServiceRequestAccepted"
        ) {
          pushToast({
            title: "Waiter is on the way",
            description: "Your request was accepted by our service team.",
            tone: "success",
          });
        }
      } catch {
        // Ignore malformed payloads
      }

      syncNow();
    };

    const eventNames = [
      "CustomerServiceRequestCreated",
      "CustomerServiceRequestAssigned",
      "CustomerServiceRequestAccepted",
      "CustomerServiceRequestCompleted",
      "WaiterOrderCreated",
      "KitchenOrderUpdated",
      "KitchenItemReady",
      "WaiterNotificationReceived",
      "TableSessionUpdated",
      "TableAssignmentUpdated",
      "BillRequested",
      "WaiterPresenceUpdated",
    ];

    eventNames.forEach((evt) => source.addEventListener(evt, handleRealtimeEvent));

    source.onerror = () => {
      setConnected(false);
    };

    // Fallback lightweight refresh every 15s for escalation timer updates & offline recovery
    const interval = setInterval(syncNow, 15_000);

    return () => {
      clearInterval(interval);
      source.close();
      setConnected(false);
    };
  }, [
    enabled,
    mode,
    tableNumber,
    effectiveRole,
    effectiveWaiterId,
    syncNow,
    setConnected,
    pushToast,
  ]);

  return { syncNow };
}
