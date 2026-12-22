"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Flame,
  IndianRupee,
  LayoutGrid,
  Leaf,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { MenuSortOption, useMenuData } from "@/features/menu/useMenuData";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { useMediaQuery } from "@/hooks";
import { useCartStore, useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { FoodType, MenuCategoryId } from "@/types";
import {
  Button,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from "@/components/ui";
import { ScrollReveal } from "@/components/animations/MotionPrimitives";
import { MenuCategoryTabs } from "./MenuCategoryTabs";
import { MenuCard } from "./MenuCard";
import { DigitalMenuBook } from "./DigitalMenuBook";
import { cn } from "@/lib/utils";

interface MenuSectionProps {
  initialCategory?: MenuCategoryId;
  previewLimit?: number;
  headingTitle?: string;
  headingSubtitle?: string;
  compactHeader?: boolean;
}

const SORT_OPTIONS: Array<{ value: MenuSortOption; label: string }> = [
  { value: "popular", label: "Sort: Popular" },
  { value: "rating", label: "Top Rated ★" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "prep_asc", label: "Fastest Prep First" },
];

export function MenuSection({
  initialCategory = "all",
  previewLimit,
  headingTitle = "Crafted from Scratch, Served Warm",
  headingSubtitle = "Stone-baked sourdough pizzas, handmade pastas, brioche smash burgers, and single-origin espresso pours.",
  compactHeader = false,
}: MenuSectionProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const [desktopViewMode, setDesktopViewMode] = useState<"book" | "grid">("book");
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const isDesktopBookViewport = useMediaQuery(
    "(min-width: 1024px) and (min-height: 660px)"
  );
  const showBookMode =
    !previewLimit && isDesktopBookViewport && desktopViewMode === "book";

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(event.target as Node)
      ) {
        setSortOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const { itemCount, total } = useCartTotals();
  const openCart = useUIStore((s) => s.openCart);
  const openFoodDetail = useUIStore((s) => s.openFoodDetail);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useUIStore((s) => s.pushToast);

  const {
    items,
    categories,
    category,
    setCategory,
    search,
    setSearch,
    foodType,
    setFoodType,
    bestsellerOnly,
    setBestsellerOnly,
    under350Only,
    setUnder350Only,
    quickPrepOnly,
    setQuickPrepOnly,
    sortBy,
    setSortBy,
    loading,
    error,
    refetch,
    resetFilters,
  } = useMenuData({ initialCategory });

  const todaysSpecials = items
    .filter((i) => i.isChefSpecial || i.isBestseller)
    .slice(0, 3);

  const isFiltered =
    category !== "all" ||
    Boolean(search.trim()) ||
    foodType !== "all" ||
    bestsellerOnly ||
    under350Only ||
    quickPrepOnly;

  const displayedItems =
    previewLimit && !isFiltered ? items.slice(0, previewLimit) : items;

  const chipClass = (active: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
      active
        ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7] shadow-xs"
        : "border-[#362019]/12 bg-white text-[#362019] hover:border-[#7C1835]/40"
    );

  return (
    <section
      id="menu"
      className={cn(
        "bg-[#FFFBF7]",
        compactHeader ? "pt-2 pb-16" : "py-10 sm:py-16 lg:py-20"
      )}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {!compactHeader ? (
          <ScrollReveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
                Our Signature Menu
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#362019] sm:text-4xl lg:text-5xl">
                {headingTitle}{" "}
                <span className="font-script font-normal text-[#7C1835]">
                  Daily
                </span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6E5248] sm:text-base">
                {headingSubtitle}
              </p>
            </div>

            {previewLimit && (
              <Link href="/menu" className="shrink-0">
                <Button variant="outline" size="md">
                  Full Menu &amp; QR Order
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </ScrollReveal>
        ) : (
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-[#362019] sm:text-3xl">
              Menu{" "}
              <span className="font-script font-normal text-[#7C1835]">
                Selection
              </span>
            </h1>
            <span className="text-xs text-[#6E5248]">
              Tap any dish to customize
            </span>
          </div>
        )}

        {/* Search, Dietary & Sort Controls */}
        <div className={cn("space-y-3", compactHeader ? "mt-4" : "mt-8")}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pizza, burrata, matcha, tiramisu..."
                className="w-full rounded-full border border-[#362019]/12 bg-[#FFF0E5]/55 py-2.5 pl-11 pr-9 text-sm text-[#362019] placeholder:text-[#6E5248]/70 focus:border-[#7C1835] focus:bg-white focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div ref={sortDropdownRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={sortOpen}
                  aria-label="Sort dishes"
                  onClick={() => setSortOpen((v) => !v)}
                  className={cn(
                    "inline-flex min-w-[178px] items-center justify-between gap-2 rounded-full border bg-white px-4 py-2.5 text-xs font-semibold text-[#362019] transition-colors cursor-pointer",
                    sortOpen
                      ? "border-[#7C1835] ring-2 ring-[#7C1835]/15"
                      : "border-[#362019]/15 hover:border-[#7C1835]/45"
                  )}
                >
                  <span>
                    {SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ??
                      "Sort: Popular"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-[#7C1835] transition-transform duration-200",
                      sortOpen && "rotate-180"
                    )}
                  />
                </button>

                <AnimatePresence>
                  {sortOpen && (
                    <motion.div
                      role="listbox"
                      aria-label="Sort options"
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute left-0 sm:left-auto sm:right-0 z-40 mt-2 w-52 overflow-hidden rounded-2xl border border-[#362019]/12 bg-[#FFFBF7] p-1.5 shadow-editorial"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const selected = sortBy === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              setSortBy(opt.value);
                              setSortOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer",
                              selected
                                ? "bg-[#7C1835] text-[#FFFBF7]"
                                : "text-[#362019] hover:bg-[#FFF0E5] hover:text-[#7C1835]"
                            )}
                          >
                            <span>{opt.label}</span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 text-[#F6D398]" />
                            )}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {isFiltered && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full border border-[#7C1835]/20 bg-[#FFF0E5] px-3.5 py-2 text-xs font-semibold text-[#7C1835] cursor-pointer"
                >
                  Reset
                </button>
              )}

              {!previewLimit && isDesktopBookViewport && (
                <div className="inline-flex items-center rounded-full border border-[#362019]/12 bg-[#FFF0E5]/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDesktopViewMode("book")}
                    aria-label="Digital Book View"
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      desktopViewMode === "book"
                        ? "bg-[#7C1835] text-[#FFFBF7]"
                        : "text-[#362019] hover:text-[#7C1835]"
                    )}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Book</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopViewMode("grid")}
                    aria-label="Classic Grid View"
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      desktopViewMode === "grid"
                        ? "bg-[#7C1835] text-[#FFFBF7]"
                        : "text-[#362019] hover:text-[#7C1835]"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Extra Quick Filter Options & Sticky Category Tabs */}
          <div
            className={cn(
              "space-y-2.5",
              !previewLimit &&
                !showBookMode &&
                "sticky top-[58px] z-30 -mx-4 border-y border-[#362019]/8 bg-[#FFFBF7]/95 px-4 py-2.5 backdrop-blur-md sm:top-[64px] sm:mx-0 sm:rounded-2xl sm:border sm:px-3.5"
            )}
          >
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() =>
                  setFoodType(foodType === "veg" ? "all" : ("veg" as FoodType))
                }
                className={cn(
                  chipClass(foodType === "veg"),
                  foodType === "veg" && "border-emerald-700 bg-emerald-700"
                )}
              >
                <Leaf className="h-3.5 w-3.5" />
                <span>Veg Only</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFoodType(
                    foodType === "non_veg" ? "all" : ("non_veg" as FoodType)
                  )
                }
                className={chipClass(foodType === "non_veg")}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Non-Veg</span>
              </button>

              <button
                type="button"
                onClick={() => setBestsellerOnly(!bestsellerOnly)}
                className={chipClass(bestsellerOnly)}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Bestsellers</span>
              </button>

              <button
                type="button"
                onClick={() => setUnder350Only(!under350Only)}
                className={chipClass(under350Only)}
              >
                <IndianRupee className="h-3.5 w-3.5" />
                <span>Under ₹350</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickPrepOnly(!quickPrepOnly)}
                className={chipClass(quickPrepOnly)}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Quick (&le;10m)</span>
              </button>
            </div>

            {!showBookMode && (
              <MenuCategoryTabs
                categories={categories}
                activeCategory={category}
                onSelect={setCategory}
              />
            )}
          </div>
        </div>

        {/* Today's Special & Recommended Strip */}
        {!previewLimit && !showBookMode && !isFiltered && todaysSpecials.length > 0 && (
          <div className="mt-6 rounded-3xl border border-[#7C1835]/15 bg-[#FFF0E5]/55 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#7C1835]">
                <Sparkles className="h-3.5 w-3.5" />
                Today&apos;s Special &amp; Recommended
              </span>
              <span className="text-[11px] text-[#6E5248]">
                Chef&apos;s top picks right now
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {todaysSpecials.map((sp) => (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#362019]/10 bg-[#FFFBF7] p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => openFoodDetail(sp)}
                    className="min-w-0 text-left cursor-pointer"
                  >
                    <p className="truncate font-bold text-[#362019] hover:text-[#7C1835]">
                      {sp.name}
                    </p>
                    <p className="text-[#6E5248]">
                      {formatPrice(sp.price)} • {sp.prepTimeMinutes} min
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addItem(sp, 1, {
                        selectedSize: sp.sizes?.[0],
                        selectedAddons: [],
                      });
                      pushToast({
                        title: `Added ${sp.name}`,
                        tone: "success",
                      });
                    }}
                    className="shrink-0 rounded-full bg-[#7C1835] px-3 py-1.5 font-bold text-[#FFFBF7] hover:bg-[#5E1027] cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Digital Book (Desktop Only >= 1024px) or Responsive Grid */}
        {showBookMode ? (
          <DigitalMenuBook
            items={displayedItems}
            categories={categories}
            activeCategory={category}
            onSelectCategory={setCategory}
            loading={loading}
            error={error}
            onRetry={refetch}
            onResetFilters={resetFilters}
            isFiltered={isFiltered}
          />
        ) : (
          <div className="mt-6">
            {loading ? (
              <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={refetch} />
            ) : displayedItems.length === 0 ? (
              <EmptyState
                title="No matching dishes found"
                description="Try clearing your search or switching to another filter."
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            ) : (
              <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {displayedItems.map((item) => (
                  <div key={item.id}>
                    <MenuCard item={item} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {previewLimit && items.length > previewLimit && (
          <div className="mt-10 text-center">
            <Link href="/menu">
              <Button variant="primary" size="lg">
                View All {items.length} Signature Dishes
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Desktop Floating Cart Pill */}
      {itemCount > 0 && (
        <button
          type="button"
          onClick={openCart}
          className="fixed bottom-6 right-6 z-40 hidden md:inline-flex items-center gap-3 rounded-full bg-[#7C1835] px-5 py-3 text-xs font-bold text-[#FFFBF7] shadow-burgundy transition-transform hover:scale-[1.03] cursor-pointer"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6D398] text-[#362019]">
            <ShoppingBag className="h-3.5 w-3.5" />
          </span>
          <span>
            {itemCount} {itemCount === 1 ? "Item" : "Items"} • {formatPrice(total)}
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] text-[#F6D398]">
            View Cart
          </span>
        </button>
      )}
    </section>
  );
}
