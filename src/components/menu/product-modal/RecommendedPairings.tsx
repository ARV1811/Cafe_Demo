"use client";

import React from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { MenuItem } from "@/types";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useCartStore, useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";

export function RecommendedPairings({ currentItem }: { currentItem: MenuItem }) {
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useUIStore((s) => s.pushToast);

  const pairing = cafeRepository
    .getSnapshot()
    .menuItems.find(
      (m) =>
        m.id !== currentItem.id &&
        m.availabilityStatus === "available" &&
        m.publishStatus === "published" &&
        m.category !== currentItem.category &&
        (m.isBestseller || m.isChefSpecial || m.isPopular)
    );

  if (!pairing) return null;

  return (
    <div className="space-y-2 border-t border-[#C6A46A]/35 pt-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#76233D]">
        Editorial Pairing
      </p>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6A46A]/45 bg-white p-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#EAE0CE]">
            <Image
              src={pairing.image}
              alt={pairing.name}
              fill
              unoptimized={pairing.image.startsWith("data:")}
              sizes="48px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-[#39231C]">
              {pairing.name}
            </p>
            <p className="text-xs font-semibold text-[#76233D]">
              {formatPrice(pairing.price)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            addItem(pairing, 1, {
              selectedSize: pairing.sizes?.[0],
              selectedAddons: [],
            });
            pushToast({
              title: `Added ${pairing.name}`,
              description: `${formatPrice(pairing.price)} • Added pairing to plate`,
              tone: "success",
            });
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#76233D]/30 bg-[#F8F3EA] px-3 py-1.5 text-xs font-semibold text-[#76233D] transition-colors hover:bg-[#76233D] hover:text-[#F8F3EA] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Pairing
        </button>
      </div>
    </div>
  );
}
