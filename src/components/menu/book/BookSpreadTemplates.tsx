"use client";

import React from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChefHat,
  Clock,
  Minus,
  Plus,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { Coupon, MenuItem } from "@/types";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useCartStore, useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { EmptyState, VegIndicator } from "@/components/ui";
import { cn } from "@/lib/utils";
import { EditorialChapterLink, EditorialSpread } from "./bookTypes";
import { ChapterDividerArtwork } from "./EditorialIllustrations";

interface BookSpreadRendererProps {
  spread: EditorialSpread;
  chapters: EditorialChapterLink[];
  onJumpToSpread: (index: number) => void;
  onResetFilters: () => void;
  isFiltered: boolean;
}

function getRealFlavorTag(item: MenuItem): string | null {
  if (item.spiceLevel === "spicy") return "Bold Spice";
  if (item.spiceLevel === "medium") return "Balanced Heat";
  if (item.spiceLevel === "mild") return "Delicate";
  if (item.isChefSpecial) return "House Craft";
  return null;
}

function EditorialDishActions({ dish }: { dish: MenuItem }) {
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const pushToast = useUIStore((s) => s.pushToast);

  const matching = cartItems.filter((entry) => entry.menuItem.id === dish.id);
  const qty = matching.reduce((sum, entry) => sum + entry.quantity, 0);
  const isAvailable = dish.availabilityStatus === "available";

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAvailable) {
      pushToast({
        title: `${dish.name} is currently unavailable`,
        tone: "warning",
      });
      return;
    }
    addItem(dish, 1);
    pushToast({
      title: `Added ${dish.name}`,
      description: `${formatPrice(dish.price)} • Added to your table plate`,
      tone: "success",
    });
  };

  const handleStep = (e: React.MouseEvent, delta: number) => {
    e.stopPropagation();
    const lastEntry = matching[matching.length - 1];
    if (lastEntry) {
      updateQuantity(lastEntry.cartItemKey, lastEntry.quantity + delta);
    } else if (delta > 0) {
      addItem(dish, 1);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex shrink-0 flex-col items-end gap-1.5"
    >
      <div className="text-right leading-none">
        <span className="font-display text-base font-bold text-[#39231C]">
          {formatPrice(dish.price)}
        </span>
        {dish.originalPrice && dish.originalPrice > dish.price && (
          <span className="ml-1.5 text-[11px] text-[#302B29]/55 line-through">
            {formatPrice(dish.originalPrice)}
          </span>
        )}
      </div>

      {!isAvailable ? (
        <span className="border border-[#39231C]/15 bg-[#EAE0CE]/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#302B29]/70">
          Unavailable
        </span>
      ) : qty > 0 ? (
        <div className="inline-flex items-center gap-1 rounded-full bg-[#76233D] p-0.5 text-[#F8F3EA] shadow-xs">
          <button
            type="button"
            onClick={(e) => handleStep(e, -1)}
            aria-label={`Remove one ${dish.name}`}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="min-w-4 text-center text-xs font-bold">{qty}</span>
          <button
            type="button"
            onClick={(e) => handleStep(e, 1)}
            aria-label={`Add one ${dish.name}`}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-full border border-[#76233D] bg-[#76233D] px-3 py-1 text-[11px] font-semibold text-[#F8F3EA] transition-colors hover:bg-[#5E1A30] cursor-pointer"
        >
          <Plus className="h-3 w-3 text-[#C6A46A]" />
          Add
        </button>
      )}
    </div>
  );
}

function EditorialProductRow({
  dish,
  indexLabel,
}: {
  dish: MenuItem;
  indexLabel?: string;
}) {
  const openFoodDetail = useUIStore((s) => s.openFoodDetail);
  const flavorTag = getRealFlavorTag(dish);
  const isAvailable = dish.availabilityStatus === "available";

  return (
    <div
      onClick={() => openFoodDetail(dish)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFoodDetail(dish);
        }
      }}
      className={cn(
        "group flex items-start justify-between gap-3.5 border-b border-[#C6A46A]/30 pb-3 last:border-b-0 last:pb-0 transition-colors hover:bg-[#EAE0CE]/35 -mx-2 px-2 py-1.5 rounded-lg cursor-pointer",
        !isAvailable && "opacity-65"
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-lg border border-[#C6A46A]/45 bg-[#EAE0CE]">
          <Image
            src={dish.image}
            alt={dish.name}
            fill
            loading="lazy"
            unoptimized={dish.image.startsWith("data:")}
            sizes="68px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {indexLabel && (
            <span className="absolute left-1 top-1 bg-[#39231C]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C6A46A]">
              {indexLabel}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <VegIndicator isVeg={dish.isVeg} />
            <h3 className="truncate font-display text-[15px] font-bold text-[#39231C] group-hover:text-[#76233D]">
              {dish.name}
            </h3>
            {dish.foodType === "vegan" && (
              <span className="border border-emerald-700/30 bg-emerald-50 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider text-emerald-800">
                Vegan
              </span>
            )}
            {dish.isBestseller && (
              <span className="bg-[#76233D]/10 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider text-[#76233D]">
                Signature
              </span>
            )}
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-[#302B29]/80">
            {dish.description}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-[#302B29]/75">
            <span className="inline-flex items-center gap-0.5 font-semibold text-[#39231C]">
              <Star className="h-3 w-3 fill-[#C6A46A] text-[#C6A46A]" />
              {dish.rating}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Clock className="h-3 w-3 text-[#76233D]" />
              {dish.prepTimeMinutes} min
            </span>
            {flavorTag && (
              <span className="border border-[#C6A46A]/45 px-1.5 py-0.2 text-[9px] font-semibold uppercase tracking-wider text-[#39231C]">
                {flavorTag}
              </span>
            )}
            {dish.allergens && dish.allergens.length > 0 && (
              <span className="inline-flex items-center gap-0.5 text-rose-800 font-medium">
                <AlertTriangle className="h-2.5 w-2.5" />
                {dish.allergens.join(", ")}
              </span>
            )}
            <span className="text-[10px] font-semibold text-[#76233D] opacity-0 transition-opacity group-hover:opacity-100">
              Customize →
            </span>
          </div>
        </div>
      </div>

      <EditorialDishActions dish={dish} />
    </div>
  );
}

function ChapterFooterNote({
  spread,
  onJumpToSpread,
}: {
  spread: EditorialSpread;
  onJumpToSpread: (index: number) => void;
}) {
  if (!spread.nextChapterLabel || spread.nextChapterSpreadIndex === undefined) {
    return null;
  }

  return (
    <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#C6A46A]/40 pt-2.5">
      <div className="min-w-0">
        {spread.chefNote && (
          <p className="truncate font-script text-lg text-[#76233D]">
            {spread.chefNote}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onJumpToSpread(spread.nextChapterSpreadIndex!)}
        className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#76233D] hover:underline cursor-pointer"
      >
        <span>Next: {spread.nextChapterLabel}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function BookSpreadContent({
  spread,
  chapters,
  onJumpToSpread,
  onResetFilters,
  isFiltered,
}: BookSpreadRendererProps) {
  const openFoodDetail = useUIStore((s) => s.openFoodDetail);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const pushToast = useUIStore((s) => s.pushToast);

  const about = cafeRepository.getSnapshot().homepageContent.aboutContent;

  const handleApplyCoupon = (coupon: Coupon) => {
    applyCoupon(coupon);
    pushToast({
      title: `Offer ${coupon.code} Applied`,
      description: coupon.description,
      tone: "success",
    });
  };

  // TEMPLATE A: 01 – Welcome to Brew & Bite
  if (spread.template === "welcome") {
    return (
      <>
        {/* LEFT FOLIO: Culinary Journal Manifesto & Table of Contents */}
        <div className="col-span-6 flex flex-col justify-between border-r border-[#C6A46A]/35 p-6 xl:p-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.26em] text-[#76233D]">
              <span>Chapter {spread.chapterCode}</span>
              <span>Culinary Journal</span>
            </div>

            <div>
              <h2 className="font-display text-3xl font-bold leading-tight text-[#39231C] xl:text-4xl">
                Welcome to{" "}
                <span className="italic text-[#76233D]">Brew &amp; Bite</span>
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#302B29]/85 xl:text-sm">
                {about.storyParagraph}
              </p>
            </div>

            <div className="grid grid-cols-12 items-center gap-4 border-y border-[#C6A46A]/35 py-3.5">
              <div className="relative col-span-5 aspect-[4/3] overflow-hidden rounded-lg border border-[#C6A46A]/50">
                <Image
                  src={about.cafeImage}
                  alt="Brew & Bite sunlit interior"
                  fill
                  loading="lazy"
                  unoptimized={about.cafeImage.startsWith("data:")}
                  sizes="200px"
                  className="object-cover"
                />
              </div>
              <div className="col-span-7 space-y-1.5">
                <p className="font-script text-xl text-[#76233D]">
                  &ldquo;Made for slow afternoons.&rdquo;
                </p>
                <p className="text-[11px] leading-relaxed text-[#302B29]/80">
                  Slow-fermented sourdough, bronze-die pastas, and single-origin espresso—prepared fresh as you dine.
                </p>
              </div>
            </div>

            {/* Clickable Chapter Index */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#39231C]/70">
                Journal Contents
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {chapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onJumpToSpread(ch.spreadIndex)}
                    className="flex items-baseline justify-between border-b border-dotted border-[#C6A46A]/60 pb-1 text-left text-xs transition-colors hover:text-[#76233D] cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#39231C] hover:text-[#76233D]">
                      <span className="mr-1.5 font-mono text-[10px] font-bold text-[#76233D]">
                        {ch.chapterCode}
                      </span>
                      {ch.label}
                    </span>
                    <ArrowRight className="h-3 w-3 shrink-0 text-[#C6A46A]" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
            <span>Volume 01</span>
            <span className="font-serif italic">Page {spread.leftFolioNumber}</span>
          </div>
        </div>

        {/* RIGHT FOLIO: Curated Kitchen Introductions */}
        <div className="col-span-6 flex flex-col justify-between p-6 xl:p-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#302B29]/75">
              <span>First Tasting Notes</span>
              <span className="text-[#76233D]">Chef Highlights</span>
            </div>

            {spread.items.length === 0 ? (
              <EmptyState
                title="Menu currently updating"
                description="Explore individual chapters or clear filters to browse available selections."
                actionLabel="Reset Filters"
                onAction={onResetFilters}
              />
            ) : (
              <div className="space-y-2.5">
                {spread.items.map((dish, idx) => (
                  <EditorialProductRow
                    key={dish.id}
                    dish={dish}
                    indexLabel={`0${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <ChapterFooterNote
              spread={spread}
              onJumpToSpread={onJumpToSpread}
            />
            <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
              <span>Tap any dish to customize</span>
              <span className="font-serif italic">Page {spread.rightFolioNumber}</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  // TEMPLATE C + E: Signature Collection OR Full-Page Featured Dish Spotlight
  if (spread.template === "signature" || spread.template === "full_feature") {
    const heroDish = spread.featuredItem ?? spread.items[0];
    const sideList = heroDish
      ? spread.items.filter((i) => i.id !== heroDish.id)
      : spread.items;

    return (
      <>
        {/* LEFT FOLIO: Full-Page Dish Portrait & Ingredient Story */}
        <div className="col-span-6 flex flex-col justify-between border-r border-[#C6A46A]/35 p-6 xl:p-8">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.26em] text-[#76233D]">
              <span>
                Chapter {spread.chapterCode} •{" "}
                {spread.template === "signature"
                  ? "Signature Spotlight"
                  : "Chef Feature"}
              </span>
              {spread.chefNote && (
                <span className="font-script text-base normal-case tracking-normal text-[#76233D]">
                  {spread.chefNote}
                </span>
              )}
            </div>

            {heroDish ? (
              <div className="space-y-3">
                <div
                  onClick={() => openFoodDetail(heroDish)}
                  className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#C6A46A]/50 bg-[#EAE0CE] shadow-card cursor-pointer"
                >
                  <Image
                    src={heroDish.image}
                    alt={heroDish.name}
                    fill
                    loading="lazy"
                    unoptimized={heroDish.image.startsWith("data:")}
                    sizes="460px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#39231C]/70 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-[#F8F3EA]">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Star className="h-3.5 w-3.5 fill-[#C6A46A] text-[#C6A46A]" />
                      {heroDish.rating} ({heroDish.reviewCount} notes)
                    </span>
                    <span className="border border-[#C6A46A]/60 bg-[#39231C]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C6A46A]">
                      {heroDish.prepTimeMinutes} min prep
                    </span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <VegIndicator isVeg={heroDish.isVeg} showLabel />
                      {getRealFlavorTag(heroDish) && (
                        <span className="border border-[#C6A46A]/45 px-2 py-0.2 text-[10px] font-semibold uppercase tracking-wider text-[#39231C]">
                          {getRealFlavorTag(heroDish)}
                        </span>
                      )}
                    </div>
                    <h2
                      onClick={() => openFoodDetail(heroDish)}
                      className="font-display text-2xl font-bold text-[#39231C] hover:text-[#76233D] cursor-pointer"
                    >
                      {heroDish.name}
                    </h2>
                  </div>
                  <EditorialDishActions dish={heroDish} />
                </div>

                <p className="text-xs leading-relaxed text-[#302B29]/85">
                  {heroDish.longDescription || heroDish.description}
                </p>

                {heroDish.ingredients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {heroDish.ingredients.slice(0, 5).map((ing) => (
                      <span
                        key={ing}
                        className="border border-[#C6A46A]/40 bg-[#EAE0CE]/55 px-2.5 py-0.5 text-[10px] font-medium text-[#39231C]"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#302B29]/70">{spread.chapterTitle}</p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
            <span>{spread.chapterTitle}</span>
            <span className="font-serif italic">Page {spread.leftFolioNumber}</span>
          </div>
        </div>

        {/* RIGHT FOLIO: Companion Dishes + Chapter Colophon */}
        <div className="col-span-6 flex flex-col justify-between p-6 xl:p-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#302B29]/75">
              <span>{spread.chapterTitle} • Pairings</span>
              <span className="text-[#76233D]">
                {sideList.length} Companion Dishes
              </span>
            </div>

            {sideList.length === 0 ? (
              <div className="rounded-xl border border-[#C6A46A]/40 bg-[#EAE0CE]/40 p-6 text-center space-y-2">
                <ChapterDividerArtwork
                  kind={spread.artworkKind}
                  className="mx-auto h-9 w-40"
                />
                <p className="font-script text-2xl text-[#76233D]">
                  &ldquo;Crafted one table at a time.&rdquo;
                </p>
                <p className="text-xs text-[#302B29]/80">
                  Customize {heroDish?.name} with fresh toppings &amp; kitchen notes on the facing page.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {sideList.map((dish, idx) => (
                  <EditorialProductRow
                    key={dish.id}
                    dish={dish}
                    indexLabel={`0${idx + 2}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <ChapterFooterNote
              spread={spread}
              onJumpToSpread={onJumpToSpread}
            />
            <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
              <span>Tap dish for sizes &amp; add-ons</span>
              <span className="font-serif italic">Page {spread.rightFolioNumber}</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  // TEMPLATE F: Beverage Journal
  if (spread.template === "beverage_journal") {
    const heroDrink = spread.featuredItem ?? spread.items[0];
    return (
      <>
        {/* LEFT FOLIO: Roastery & Spritz Journal */}
        <div className="col-span-5 flex flex-col justify-between border-r border-[#C6A46A]/35 p-6 xl:p-8">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#76233D]">
              <span>Chapter {spread.chapterCode}</span>
              <span>Beverage Journal</span>
            </div>

            <div>
              <h2 className="font-display text-3xl font-bold text-[#39231C]">
                {spread.chapterTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#302B29]/80">
                {spread.category?.description ||
                  "Single-origin espresso extractions, ceremonial Kyoto matcha, and cold-pressed botanical pours."}
              </p>
            </div>

            <ChapterDividerArtwork kind="coffee" className="h-8 w-40" />

            {heroDrink && (
              <div
                onClick={() => openFoodDetail(heroDrink)}
                className="group space-y-2.5 border border-[#C6A46A]/45 bg-[#EAE0CE]/45 p-3 rounded-xl cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg">
                  <Image
                    src={heroDrink.image}
                    alt={heroDrink.name}
                    fill
                    loading="lazy"
                    unoptimized={heroDrink.image.startsWith("data:")}
                    sizes="340px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-script text-base text-[#76233D]">
                      Barista Feature
                    </p>
                    <p className="font-display text-base font-bold text-[#39231C]">
                      {heroDrink.name}
                    </p>
                  </div>
                  <EditorialDishActions dish={heroDrink} />
                </div>
                <p className="text-[11px] leading-relaxed text-[#302B29]/80">
                  {heroDrink.longDescription || heroDrink.description}
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
            <span>Roastery &amp; Bar</span>
            <span className="font-serif italic">Page {spread.leftFolioNumber}</span>
          </div>
        </div>

        {/* RIGHT FOLIO: Tasting Flight Index */}
        <div className="col-span-7 flex flex-col justify-between p-6 xl:p-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#302B29]/75">
              <span>Tasting Pour Selection</span>
              <span className="text-[#76233D]">
                {spread.items.length} Beverages
              </span>
            </div>

            <div className="space-y-2.5">
              {spread.items.map((drink, idx) => (
                <EditorialProductRow
                  key={drink.id}
                  dish={drink}
                  indexLabel={`B${idx + 1}`}
                />
              ))}
            </div>
          </div>

          <div>
            <ChapterFooterNote
              spread={spread}
              onJumpToSpread={onJumpToSpread}
            />
            <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
              <span>Choose regular, oat milk or iced pours</span>
              <span className="font-serif italic">Page {spread.rightFolioNumber}</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  // TEMPLATE G: Seasonal Special Insert
  if (spread.template === "seasonal_special") {
    const activeOffers = spread.offers ?? [];
    const activeCoupons = spread.coupons ?? [];
    const mainOffer = activeOffers[0];

    return (
      <>
        {/* LEFT FOLIO: Curated Seasonal Privilege */}
        <div className="col-span-6 flex flex-col justify-between border-r border-[#C6A46A]/35 p-6 xl:p-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#76233D]">
              <span>Chapter {spread.chapterCode} • Insert</span>
              <span>Limited Edition</span>
            </div>

            <div>
              <h2 className="font-display text-3xl font-bold text-[#39231C]">
                Seasonal{" "}
                <span className="italic text-[#76233D]">Specials</span>
              </h2>
              <p className="mt-1 text-xs text-[#302B29]/80">
                Curated table privileges and small-batch seasonal plates currently open for your dining session.
              </p>
            </div>

            {mainOffer && (
              <div className="overflow-hidden rounded-xl border border-[#C6A46A]/60 bg-[#39231C] text-[#F8F3EA]">
                <div className="relative h-36 w-full">
                  <Image
                    src={mainOffer.image}
                    alt={mainOffer.title}
                    fill
                    loading="lazy"
                    unoptimized={mainOffer.image.startsWith("data:")}
                    sizes="420px"
                    className="object-cover opacity-85"
                  />
                  <span className="absolute left-3 top-3 bg-[#76233D] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C6A46A]">
                    {mainOffer.badge}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-display text-xl font-bold">
                    {mainOffer.title}
                  </h3>
                  <p className="text-xs text-[#EAE0CE]">
                    {mainOffer.description}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#C6A46A]">
                      {mainOffer.validUntil}
                    </span>
                    {(() => {
                      const coupon = activeCoupons.find(
                        (c) => c.code === mainOffer.couponCode
                      );
                      if (!coupon) return null;
                      const isApplied = appliedCoupon?.code === coupon.code;
                      return (
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon(coupon)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#C6A46A] px-3 py-1 text-[11px] font-bold text-[#39231C] hover:bg-[#EAE0CE] cursor-pointer"
                        >
                          {isApplied ? (
                            <>
                              <Check className="h-3 w-3" />
                              Applied ({coupon.code})
                            </>
                          ) : (
                            <>
                              <Tag className="h-3 w-3" />
                              Apply {coupon.code}
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* Additional Seasonal Codes */}
            {activeCoupons.length > 1 && (
              <div className="grid grid-cols-2 gap-2">
                {activeCoupons.slice(1, 3).map((cp) => {
                  const applied = appliedCoupon?.code === cp.code;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => handleApplyCoupon(cp)}
                      className={cn(
                        "rounded-lg border p-2.5 text-left text-xs transition-colors cursor-pointer",
                        applied
                          ? "border-[#76233D] bg-[#76233D]/10"
                          : "border-[#C6A46A]/45 bg-white hover:bg-[#EAE0CE]/40"
                      )}
                    >
                      <p className="font-mono text-[11px] font-bold text-[#76233D]">
                        {cp.code}
                      </p>
                      <p className="mt-0.5 line-clamp-1 font-semibold text-[#39231C]">
                        {cp.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
            <span>Applied automatically at cart</span>
            <span className="font-serif italic">Page {spread.leftFolioNumber}</span>
          </div>
        </div>

        {/* RIGHT FOLIO: Seasonal Featured Dishes */}
        <div className="col-span-6 flex flex-col justify-between p-6 xl:p-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#302B29]/75">
              <span>Seasonal Kitchen Plates</span>
              <span className="inline-flex items-center gap-1 text-[#76233D]">
                <Sparkles className="h-3 w-3" />
                Live Availability
              </span>
            </div>

            {spread.items.length === 0 ? (
              <EmptyState
                title="No seasonal specials active"
                description="Browse our signature kitchen chapters for freshly prepared plates."
                actionLabel="View Kitchen Menu"
                onAction={() => onJumpToSpread(0)}
              />
            ) : (
              <div className="space-y-2.5">
                {spread.items.map((dish, idx) => (
                  <EditorialProductRow
                    key={dish.id}
                    dish={dish}
                    indexLabel={`S${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <ChapterFooterNote
              spread={spread}
              onJumpToSpread={onJumpToSpread}
            />
            <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
              <span>Valid with active dining session</span>
              <span className="font-serif italic">Page {spread.rightFolioNumber}</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  // DEFAULT: TEMPLATE B & D (Chapter Introduction + Editorial Catalogue Spread OR Filtered Results)
  const introImage =
    spread.featuredItem?.image ||
    spread.category?.image ||
    spread.items[0]?.image ||
    "/images/hero-pizza.jpg";
  const chefHighlight = spread.featuredItem ?? spread.items[0];

  return (
    <>
      {/* LEFT FOLIO: Chapter Introduction & Photography */}
      <div className="col-span-5 flex flex-col justify-between border-r border-[#C6A46A]/35 p-6 xl:p-8">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#76233D]">
            <span>
              {spread.template === "filtered_results"
                ? "Curated Search"
                : `Chapter ${spread.chapterCode}`}
            </span>
            <span>Brew &amp; Bite Studio</span>
          </div>

          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-[#39231C] xl:text-4xl">
              {spread.chapterTitle}
            </h2>
            {spread.chapterSubtitle && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#302B29]/80">
                {spread.chapterSubtitle}
              </p>
            )}
          </div>

          <ChapterDividerArtwork kind={spread.artworkKind} className="h-7 w-40" />

          <div className="rounded-xl border border-[#C6A46A]/50 bg-white p-1.5 shadow-card">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#EAE0CE]">
              <Image
                src={introImage}
                alt={spread.chapterTitle}
                fill
                loading="lazy"
                unoptimized={introImage.startsWith("data:")}
                sizes="360px"
                className="object-cover"
              />
            </div>
          </div>

          {chefHighlight && (
            <div className="border-l-2 border-[#76233D] bg-[#EAE0CE]/45 px-3.5 py-2.5 space-y-1">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#76233D]">
                <ChefHat className="h-3.5 w-3.5" />
                Kitchen Highlight
              </p>
              <button
                type="button"
                onClick={() => openFoodDetail(chefHighlight)}
                className="block text-left font-display text-sm font-bold text-[#39231C] hover:text-[#76233D] cursor-pointer"
              >
                {chefHighlight.name} • {formatPrice(chefHighlight.price)}
              </button>
              {spread.chefNote && (
                <p className="font-script text-base text-[#76233D]">
                  {spread.chefNote}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
          <span>Prepared to order</span>
          <span className="font-serif italic">Page {spread.leftFolioNumber}</span>
        </div>
      </div>

      {/* RIGHT FOLIO: Balanced Catalogue Listing */}
      <div className="col-span-7 flex flex-col justify-between p-6 xl:p-8">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#C6A46A]/40 pb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#302B29]/75">
            <span>{spread.chapterTitle} • Tasting Index</span>
            <span className="text-[#76233D]">
              {spread.items.length} Selection{spread.items.length === 1 ? "" : "s"}
            </span>
          </div>

          {spread.items.length === 0 ? (
            <EmptyState
              title="No dishes match this selection"
              description="Adjust your dietary filter or search query to explore other chapters."
              actionLabel={isFiltered ? "Reset Filters" : "Welcome Page"}
              onAction={() => {
                if (isFiltered) onResetFilters();
                else onJumpToSpread(0);
              }}
            />
          ) : (
            <div className="space-y-2.5">
              {spread.items.map((dish, idx) => (
                <EditorialProductRow
                  key={dish.id}
                  dish={dish}
                  indexLabel={`0${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <ChapterFooterNote
            spread={spread}
            onJumpToSpread={onJumpToSpread}
          />
          <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#302B29]/65">
            <span>Select any dish to customize size &amp; toppings</span>
            <span className="font-serif italic">Page {spread.rightFolioNumber}</span>
          </div>
        </div>
      </div>
    </>
  );
}
