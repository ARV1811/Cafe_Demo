"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEMO_ROLE_CARDS } from "@/data/authDemo.data";
import { StaffRole } from "@/types";
import { useAdminRoleStore } from "./useAdminRoleStore";
import { useWaiterWorkspaceStore } from "./useWaiterWorkspaceStore";

export type DemoAuthMethod = "standard" | "pin" | "demo";

export interface DemoSessionPreferences {
  staffId: string;
  displayName: string;
  email: string;
  role: StaffRole;
  avatarInitials: string;
  authMethod: DemoAuthMethod;
  signedInAt: string;
}

interface DemoAuthState {
  isSignedIn: boolean;
  session: DemoSessionPreferences | null;
  lastUsedRole: StaffRole | null;
  lastUsedName: string | null;
  loginDemo: (payload: Omit<DemoSessionPreferences, "signedInAt">) => void;
  switchRole: (role: StaffRole) => void;
  logoutDemo: () => void;
}

export const useDemoAuthStore = create<DemoAuthState>()(
  persist(
    (set, get) => ({
      isSignedIn: false,
      session: null,
      lastUsedRole: null,
      lastUsedName: null,

      loginDemo: (payload) => {
        const nextSession: DemoSessionPreferences = {
          ...payload,
          signedInAt: new Date().toISOString(),
        };

        useAdminRoleStore.getState().setRole(payload.role);
        if (payload.role === "waiter") {
          useWaiterWorkspaceStore.getState().setActiveWaiterId(payload.staffId);
        }

        set({
          isSignedIn: true,
          session: nextSession,
          lastUsedRole: payload.role,
          lastUsedName: payload.displayName,
        });
      },

      switchRole: (role) => {
        useAdminRoleStore.getState().setRole(role);
        const roleCard = DEMO_ROLE_CARDS.find((c) => c.role === role);
        const current = get().session;

        if (role === "waiter" && roleCard) {
          useWaiterWorkspaceStore
            .getState()
            .setActiveWaiterId(roleCard.defaultStaffId);
        }

        set({
          lastUsedRole: role,
          lastUsedName: roleCard?.defaultName ?? current?.displayName ?? null,
          session: current
            ? {
                ...current,
                role,
                staffId: roleCard?.defaultStaffId ?? current.staffId,
                displayName: roleCard?.defaultName ?? current.displayName,
                email: roleCard?.defaultEmail ?? current.email,
                avatarInitials:
                  roleCard?.defaultName
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() ?? current.avatarInitials,
              }
            : null,
        });
      },

      logoutDemo: () => {
        set((state) => ({
          isSignedIn: false,
          session: null,
          lastUsedRole: state.session?.role ?? state.lastUsedRole,
          lastUsedName: state.session?.displayName ?? state.lastUsedName,
        }));
      },
    }),
    {
      name: "brew_bite_demo_auth_prefs_v1",
      storage: createJSONStorage(() => localStorage),
      // Store only non-sensitive UI preferences (never passwords or PINs)
      partialize: (state) => ({
        isSignedIn: state.isSignedIn,
        session: state.session,
        lastUsedRole: state.lastUsedRole,
        lastUsedName: state.lastUsedName,
      }),
    }
  )
);
