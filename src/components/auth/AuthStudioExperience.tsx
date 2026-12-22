"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { KeyRound, Lock, Sparkles } from "lucide-react";
import {
  DEMO_ROLE_CARDS,
  DemoEmployeeCredential,
  DemoRoleCardConfig,
} from "@/data/authDemo.data";
import { useDemoAuthStore } from "@/store/useDemoAuthStore";
import { useUIStore } from "@/store";
import { useReducedMotionSafe } from "@/hooks";
import { StaffRole } from "@/types";
import { cn } from "@/lib/utils";
import { StudioBrandPanel } from "./StudioBrandPanel";
import { DemoRoleCards } from "./DemoRoleCards";
import { StandardLoginForm } from "./StandardLoginForm";
import { QuickStaffPinLogin } from "./QuickStaffPinLogin";
import { ForgotPasswordPanel } from "./ForgotPasswordPanel";

type AuthTabMode = "demo" | "standard" | "pin";

export function AuthStudioExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { shouldReduceMotion } = useReducedMotionSafe();

  const loginDemo = useDemoAuthStore((s) => s.loginDemo);
  const lastUsedRole = useDemoAuthStore((s) => s.lastUsedRole);
  const lastUsedName = useDemoAuthStore((s) => s.lastUsedName);
  const pushToast = useUIStore((s) => s.pushToast);

  const initialModeParam = searchParams.get("mode") as AuthTabMode | null;
  const initialViewParam = searchParams.get("view");

  const [tabMode, setTabMode] = useState<AuthTabMode>(
    initialModeParam === "standard" || initialModeParam === "pin"
      ? initialModeParam
      : "demo"
  );
  const [showForgotPassword, setShowForgotPassword] = useState(
    initialViewParam === "forgot-password"
  );
  const [forgotEmailPrefill, setForgotEmailPrefill] = useState("");
  const [selectedRole, setSelectedRole] = useState<StaffRole>("owner");
  const [loadingRole, setLoadingRole] = useState<StaffRole | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (lastUsedRole) {
      setSelectedRole(lastUsedRole);
    }
  }, [lastUsedRole]);

  useEffect(() => {
    if (
      initialModeParam === "demo" ||
      initialModeParam === "standard" ||
      initialModeParam === "pin"
    ) {
      setTabMode(initialModeParam);
      setShowForgotPassword(false);
    }
  }, [initialModeParam]);

  const handleLaunchRoleCard = async (card: DemoRoleCardConfig) => {
    setLoadingRole(card.role);
    await new Promise((r) => setTimeout(r, 320));
    loginDemo({
      staffId: card.defaultStaffId,
      displayName: card.defaultName,
      email: card.defaultEmail,
      role: card.role,
      avatarInitials: card.defaultName
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      authMethod: "demo",
    });
    pushToast({
      title: `Signed in as ${card.defaultName}`,
      description: `${card.title} preview unlocked.`,
      tone: "success",
    });
    setLoadingRole(null);
    router.push(card.landingRoute);
  };

  const handleEmployeeAuthSuccess = (
    employee: DemoEmployeeCredential,
    authMethod: "standard" | "pin"
  ) => {
    const roleCard = DEMO_ROLE_CARDS.find((c) => c.role === employee.role);
    loginDemo({
      staffId: employee.id,
      displayName: employee.name,
      email: employee.email,
      role: employee.role,
      avatarInitials: employee.avatarInitials,
      authMethod,
    });
    pushToast({
      title: `Welcome, ${employee.name}`,
      description: `Redirecting to ${employee.role.toUpperCase()} workspace.`,
      tone: "success",
    });
    router.push(roleCard?.landingRoute ?? "/admin");
  };

  const handleResumeLastRole = (role: StaffRole) => {
    const card = DEMO_ROLE_CARDS.find((c) => c.role === role);
    if (card) {
      handleLaunchRoleCard(card);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF0E5]/70 px-4 py-6 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8 lg:py-10">
      <motion.div
        initial={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="mx-auto grid w-full max-w-6xl gap-5 lg:grid-cols-12"
      >
        {/* Left Split Panel: Branding, Last-Used Shortcut & Quick Access */}
        <div className="lg:col-span-5">
          <StudioBrandPanel
            lastUsedRole={mounted ? lastUsedRole : null}
            lastUsedName={mounted ? lastUsedName : null}
            onResumeLastRole={handleResumeLastRole}
            onOpenQuickPin={() => {
              setShowForgotPassword(false);
              setTabMode("pin");
            }}
          />
        </div>

        {/* Right Split Panel: Auth Tabs / Forgot Password */}
        <div className="rounded-3xl border border-[#362019]/12 bg-[#FFFBF7] p-5 shadow-editorial sm:p-7 lg:col-span-7">
          {showForgotPassword ? (
            <ForgotPasswordPanel
              initialEmail={forgotEmailPrefill}
              onBackToLogin={() => setShowForgotPassword(false)}
            />
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 border-b border-[#362019]/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7C1835]">
                    Staff Studio Sign In
                  </p>
                  <h2 className="mt-0.5 font-display text-2xl font-bold text-[#362019]">
                    Choose Access Method
                  </h2>
                </div>

                {/* 3 Login Option Tabs */}
                <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#362019]/10 bg-[#F7EFE7] p-1">
                  {(
                    [
                      { id: "demo", label: "Demo Roles", icon: Sparkles },
                      { id: "standard", label: "Email & Password", icon: Lock },
                      { id: "pin", label: "Staff PIN", icon: KeyRound },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = tabMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTabMode(item.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                          active
                            ? "bg-[#7C1835] text-[#FFFBF7] shadow-2xs"
                            : "text-[#362019] hover:text-[#7C1835]"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {tabMode === "demo" && (
                <DemoRoleCards
                  selectedRole={selectedRole}
                  onSelectRole={setSelectedRole}
                  onEnterDashboard={handleLaunchRoleCard}
                  loadingRole={loadingRole}
                />
              )}

              {tabMode === "standard" && (
                <StandardLoginForm
                  onSuccess={(emp) => handleEmployeeAuthSuccess(emp, "standard")}
                  onForgotPassword={(prefill) => {
                    setForgotEmailPrefill(prefill ?? "");
                    setShowForgotPassword(true);
                  }}
                />
              )}

              {tabMode === "pin" && (
                <QuickStaffPinLogin
                  onSuccess={(emp) => handleEmployeeAuthSuccess(emp, "pin")}
                />
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
