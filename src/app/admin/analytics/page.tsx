"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BarChart3, QrCode, TrendingUp, UtensilsCrossed } from "lucide-react";
import { cafeRepository } from "@/repositories/cafeRepository";
import { MenuItem, Order } from "@/types";
import { formatPrice } from "@/lib/formatters";

const CATEGORY_SHARE = [
  { name: "Pizza", percent: 34, revenue: 125350, color: "bg-[#7C1835]" },
  { name: "Pasta", percent: 22, revenue: 81100, color: "bg-[#F6A078]" },
  { name: "Burger", percent: 18, revenue: 66350, color: "bg-[#F6D398]" },
  { name: "Drinks", percent: 14, revenue: 51600, color: "bg-[#362019]" },
  { name: "Desserts & Snacks", percent: 12, revenue: 44300, color: "bg-[#9B2848]" },
];

const PEAK_HOURS = [
  { label: "9 AM", pct: 42 },
  { label: "11 AM", pct: 65 },
  { label: "1 PM", pct: 94 },
  { label: "4 PM", pct: 72 },
  { label: "7 PM", pct: 100 },
  { label: "9 PM", pct: 78 },
];

export default function AdminAnalyticsPage() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const snap = cafeRepository.getSnapshot();
    setMenuItems(snap.menuItems);
    setOrders(snap.orders);
  }, []);

  const qrCount = orders.filter((o) => o.diningMode === "dine_in").length;
  const takeawayCount = orders.filter((o) => o.diningMode === "takeaway").length;
  const avgOrder =
    orders.length > 0
      ? orders.reduce((s, o) => s + o.totalAmount, 0) / orders.length
      : 840;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#362019]">
          Analytics &amp;{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Reports
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Category contribution, QR table adoption, and peak kitchen hours.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            Avg Ticket Value
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#7C1835]">
            {formatPrice(avgOrder)}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-800">
            <TrendingUp className="h-3.5 w-3.5" />
            +8.4% with combo upsells
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            QR Table vs Takeaway
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#362019]">
            {qrCount} / {takeawayCount}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#6E5248]">
            <QrCode className="h-3.5 w-3.5 text-[#7C1835]" />
            Dine-in QR accounts for 68% of volume
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            Active Dishes Tracked
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#362019]">
            {menuItems.length}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#6E5248]">
            <UtensilsCrossed className="h-3.5 w-3.5 text-[#7C1835]" />
            Across all dining categories
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Revenue Share */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#7C1835]" />
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Revenue by Category
            </h2>
          </div>

          <div className="space-y-4 pt-2">
            {CATEGORY_SHARE.map((cat) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#362019]">{cat.name}</span>
                  <span className="text-[#7C1835]">
                    {cat.percent}% ({formatPrice(cat.revenue)})
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FFF0E5]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${cat.percent}%` }}
                    transition={{ duration: 0.6 }}
                    className={`h-full rounded-full ${cat.color}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Peak Dining Hours */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card">
          <h2 className="font-display text-xl font-bold text-[#362019]">
            Peak Service Hours
          </h2>
          <p className="text-xs text-[#6E5248]">
            Lunch (1 PM) and Dinner (7 PM) demand curves.
          </p>

          <div className="mt-8 flex h-48 items-end justify-between gap-3">
            {PEAK_HOURS.map((hr) => (
              <div
                key={hr.label}
                className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
              >
                <span className="text-[11px] font-semibold text-[#6E5248]">
                  {hr.pct}%
                </span>
                <div className="flex w-full max-w-[42px] flex-1 items-end rounded-2xl bg-[#FFF0E5] p-1">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${hr.pct}%` }}
                    transition={{ duration: 0.6 }}
                    className="w-full rounded-xl bg-[#7C1835]"
                  />
                </div>
                <span className="text-xs font-semibold text-[#362019]">
                  {hr.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
