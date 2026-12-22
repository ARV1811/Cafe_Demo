"use client";

import React, { useState } from "react";
import { Check, Tag, X } from "lucide-react";
import { couponService } from "@/services";
import { useCartStore } from "@/store";
import { useCartTotals } from "@/features/cart/useCartTotals";

const QUICK_CODES = ["WELCOME15", "PIZZABREW", "WEEKEND20"];

export function CouponBox() {
  const { subtotal } = useCartTotals();
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const removeCoupon = useCartStore((s) => s.removeCoupon);

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleApply = async (targetCode: string) => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await couponService.validateCoupon(targetCode, subtotal);
      if (res.data.valid && res.data.coupon) {
        applyCoupon(res.data.coupon);
        setFeedback({ type: "success", text: res.data.message });
        setCode("");
      } else {
        setFeedback({ type: "error", text: res.data.message });
      }
    } catch {
      setFeedback({ type: "error", text: "Unable to validate coupon." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/60 p-3.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#362019]">
          <Tag className="h-3.5 w-3.5 text-[#7C1835]" />
          Promo &amp; Offer Code
        </span>
        {appliedCoupon && (
          <button
            type="button"
            onClick={() => {
              removeCoupon();
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7C1835] hover:underline cursor-pointer"
          >
            <X className="h-3 w-3" />
            Remove
          </button>
        )}
      </div>

      {appliedCoupon ? (
        <div className="flex items-center justify-between rounded-xl border border-emerald-700/20 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Check className="h-3.5 w-3.5" />
            {appliedCoupon.code} — {appliedCoupon.title}
          </span>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleApply(code);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Enter code (e.g. WELCOME15)"
            className="flex-1 rounded-full border border-[#362019]/15 bg-[#FFFBF7] px-3.5 py-2 text-xs text-[#362019] placeholder:text-[#6E5248]/60 focus:border-[#7C1835] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="rounded-full bg-[#362019] px-4 py-2 text-xs font-semibold text-[#FFFBF7] transition-colors hover:bg-[#7C1835] disabled:opacity-50 cursor-pointer"
          >
            {loading ? "..." : "Apply"}
          </button>
        </form>
      )}

      {!appliedCoupon && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-[#6E5248]">Try:</span>
          {QUICK_CODES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleApply(c)}
              className="rounded-full border border-[#7C1835]/20 bg-[#FFFBF7] px-2.5 py-0.5 text-[10px] font-semibold text-[#7C1835] hover:bg-[#7C1835] hover:text-white transition-colors cursor-pointer"
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {feedback && (
        <p
          className={`text-xs ${
            feedback.type === "success" ? "text-emerald-800" : "text-[#7C1835]"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
