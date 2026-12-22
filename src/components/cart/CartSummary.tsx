"use client";

import React from "react";
import { motion } from "motion/react";
import { formatPrice } from "@/lib/formatters";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { useCartStore } from "@/store";

export function CartSummary() {
  const totals = useCartTotals();
  const diningMode = useCartStore((s) => s.diningMode);

  return (
    <div className="space-y-2 text-sm">
      <div className="flex items-center justify-between text-[#6E5248]">
        <span>Subtotal ({totals.itemCount} items)</span>
        <motion.span
          key={totals.subtotal}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          className="font-medium text-[#362019]"
        >
          {formatPrice(totals.subtotal)}
        </motion.span>
      </div>

      {totals.discountAmount > 0 && (
        <div className="flex items-center justify-between text-emerald-800">
          <span>Promo Discount</span>
          <span className="font-semibold">
            -{formatPrice(totals.discountAmount)}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between text-[#6E5248]">
        <span>Cafe GST (5%)</span>
        <span className="font-medium text-[#362019]">
          {formatPrice(totals.taxAmount)}
        </span>
      </div>

      <div className="flex items-center justify-between text-[#6E5248]">
        <span>
          {diningMode === "delivery" ? "Delivery Charge" : "Table / Counter Service"}
        </span>
        <span className="font-medium text-[#362019]">
          {totals.deliveryFee > 0 ? formatPrice(totals.deliveryFee) : "Complimentary"}
        </span>
      </div>

      <div className="my-2 border-t border-[#362019]/12 pt-3 flex items-center justify-between">
        <span className="font-display text-base font-bold text-[#362019]">
          Total Amount
        </span>
        <motion.span
          key={totals.total}
          initial={{ scale: 0.96, opacity: 0.65 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="font-display text-xl font-bold text-[#7C1835]"
        >
          {formatPrice(totals.total)}
        </motion.span>
      </div>
    </div>
  );
}
