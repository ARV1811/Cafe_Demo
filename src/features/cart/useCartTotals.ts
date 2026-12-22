"use client";

import { useMemo } from "react";
import { calculateCartTotals, useCartStore } from "@/store";

export function useCartTotals() {
  const items = useCartStore((s) => s.items);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const diningMode = useCartStore((s) => s.diningMode);

  return useMemo(
    () => calculateCartTotals(items, appliedCoupon, diningMode),
    [items, appliedCoupon, diningMode]
  );
}
