"use client";

import React from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChefHat,
  Crown,
  Loader2,
  ReceiptText,
  SlidersHorizontal,
} from "lucide-react";
import { DEMO_ROLE_CARDS, DemoRoleCardConfig } from "@/data/authDemo.data";
import { StaffRole } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

const ROLE_ICON: Record<
  StaffRole,
  React.ComponentType<{ className?: string }>
> = {
  owner: Crown,
  manager: SlidersHorizontal,
  chef: ChefHat,
  waiter: BellRing,
  cashier: ReceiptText,
};

interface DemoRoleCardsProps {
  selectedRole: StaffRole;
  onSelectRole: (role: StaffRole) => void;
  onEnterDashboard: (card: DemoRoleCardConfig) => void;
  loadingRole: StaffRole | null;
}

export function DemoRoleCards({
  selectedRole,
  onSelectRole,
  onEnterDashboard,
  loadingRole,
}: DemoRoleCardsProps) {
  const activeCard =
    DEMO_ROLE_CARDS.find((c) => c.role === selectedRole) ?? DEMO_ROLE_CARDS[0];

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {DEMO_ROLE_CARDS.map((card, idx) => {
          const Icon = ROLE_ICON[card.role];
          const isSelected = selectedRole === card.role;
          const isBusy = loadingRole === card.role;

          return (
            <motion.button
              key={card.role}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.03 }}
              onClick={() => onSelectRole(card.role)}
              onDoubleClick={() => onEnterDashboard(card)}
              className={cn(
                "group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                isSelected
                  ? "border-[#7C1835] bg-[#FFF0E5] ring-2 ring-[#7C1835]/20 shadow-burgundy"
                  : "border-[#362019]/12 bg-white hover:border-[#7C1835]/40 hover:bg-[#FFFBF7]"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                      isSelected
                        ? "bg-[#7C1835] text-[#F6D398]"
                        : "bg-[#FCEBDD] text-[#7C1835] group-hover:bg-[#7C1835] group-hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#362019]">
                      {card.title}
                    </p>
                    <p className="text-[11px] font-medium text-[#6E5248]">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                {isSelected ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#7C1835] px-2 py-0.5 text-[10px] font-bold text-[#FFFBF7]">
                    <CheckCircle2 className="h-3 w-3 text-[#F6D398]" />
                    Selected
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-[#F7EFE7] px-2 py-0.5 text-[10px] font-semibold text-[#6E5248]">
                    {card.badgeText}
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#6E5248]">
                {card.description}
              </p>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#362019]/8 pt-2 text-[11px]">
                <span className="text-[#6E5248]">
                  Persona:{" "}
                  <strong className="text-[#362019]">{card.defaultName}</strong>
                </span>
                <span className="font-mono text-[10px] text-[#7C1835]">
                  {isBusy ? "Opening..." : `PIN ${card.samplePin}`}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Selected Role Launch Strip */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#7C1835]/20 bg-[#FCEBDD]/65 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7C1835]">
            Ready to Preview
          </p>
          <p className="text-sm font-bold text-[#362019]">
            {activeCard.title} •{" "}
            <span className="font-normal text-[#6E5248]">
              {activeCard.defaultName}
            </span>
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={loadingRole !== null}
          onClick={() => onEnterDashboard(activeCard)}
          className="shrink-0"
        >
          {loadingRole === activeCard.role ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Launching...
            </>
          ) : (
            <>
              Launch {activeCard.role.charAt(0).toUpperCase() + activeCard.role.slice(1)} Workspace
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
