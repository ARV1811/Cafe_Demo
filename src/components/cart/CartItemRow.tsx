"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { CartItem } from "@/types";
import { formatPrice } from "@/lib/formatters";
import { useCartStore } from "@/store";
import { VegIndicator } from "@/components/ui";

export function CartItemRow({ item }: { item: CartItem }) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const addonNames = item.customization.selectedAddons
    .map((a) => a.label)
    .join(", ");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22 }}
      className="flex gap-3.5 rounded-2xl border border-[#362019]/10 bg-[#FFFBF7] p-3"
    >
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FFF0E5]">
        <Image
          src={item.menuItem.image}
          alt={item.menuItem.name}
          fill
          sizes="80px"
          className="object-cover"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <VegIndicator isVeg={item.menuItem.isVeg} />
              <h4 className="truncate font-display text-sm font-semibold text-[#362019]">
                {item.menuItem.name}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => removeItem(item.cartItemKey)}
              aria-label={`Remove ${item.menuItem.name}`}
              className="rounded-full p-1 text-[#6E5248] transition-colors hover:bg-[#FFF0E5] hover:text-[#7C1835] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {(item.customization.selectedSize || addonNames) && (
            <p className="mt-0.5 text-[11px] text-[#6E5248] line-clamp-2">
              {item.customization.selectedSize?.label}
              {item.customization.selectedSize && addonNames ? " • " : ""}
              {addonNames}
            </p>
          )}
          {item.customization.specialNote && (
            <p className="mt-0.5 text-[11px] italic text-[#7C1835]">
              &ldquo;{item.customization.specialNote}&rdquo;
            </p>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 bg-[#FFF0E5]/70 p-0.5">
            <button
              type="button"
              onClick={() =>
                updateQuantity(item.cartItemKey, item.quantity - 1)
              }
              aria-label="Decrease quantity"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#362019] hover:bg-white cursor-pointer"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="min-w-6 text-center text-xs font-semibold text-[#362019]">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                updateQuantity(item.cartItemKey, item.quantity + 1)
              }
              aria-label="Increase quantity"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#362019] hover:bg-white cursor-pointer"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <span className="text-sm font-bold text-[#7C1835]">
            {formatPrice(item.lineTotal)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
