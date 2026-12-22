"use client";

import React from "react";
import { motion } from "motion/react";
import { CheckCircle2, Loader2, Minus, Plus } from "lucide-react";
import { formatPrice } from "@/lib/formatters";
import { useReducedMotionSafe } from "@/hooks";
import { cn } from "@/lib/utils";

export function ProductQuantitySelector({
  quantity,
  disabled,
  onDecrement,
  onIncrement,
}: {
  quantity: number;
  disabled?: boolean;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  const { shouldReduceMotion } = useReducedMotionSafe();

  return (
    <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#C6A46A]/55 bg-[#EAE0CE]/55 p-1">
      <motion.button
        type="button"
        disabled={disabled || quantity <= 1}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
        onClick={onDecrement}
        aria-label="Decrease quantity"
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8F3EA] text-[#39231C] transition-colors hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <Minus className="h-3.5 w-3.5" />
      </motion.button>
      <span className="min-w-6 text-center text-sm font-bold text-[#39231C]">
        {quantity}
      </span>
      <motion.button
        type="button"
        disabled={disabled}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
        onClick={onIncrement}
        aria-label="Increase quantity"
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8F3EA] text-[#39231C] transition-colors hover:bg-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <Plus className="h-3.5 w-3.5" />
      </motion.button>
    </div>
  );
}

interface ProductOrderingFooterProps {
  quantity: number;
  totalPrice: number;
  isAvailable: boolean;
  isSubmitting: boolean;
  justAdded: boolean;
  onDecrement: () => void;
  onIncrement: () => void;
  onAdd: () => void;
}

export function ProductOrderingFooter({
  quantity,
  totalPrice,
  isAvailable,
  isSubmitting,
  justAdded,
  onDecrement,
  onIncrement,
  onAdd,
}: ProductOrderingFooterProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();

  return (
    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[#C6A46A]/45 bg-[#F8F3EA] px-6 py-4 xl:px-7">
      <ProductQuantitySelector
        quantity={quantity}
        disabled={!isAvailable || isSubmitting}
        onDecrement={onDecrement}
        onIncrement={onIncrement}
      />

      <motion.button
        type="button"
        disabled={!isAvailable || isSubmitting}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
        onClick={onAdd}
        className={cn(
          "flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55",
          justAdded
            ? "bg-emerald-800 hover:bg-emerald-800"
            : "bg-[#76233D] hover:bg-[#5D1A30]"
        )}
      >
        {!isAvailable ? (
          <span>Currently Unavailable</span>
        ) : isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Adding to Plate...</span>
          </>
        ) : justAdded ? (
          <>
            <CheckCircle2 className="h-4 w-4" />
            <span>Added to Order</span>
          </>
        ) : (
          <span>
            Add to Order ·{" "}
            <span className="font-bold">{formatPrice(totalPrice)}</span>
          </span>
        )}
      </motion.button>
    </div>
  );
}
