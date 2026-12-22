"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ServiceRequestRecord,
  WaiterNotificationRecord,
  WaiterPresence,
} from "@/types";

interface WaiterWorkspaceState {
  activeWaiterId: string; // e.g., "stf-4" or "all"
  soundEnabled: boolean;
  browserPushEnabled: boolean;
  connected: boolean;
  requests: ServiceRequestRecord[];
  notifications: WaiterNotificationRecord[];
  waiterPresence: Record<string, WaiterPresence>;
  lastSyncedAt: string | null;

  setActiveWaiterId: (waiterId: string) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setBrowserPushEnabled: (enabled: boolean) => void;
  setConnected: (connected: boolean) => void;
  setSyncedData: (payload: {
    requests: ServiceRequestRecord[];
    notifications: WaiterNotificationRecord[];
    waiterPresence: Record<string, WaiterPresence>;
    updatedAt?: string;
  }) => void;
  setNotifications: (notifications: WaiterNotificationRecord[]) => void;
  setWaiterPresence: (waiterPresence: Record<string, WaiterPresence>) => void;
}

export const useWaiterWorkspaceStore = create<WaiterWorkspaceState>()(
  persist(
    (set) => ({
      activeWaiterId: "stf-4", // Default waiter Nora Patel; managers/owners can choose "all"
      soundEnabled: true,
      browserPushEnabled: false,
      connected: false,
      requests: [],
      notifications: [],
      waiterPresence: {},
      lastSyncedAt: null,

      setActiveWaiterId: (activeWaiterId) => set({ activeWaiterId }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setBrowserPushEnabled: (browserPushEnabled) =>
        set({ browserPushEnabled }),
      setConnected: (connected) => set({ connected }),
      setSyncedData: ({ requests, notifications, waiterPresence, updatedAt }) =>
        set({
          requests,
          notifications,
          waiterPresence,
          lastSyncedAt: updatedAt ?? new Date().toISOString(),
        }),
      setNotifications: (notifications) => set({ notifications }),
      setWaiterPresence: (waiterPresence) => set({ waiterPresence }),
    }),
    {
      name: "brew_bite_waiter_prefs_v1",
      partialize: (state) => ({
        activeWaiterId: state.activeWaiterId,
        soundEnabled: state.soundEnabled,
        browserPushEnabled: state.browserPushEnabled,
      }),
    }
  )
);
