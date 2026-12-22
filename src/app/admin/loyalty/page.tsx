"use client";

import React, { useEffect, useState } from "react";
import { Award, Gift, Plus, Sparkles } from "lucide-react";
import { CustomerRecord } from "@/types";
import { adminService, financeService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";

export default function AdminLoyaltyPage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);

  const load = () => {
    adminService.getCustomers().then((res) => setCustomers(res.data));
  };

  useEffect(() => {
    load();
    return cafeRepository.subscribe(load);
  }, []);

  const handlePoints = async (cust: CustomerRecord, delta: number) => {
    await financeService.awardLoyaltyPoints(cust.id, delta);
    pushToast({
      title:
        delta > 0
          ? `+${delta} pts awarded to ${cust.name}`
          : `Redeemed ${Math.abs(delta)} pts for ${cust.name}`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#362019]">
          Loyalty &amp;{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Rewards
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Reward repeat Brew &amp; Bite guests with tier perks, bonus points, and complimentary treats.
        </p>
      </div>

      {/* Tier Overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            tier: "Bronze",
            range: "0 – 599 pts",
            perk: "1 pt per ₹10 spent • Birthday espresso",
          },
          {
            tier: "Silver",
            range: "600 – 1,199 pts",
            perk: "5% off takeaway & priority seating",
          },
          {
            tier: "Gold",
            range: "1,200+ pts",
            perk: "10% VIP discount & complimentary dessert",
          },
        ].map((t) => (
          <div
            key={t.tier}
            className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-xl font-bold text-[#362019]">
                {t.tier} Tier
              </span>
              <Award className="h-5 w-5 text-[#7C1835]" />
            </div>
            <p className="text-xs font-bold text-[#7C1835]">{t.range}</p>
            <p className="text-xs text-[#6E5248]">{t.perk}</p>
          </div>
        ))}
      </div>

      {/* Guest Points Ledger */}
      <div className="grid gap-4 md:grid-cols-2">
        {customers.map((cust) => (
          <div
            key={cust.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold text-[#362019]">
                  {cust.name}
                </span>
                <Badge variant="burgundy">
                  {cust.rewardsTier ?? "Bronze"}
                </Badge>
              </div>
              <p className="text-xs text-[#6E5248]">
                {cust.totalOrders} orders • Lifetime spend{" "}
                {formatPrice(cust.totalSpend)}
              </p>
              <p className="inline-flex items-center gap-1 text-sm font-bold text-[#7C1835]">
                <Sparkles className="h-3.5 w-3.5" />
                {cust.loyaltyPoints ?? 0} Points
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handlePoints(cust, 100)}
              >
                <Plus className="h-3.5 w-3.5" />
                100 pts
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={(cust.loyaltyPoints ?? 0) < 200}
                onClick={() => handlePoints(cust, -200)}
              >
                <Gift className="h-3.5 w-3.5" />
                Redeem 200
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
