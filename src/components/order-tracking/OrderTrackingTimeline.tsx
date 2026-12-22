"use client";

import React from "react";
import { motion } from "motion/react";
import { Check, ChefHat, ClipboardCheck, ShieldCheck, Sparkles, Utensils, XCircle } from "lucide-react";
import { OrderStatus, OrderTimelineStep } from "@/types";
import { formatTimeAgoOrClock } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/hooks";

const STEP_ICONS: Record<
  OrderStatus,
  React.ComponentType<{ className?: string }>
> = {
  order_placed: ClipboardCheck,
  accepted: ShieldCheck,
  preparing: ChefHat,
  ready: Sparkles,
  served: Utensils,
  cancelled: XCircle,
};

interface OrderTrackingTimelineProps {
  timeline: OrderTimelineStep[];
  currentStatus: OrderStatus;
  onSimulateNext?: (next: OrderStatus) => void;
}

const ORDER_SEQUENCE: OrderStatus[] = [
  "order_placed",
  "accepted",
  "preparing",
  "ready",
  "served",
];

export function OrderTrackingTimeline({
  timeline,
  currentStatus,
  onSimulateNext,
}: OrderTrackingTimelineProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();
  const currentIdx = ORDER_SEQUENCE.indexOf(currentStatus);
  const nextStatus =
    currentIdx >= 0 && currentIdx < ORDER_SEQUENCE.length - 1
      ? ORDER_SEQUENCE[currentIdx + 1]
      : null;

  return (
    <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
            Live Kitchen Tracker
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold text-[#362019]">
            Order Status
          </h3>
        </div>

        {nextStatus && onSimulateNext && (
          <button
            type="button"
            onClick={() => onSimulateNext(nextStatus)}
            className="rounded-full border border-[#7C1835]/25 bg-[#FFF0E5] px-4 py-1.5 text-xs font-semibold text-[#7C1835] hover:bg-[#7C1835] hover:text-white transition-colors cursor-pointer"
          >
            Advance Stage (Demo)
          </button>
        )}
      </div>

      <div className="mt-7 space-y-6">
        {timeline.map((step, idx) => {
          const Icon = STEP_ICONS[step.status];
          const isLast = idx === timeline.length - 1;

          return (
            <div key={step.status} className="relative flex gap-4">
              {/* Vertical Connector Line */}
              {!isLast && (
                <div className="absolute left-5 top-11 bottom-[-24px] w-0.5 bg-[#362019]/10">
                  {step.completed && !step.active && (
                    <motion.div
                      initial={shouldReduceMotion ? { height: "100%" } : { height: 0 }}
                      animate={{ height: "100%" }}
                      transition={{ duration: 0.45 }}
                      className="w-full bg-[#7C1835]"
                    />
                  )}
                </div>
              )}

              {/* Step Node */}
              <motion.div
                animate={
                  step.active && !shouldReduceMotion
                    ? { scale: [1, 1.08, 1] }
                    : { scale: 1 }
                }
                transition={{
                  duration: 2,
                  repeat: step.active ? Infinity : 0,
                  ease: "easeInOut",
                }}
                className={cn(
                  "relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  step.completed
                    ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7] shadow-burgundy"
                    : "border-[#362019]/15 bg-[#FFF0E5] text-[#6E5248]"
                )}
              >
                {step.completed && !step.active ? (
                  <Check className="h-4 w-4 text-[#F6D398]" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </motion.div>

              {/* Step Text */}
              <div className="flex-1 pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={cn(
                      "font-display text-base font-bold",
                      step.completed ? "text-[#362019]" : "text-[#6E5248]"
                    )}
                  >
                    {step.label}
                  </p>
                  {step.timestamp && (
                    <span className="text-xs font-medium text-[#7C1835]">
                      {formatTimeAgoOrClock(step.timestamp)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#6E5248]">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
