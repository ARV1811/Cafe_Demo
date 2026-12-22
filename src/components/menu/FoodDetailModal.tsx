"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, Flame, Minus, Plus, Star, X } from "lucide-react";
import { MenuItemAddon, MenuItemSize } from "@/types";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useMediaQuery } from "@/hooks";
import { useCartStore, useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { Badge, Button, VegIndicator } from "@/components/ui";
import { DesktopEditorialProductModal } from "./product-modal/DesktopEditorialProductModal";
import { cn } from "@/lib/utils";

export function FoodDetailModal() {
  const item = useUIStore((s) => s.selectedFoodItem);
  const closeDetail = useUIStore((s) => s.closeFoodDetail);
  const pushToast = useUIStore((s) => s.pushToast);
  const addItem = useCartStore((s) => s.addItem);
  const isDesktopEditorialModal = useMediaQuery(
    "(min-width: 1024px) and (min-height: 620px)"
  );

  const [selectedSize, setSelectedSize] = useState<MenuItemSize | undefined>();
  const [selectedAddons, setSelectedAddons] = useState<MenuItemAddon[]>([]);
  const [spiceChoice, setSpiceChoice] = useState<
    "Mild" | "Medium" | "Spicy" | "Extra Hot"
  >("Medium");
  const [quantity, setQuantity] = useState(1);
  const [specialNote, setSpecialNote] = useState("");

  useEffect(() => {
    if (!item) return;
    setSelectedSize(item.sizes?.[0]);
    setSelectedAddons([]);
    setSpiceChoice(
      item.spiceLevel === "spicy"
        ? "Spicy"
        : item.spiceLevel === "mild"
          ? "Mild"
          : "Medium"
    );
    setQuantity(1);
    setSpecialNote("");
  }, [item]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && item) closeDetail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, closeDetail]);

  if (!item) return null;

  if (isDesktopEditorialModal) {
    return (
      <DesktopEditorialProductModal initialItem={item} onClose={closeDetail} />
    );
  }

  const isAvailable = item.availabilityStatus === "available";
  const sizeDelta = selectedSize?.priceDelta ?? 0;
  const addonsTotal = selectedAddons.reduce((acc, a) => acc + a.price, 0);
  const unitTotal = item.price + sizeDelta + addonsTotal;
  const finalPrice = unitTotal * quantity;

  const toggleAddon = (addon: MenuItemAddon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const snap = cafeRepository.getSnapshot();
  const matchingReview = snap.reviews.find(
    (r) => r.dishName.toLowerCase() === item.name.toLowerCase()
  );
  const pairedSuggestion = snap.menuItems.find(
    (m) =>
      m.id !== item.id &&
      m.availabilityStatus === "available" &&
      m.publishStatus === "published" &&
      m.category !== item.category
  );

  const handleAdd = () => {
    const noteParts = [
      `Spice: ${spiceChoice}`,
      specialNote.trim(),
    ].filter(Boolean);
    addItem(item, quantity, {
      selectedSize,
      selectedAddons,
      specialNote: noteParts.join(" • "),
    });
    pushToast({
      title: `Added ${quantity}x ${item.name}`,
      description: `${selectedSize?.label || "Standard"} • ${spiceChoice}`,
      tone: "success",
    });
    closeDetail();
  };

  return (
    <AnimatePresence>
      {item && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDetail}
            className="fixed inset-0 z-[80] bg-[#362019]/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="food-detail-title"
            className="fixed inset-x-0 bottom-0 top-auto z-[85] mx-auto flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-editorial md:inset-x-auto md:left-1/2 md:top-1/2 md:bottom-auto md:max-h-[88vh] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl"
          >
            {/* Mobile Sheet Handle */}
            <div className="flex justify-center pt-2.5 pb-1 md:hidden">
              <span className="h-1.5 w-12 rounded-full bg-[#362019]/20" />
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={closeDetail}
              aria-label="Close dish details"
              className="absolute right-4 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFBF7]/92 text-[#362019] shadow-card backdrop-blur-sm hover:bg-[#FFF0E5] md:top-4 md:h-10 md:w-10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-12">
              {/* Image Side */}
              <div className="relative h-52 sm:h-60 md:col-span-5 md:h-auto md:min-h-[360px]">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  unoptimized={item.image.startsWith("data:")}
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover"
                />
                <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
                  {item.isBestseller && <Badge variant="burgundy">Bestseller</Badge>}
                  {item.isPopular && !item.isBestseller && (
                    <Badge variant="golden">Popular</Badge>
                  )}
                  {item.isNew && <Badge variant="peach">Chef New</Badge>}
                </div>
              </div>

              {/* Content Side */}
              <div className="flex flex-col justify-between p-4 sm:p-6 md:col-span-7 md:p-7">
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <VegIndicator isVeg={item.isVeg} showLabel />
                      <span className="text-xs text-[#6E5248]">•</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#362019]">
                        <Star className="h-3.5 w-3.5 fill-[#F6D398] text-[#D99B38]" />
                        {item.rating} ({item.reviewCount})
                      </span>
                      <span className="text-xs text-[#6E5248]">•</span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#6E5248]">
                        <Clock className="h-3.5 w-3.5 text-[#7C1835]" />
                        {item.prepTimeMinutes} min
                      </span>
                    </div>

                    <h2
                      id="food-detail-title"
                      className="mt-2 font-display text-2xl font-bold text-[#362019] sm:text-3xl"
                    >
                      {item.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#6E5248]">
                      {item.longDescription || item.description}
                    </p>
                  </div>

                  {/* Ingredients */}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                      Crafted With
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.ingredients.map((ing) => (
                        <span
                          key={ing}
                          className="rounded-full border border-[#362019]/10 bg-[#FFF0E5]/70 px-3 py-1 text-xs text-[#362019]"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Sizes */}
                  {item.sizes && item.sizes.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                        Select Size / Portion
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {item.sizes.map((size) => {
                          const active = selectedSize?.id === size.id;
                          return (
                            <button
                              key={size.id}
                              type="button"
                              onClick={() => setSelectedSize(size)}
                              className={cn(
                                "flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition-all cursor-pointer",
                                active
                                  ? "border-[#7C1835] bg-[#FFF0E5] text-[#7C1835] font-semibold"
                                  : "border-[#362019]/12 bg-white text-[#362019] hover:border-[#7C1835]/40"
                              )}
                            >
                              <span>{size.label}</span>
                              <span>
                                {size.priceDelta === 0
                                  ? "Base"
                                  : size.priceDelta > 0
                                    ? `+${formatPrice(size.priceDelta)}`
                                    : formatPrice(size.priceDelta)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Add-ons */}
                  {item.addons && item.addons.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                        Optional Customizations
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {item.addons.map((addon) => {
                          const checked = selectedAddons.some(
                            (a) => a.id === addon.id
                          );
                          return (
                            <button
                              key={addon.id}
                              type="button"
                              onClick={() => toggleAddon(addon)}
                              className={cn(
                                "flex w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-xs transition-all cursor-pointer",
                                checked
                                  ? "border-[#7C1835] bg-[#FFF0E5] text-[#362019]"
                                  : "border-[#362019]/10 bg-white text-[#362019] hover:border-[#7C1835]/30"
                              )}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "flex h-4 w-4 items-center justify-center rounded border",
                                    checked
                                      ? "border-[#7C1835] bg-[#7C1835] text-white"
                                      : "border-[#362019]/30"
                                  )}
                                >
                                  {checked && <Check className="h-3 w-3" />}
                                </span>
                                {addon.label}
                              </span>
                              <span className="font-semibold text-[#7C1835]">
                                +{formatPrice(addon.price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Spice Level Selection */}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                      Spice Preference
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(["Mild", "Medium", "Spicy", "Extra Hot"] as const).map(
                        (lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setSpiceChoice(lvl)}
                            className={cn(
                              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                              spiceChoice === lvl
                                ? "border-[#7C1835] bg-[#7C1835] text-white"
                                : "border-[#362019]/12 bg-white text-[#362019] hover:border-[#7C1835]/40"
                            )}
                          >
                            {lvl}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Kitchen Note */}
                  <div>
                    <label
                      htmlFor="kitchen-note"
                      className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]"
                    >
                      Kitchen Note (Optional)
                    </label>
                    <input
                      id="kitchen-note"
                      type="text"
                      value={specialNote}
                      onChange={(e) => setSpecialNote(e.target.value)}
                      placeholder="e.g., extra crispy crust, light ice, no onions..."
                      className="mt-1.5 w-full rounded-2xl border border-[#362019]/12 bg-white px-3.5 py-2 text-xs text-[#362019] placeholder:text-[#6E5248]/60 focus:border-[#7C1835] focus:outline-none"
                    />
                  </div>

                  {/* Guest Review + Recommended Pairing */}
                  {(matchingReview || pairedSuggestion) && (
                    <div className="space-y-3 border-t border-[#362019]/10 pt-4">
                      {matchingReview && (
                        <div className="rounded-2xl bg-[#FFF0E5]/70 p-3 text-xs">
                          <p className="font-bold text-[#7C1835]">
                            Guest Review ({matchingReview.rating}/5 ★) —{" "}
                            {matchingReview.customerName}
                          </p>
                          <p className="mt-0.5 text-[#362019]">
                            &ldquo;{matchingReview.comment}&rdquo;
                          </p>
                        </div>
                      )}
                      {pairedSuggestion && (
                        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#362019]/10 bg-white p-3 text-xs">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7C1835]">
                              Frequently Ordered Together
                            </p>
                            <p className="font-bold text-[#362019]">
                              {pairedSuggestion.name} (
                              {formatPrice(pairedSuggestion.price)})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addItem(pairedSuggestion, 1, {
                                selectedSize: pairedSuggestion.sizes?.[0],
                                selectedAddons: [],
                              });
                              pushToast({
                                title: `Added ${pairedSuggestion.name}`,
                                tone: "success",
                              });
                            }}
                            className="shrink-0 rounded-full bg-[#FFF0E5] px-3 py-1.5 font-bold text-[#7C1835] hover:bg-[#7C1835] hover:text-white cursor-pointer"
                          >
                            + Add Pairing
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Nutrition Placeholder */}
                  {item.nutrition && (
                    <div className="grid grid-cols-4 gap-2 rounded-2xl border border-[#362019]/8 bg-[#FFF0E5]/55 p-3 text-center">
                      <div>
                        <p className="inline-flex items-center gap-0.5 text-xs font-bold text-[#362019]">
                          <Flame className="h-3 w-3 text-[#7C1835]" />
                          {item.nutrition.calories}
                        </p>
                        <p className="text-[10px] text-[#6E5248]">kcal</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#362019]">
                          {item.nutrition.protein}
                        </p>
                        <p className="text-[10px] text-[#6E5248]">Protein</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#362019]">
                          {item.nutrition.carbs}
                        </p>
                        <p className="text-[10px] text-[#6E5248]">Carbs</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#362019]">
                          {item.nutrition.fat}
                        </p>
                        <p className="text-[10px] text-[#6E5248]">Fat</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Pinned Sticky Bottom Action Bar */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#362019]/10 bg-[#FFFBF7] px-4 py-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 md:py-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#362019]/15 bg-[#FFF0E5] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#362019] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-6 text-center text-sm font-bold text-[#362019]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#362019] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={!isAvailable}
                onClick={handleAdd}
                className="flex-1"
              >
                {isAvailable ? (
                  <span>
                    Add to Order •{" "}
                    <motion.span
                      key={finalPrice}
                      initial={{ opacity: 0.5, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="inline-block"
                    >
                      {formatPrice(finalPrice)}
                    </motion.span>
                  </span>
                ) : (
                  "Currently Unavailable"
                )}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
