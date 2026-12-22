"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Clock, Minus, Plus, Star } from "lucide-react";
import { MenuItem } from "@/types";
import { formatPrice } from "@/lib/formatters";
import { useReducedMotionSafe } from "@/hooks";
import { useCartStore, useUIStore } from "@/store";
import { Badge, VegIndicator } from "@/components/ui";
import { cn } from "@/lib/utils";

export function MenuCard({ item }: { item: MenuItem }) {
  const { shouldReduceMotion } = useReducedMotionSafe();
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const openFoodDetail = useUIStore((s) => s.openFoodDetail);
  const pushToast = useUIStore((s) => s.pushToast);

  const matchingCartEntries = cartItems.filter(
    (entry) => entry.menuItem.id === item.id
  );
  const cartQuantity = matchingCartEntries.reduce(
    (sum, entry) => sum + entry.quantity,
    0
  );

  const isAvailable = item.availabilityStatus === "available";
  const availabilityLabel =
    item.availabilityStatus === "out_of_stock"
      ? "Out of Stock"
      : item.availabilityStatus === "temporarily_unavailable"
        ? "Unavailable"
        : item.availabilityStatus === "scheduled"
          ? item.scheduledWindow || "Scheduled"
          : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAvailable) {
      pushToast({
        title: `${item.name} is currently unavailable`,
        description: availabilityLabel ?? "Check back shortly.",
        tone: "warning",
      });
      return;
    }
    addItem(item, 1);
    pushToast({
      title: `Added ${item.name}`,
      description: `${formatPrice(item.price)} • Added to your order`,
      tone: "success",
    });
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    const lastEntry = matchingCartEntries[matchingCartEntries.length - 1];
    if (lastEntry) {
      updateQuantity(lastEntry.cartItemKey, lastEntry.quantity + 1);
    } else {
      addItem(item, 1);
    }
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    const lastEntry = matchingCartEntries[matchingCartEntries.length - 1];
    if (lastEntry) {
      updateQuantity(lastEntry.cartItemKey, lastEntry.quantity - 1);
    }
  };

  return (
    <motion.article
      onClick={() => openFoodDetail(item)}
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-card transition-shadow hover:shadow-editorial cursor-pointer",
        !isAvailable && "opacity-85"
      )}
    >
      {/* Food Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF0E5]">
        <Image
          src={item.image}
          alt={item.name}
          fill
          unoptimized={item.image.startsWith("data:")}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className={cn(
            "object-cover transition-transform duration-500 ease-out group-hover:scale-105",
            !isAvailable && "grayscale-[35%]"
          )}
        />

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {!isAvailable && availabilityLabel ? (
            <Badge variant="outline" className="bg-[#362019] text-[#FFFBF7] border-none">
              {availabilityLabel}
            </Badge>
          ) : (
            <>
              {item.isBestseller && <Badge variant="burgundy">Bestseller</Badge>}
              {item.isChefSpecial && <Badge variant="peach">Chef Special</Badge>}
              {item.isPopular && !item.isBestseller && (
                <Badge variant="golden">Popular</Badge>
              )}
              {item.isNew && !item.isChefSpecial && <Badge variant="peach">New</Badge>}
            </>
          )}
        </div>

        {/* Rating Pill */}
        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#FFFBF7]/95 px-2.5 py-1 text-xs font-semibold text-[#362019] shadow-xs backdrop-blur-xs">
          <Star className="h-3 w-3 fill-[#F6D398] text-[#D99B38]" />
          <span>{item.rating}</span>
        </div>

        {/* Desktop Quick-View Hover Cue */}
        <div className="pointer-events-none absolute bottom-3 right-3 hidden rounded-full bg-[#362019]/85 px-3 py-1 text-[11px] font-semibold text-[#FFFBF7] opacity-0 translate-y-1 transition-all duration-200 backdrop-blur-xs md:inline-flex md:group-hover:opacity-100 md:group-hover:translate-y-0">
          Quick View &amp; Customize
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <VegIndicator isVeg={item.isVeg} />
              {item.foodType === "vegan" && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Vegan
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E5248]">
              <Clock className="h-3 w-3 text-[#7C1835]" />
              {item.prepTimeMinutes} min
            </span>
          </div>

          <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#362019] group-hover:text-[#7C1835] transition-colors">
            {item.name}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6E5248] sm:text-sm">
            {item.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#362019]/8 pt-3.5">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-xl font-bold text-[#362019]">
              {formatPrice(item.price)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <span className="text-xs text-[#6E5248] line-through">
                {formatPrice(item.originalPrice)}
              </span>
            )}
          </div>

          {!isAvailable ? (
            <span className="inline-flex items-center rounded-full bg-[#362019]/15 px-4 py-2 text-xs font-semibold text-[#6E5248] cursor-not-allowed">
              {availabilityLabel}
            </span>
          ) : cartQuantity > 0 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7C1835] p-1 text-[#FFFBF7] shadow-burgundy"
            >
              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
                onClick={handleDecrement}
                aria-label={`Decrease quantity of ${item.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-[#FFFBF7] hover:bg-white/25 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </motion.button>
              <motion.span
                key={cartQuantity}
                initial={shouldReduceMotion ? false : { scale: 0.8, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.16 }}
                className="min-w-5 text-center text-xs font-bold text-[#FFFBF7]"
              >
                {cartQuantity}
              </motion.span>
              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
                onClick={handleIncrement}
                aria-label={`Increase quantity of ${item.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-[#FFFBF7] hover:bg-white/25 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          ) : (
            <motion.button
              type="button"
              onClick={handleQuickAdd}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7C1835] px-4 py-2 text-xs font-semibold text-[#FFFBF7] shadow-burgundy transition-colors hover:bg-[#5E1027] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </motion.button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
