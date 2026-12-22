"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Coffee, ShieldAlert, Sparkles } from "lucide-react";
import {
  DEMO_DISCLAIMER_TEXT,
  DEMO_ROLE_CARDS,
} from "@/data/authDemo.data";
import { StaffRole } from "@/types";
import { QuickAccessBar } from "./QuickAccessModals";

interface StudioBrandPanelProps {
  lastUsedRole: StaffRole | null;
  lastUsedName: string | null;
  onResumeLastRole: (role: StaffRole) => void;
  onOpenQuickPin: () => void;
}

export function StudioBrandPanel({
  lastUsedRole,
  lastUsedName,
  onResumeLastRole,
  onOpenQuickPin,
}: StudioBrandPanelProps) {
  const lastRoleCard = lastUsedRole
    ? DEMO_ROLE_CARDS.find((c) => c.role === lastUsedRole)
    : null;

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#362019] p-6 text-[#FFFBF7] shadow-editorial sm:p-8">
      {/* Subtle warm ambient highlight */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#7C1835]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#F6A078]/15 blur-3xl" />

      <div className="relative z-10 space-y-6">
        {/* Studio Header Branding */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7C1835] text-[#F6D398] shadow-burgundy">
              <Coffee className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-xl font-bold leading-none text-[#FFFBF7]">
                Brew &amp; Bite{" "}
                <span className="font-script text-2xl font-normal text-[#F6A078]">
                  Studio
                </span>
              </p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F6D398]">
                Hospitality Command UI
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-full border border-[#FFF0E5]/20 px-3 py-1.5 text-[11px] font-semibold text-[#FFF0E5] transition-colors hover:bg-white/10"
          >
            Customer Site
          </Link>
        </div>

        {/* Editorial Headline */}
        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCEBDD]/12 px-3 py-1 text-[11px] font-semibold text-[#F6D398]">
            <Sparkles className="h-3.5 w-3.5" />
            Cocoa Noir Staff Workspace
          </span>
          <h1 className="font-display text-3xl font-bold leading-tight text-[#FFFBF7] sm:text-4xl">
            Every table, kitchen pass &amp; register in harmony.
          </h1>
          <p className="text-xs leading-relaxed text-[#FFF0E5]/80 sm:text-sm">
            Preview Owner analytics, Manager floor control, Kitchen Kanban, mobile Waiter service, or Cashier settlement from one unified demo sign-in studio.
          </p>
        </div>

        {/* Last-Used Role Shortcut */}
        {lastRoleCard && (
          <button
            type="button"
            onClick={() => onResumeLastRole(lastRoleCard.role)}
            className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-[#F6D398]/35 bg-white/10 px-4 py-3 text-left transition-colors hover:bg-white/15 cursor-pointer"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#F6D398]">
                Last-Used Role Shortcut
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#FFFBF7]">
                Continue as {lastRoleCard.title.split("–")[0].trim()} (
                {lastUsedName || lastRoleCard.defaultName})
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6D398] text-[#362019] transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        )}

        {/* Quick Access Triggers */}
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F6D398]/85">
            Quick Access Utilities
          </p>
          <QuickAccessBar onOpenQuickPin={onOpenQuickPin} />
        </div>
      </div>

      {/* Clear Demo Auth Disclosure */}
      <div className="relative z-10 mt-6 rounded-2xl border border-[#F6A078]/25 bg-black/20 p-3.5 text-[11px] leading-relaxed text-[#FFF0E5]/80">
        <p className="flex items-center gap-1.5 font-bold text-[#F6D398]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          Demo Mode Notice
        </p>
        <p className="mt-1">{DEMO_DISCLAIMER_TEXT}</p>
      </div>
    </div>
  );
}
