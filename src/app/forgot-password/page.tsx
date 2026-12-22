"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ForgotPasswordPanel } from "@/components/auth/ForgotPasswordPanel";
import { StudioBrandPanel } from "@/components/auth/StudioBrandPanel";
import { useDemoAuthStore } from "@/store/useDemoAuthStore";
import { DEMO_ROLE_CARDS } from "@/data/authDemo.data";
import { StaffRole } from "@/types";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const lastUsedRole = useDemoAuthStore((s) => s.lastUsedRole);
  const lastUsedName = useDemoAuthStore((s) => s.lastUsedName);
  const loginDemo = useDemoAuthStore((s) => s.loginDemo);

  const handleResumeLastRole = (role: StaffRole) => {
    const card = DEMO_ROLE_CARDS.find((c) => c.role === role);
    if (!card) return;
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
    router.push(card.landingRoute);
  };

  return (
    <div className="min-h-screen bg-[#FFF0E5]/70 px-4 py-6 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8 lg:py-10">
      <div className="mx-auto grid w-full max-w-6xl gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <StudioBrandPanel
            lastUsedRole={mounted ? lastUsedRole : null}
            lastUsedName={mounted ? lastUsedName : null}
            onResumeLastRole={handleResumeLastRole}
            onOpenQuickPin={() => router.push("/login?mode=pin")}
          />
        </div>
        <div className="rounded-3xl border border-[#362019]/12 bg-[#FFFBF7] p-6 shadow-editorial sm:p-8 lg:col-span-7">
          <ForgotPasswordPanel onBackToLogin={() => router.push("/login")} />
        </div>
      </div>
    </div>
  );
}
