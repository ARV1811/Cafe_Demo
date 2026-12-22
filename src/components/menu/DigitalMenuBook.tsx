"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ShoppingBag,
} from "lucide-react";
import { MenuCategory, MenuCategoryId, MenuItem } from "@/types";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useReducedMotionSafe } from "@/hooks";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { ErrorState } from "@/components/ui";
import { cn } from "@/lib/utils";
import { BookCoverStage } from "./book/BookCoverStage";
import { BookSpreadContent } from "./book/BookSpreadTemplates";
import { EditorialChapterLink, EditorialSpread } from "./book/bookTypes";

interface DigitalMenuBookProps {
  items: MenuItem[];
  categories: MenuCategory[];
  activeCategory: MenuCategoryId;
  onSelectCategory: (id: MenuCategoryId) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onResetFilters: () => void;
  isFiltered: boolean;
}

const BOOK_OPENED_SESSION_KEY = "brew_bite_book_opened_v1";
const BOOKMARK_SESSION_KEY = "brew_bite_book_bookmark_v1";
const ITEMS_PER_SPREAD = 4;

const PAPER_TEXTURE_STYLE: React.CSSProperties = {
  backgroundColor: "#F8F3EA",
  backgroundImage:
    "radial-gradient(circle at 18% 15%, rgba(255,255,255,0.6), rgba(234,224,206,0.35)), url(\"data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E\")",
};

function inferArtworkKind(
  cat: MenuCategory
): "welcome" | "food" | "coffee" | "dessert" | "seasonal" {
  const key = `${cat.id} ${cat.name} ${cat.slug}`.toLowerCase();
  if (key.includes("drink") || key.includes("coffee") || key.includes("beverage")) {
    return "coffee";
  }
  if (key.includes("dessert") || key.includes("bakery") || key.includes("pastry")) {
    return "dessert";
  }
  return "food";
}

function getChefNoteForCategory(
  catId: string,
  list: MenuItem[]
): string | undefined {
  if (list.length === 0) return undefined;
  const key = catId.toLowerCase();
  if (key.includes("drink") || key.includes("coffee")) {
    return "Made for slow afternoons.";
  }
  if (key.includes("pizza") || key.includes("snack")) {
    return "Perfect for sharing.";
  }
  if (list.some((i) => i.isBestseller || i.isChefSpecial)) {
    return "A favourite from our kitchen.";
  }
  return undefined;
}

function romanFolio(num: number): string {
  return String(num).padStart(2, "0");
}

export function DigitalMenuBook({
  items,
  categories,
  activeCategory,
  onSelectCategory,
  loading,
  error,
  onRetry,
  onResetFilters,
  isFiltered,
}: DigitalMenuBookProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();
  const { itemCount, total } = useCartTotals();
  const openCart = useUIStore((s) => s.openCart);

  const bookStageRef = useRef<HTMLDivElement | null>(null);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isBookOpen, setIsBookOpen] = useState(false);
  const [savedBookmark, setSavedBookmark] = useState<{
    chapterId: string;
    label: string;
  } | null>(null);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<1 | -1>(1);
  const [isTurning, setIsTurning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Respect returning guests in current browser session so they aren't delayed by cover every time
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const opened = window.sessionStorage.getItem(BOOK_OPENED_SESSION_KEY);
      const rawBm = window.sessionStorage.getItem(BOOKMARK_SESSION_KEY);
      if (rawBm) {
        setSavedBookmark(JSON.parse(rawBm));
      }
      if (opened === "1") {
        setIsBookOpen(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    return () => {
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    };
  }, []);

  // Build luxury editorial spreads & dynamic chapter index from live API data
  const { spreads, chapters } = useMemo(() => {
    const snap = cafeRepository.getSnapshot();
    const activeOffers = snap.offers.filter((o) => o.isActive !== false);
    const activeCoupons = snap.coupons.filter((c) => c.isActive);
    const specificCategories = categories.filter((c) => c.id !== "all");

    const builtSpreads: EditorialSpread[] = [];
    const builtChapters: EditorialChapterLink[] = [];
    let folioCounter = 1;

    const pushSpread = (
      partial: Omit<EditorialSpread, "leftFolioNumber" | "rightFolioNumber">
    ) => {
      builtSpreads.push({
        ...partial,
        leftFolioNumber: romanFolio(folioCounter++),
        rightFolioNumber: romanFolio(folioCounter++),
      });
    };

    // Case 1: Customer searched or applied a dietary / sort / budget filter inside a broad view
    if (isFiltered && activeCategory === "all") {
      if (items.length === 0) {
        pushSpread({
          key: "filtered-empty",
          chapterCode: "01",
          chapterId: "filtered",
          chapterTitle: "No Matching Plates",
          chapterSubtitle: "Try clearing filters to explore our full kitchen journal.",
          template: "filtered_results",
          artworkKind: "food",
          items: [],
        });
      } else {
        const totalPages = Math.ceil(items.length / ITEMS_PER_SPREAD);
        for (let p = 0; p < totalPages; p++) {
          const chunk = items.slice(
            p * ITEMS_PER_SPREAD,
            (p + 1) * ITEMS_PER_SPREAD
          );
          pushSpread({
            key: `filtered-${p}`,
            chapterCode: `0${p + 1}`,
            chapterId: "filtered",
            chapterTitle: "Filtered Selections",
            chapterSubtitle: `${items.length} handcrafted dishes matching your preferences.`,
            template: "filtered_results",
            artworkKind: "food",
            items: chunk,
            featuredItem: chunk[0],
            chefNote: getChefNoteForCategory("food", chunk),
          });
        }
      }
      return { spreads: builtSpreads, chapters: builtChapters };
    }

    // Case 2: Specific Category selected cleanly
    if (activeCategory !== "all") {
      const catMeta = specificCategories.find((c) => c.id === activeCategory);
      const artKind = catMeta ? inferArtworkKind(catMeta) : "food";
      const totalPages = Math.max(1, Math.ceil(items.length / ITEMS_PER_SPREAD));

      builtChapters.push({
        id: activeCategory,
        chapterCode: "01",
        label: catMeta?.name ?? activeCategory,
        categoryId: activeCategory,
        spreadIndex: 0,
        kind: artKind,
      });

      if (items.length === 0) {
        pushSpread({
          key: `cat-empty-${activeCategory}`,
          chapterCode: "01",
          chapterId: activeCategory,
          chapterTitle: catMeta?.name ?? activeCategory,
          chapterSubtitle: catMeta?.description,
          category: catMeta,
          template: artKind === "coffee" ? "beverage_journal" : "chapter_catalogue",
          artworkKind: artKind,
          items: [],
        });
      } else {
        for (let p = 0; p < totalPages; p++) {
          const chunk = items.slice(
            p * ITEMS_PER_SPREAD,
            (p + 1) * ITEMS_PER_SPREAD
          );
          const isBeverage = artKind === "coffee";
          const template = isBeverage
            ? "beverage_journal"
            : p === 0
              ? "chapter_catalogue"
              : "full_feature";
          pushSpread({
            key: `cat-${activeCategory}-${p}`,
            chapterCode: "01",
            chapterId: activeCategory,
            chapterTitle: catMeta?.name ?? activeCategory,
            chapterSubtitle: catMeta?.description,
            category: catMeta,
            template,
            artworkKind: artKind,
            items: chunk,
            featuredItem:
              chunk.find((m) => m.isChefSpecial || m.isBestseller) ?? chunk[0],
            chefNote: getChefNoteForCategory(activeCategory, chunk),
          });
        }
      }

      return { spreads: builtSpreads, chapters: builtChapters };
    }

    // Case 3: Full Culinary Journal ("All") -> Rich Multi-Template Chapters
    let chapterNum = 1;

    // 01 – Welcome to Brew & Bite
    const welcomePicks = items
      .filter((m) => m.isChefSpecial || m.isBestseller)
      .slice(0, 4);
    const welcomeStartIdx = builtSpreads.length;
    builtChapters.push({
      id: "welcome",
      chapterCode: romanFolio(chapterNum),
      label: "Welcome",
      spreadIndex: welcomeStartIdx,
      kind: "welcome",
    });
    pushSpread({
      key: "ch-welcome",
      chapterCode: romanFolio(chapterNum),
      chapterId: "welcome",
      chapterTitle: "Welcome to Brew & Bite",
      chapterSubtitle: "Our philosophy & first tasting highlights.",
      template: "welcome",
      artworkKind: "welcome",
      items: welcomePicks.length > 0 ? welcomePicks : items.slice(0, 4),
      featuredItem: welcomePicks[0] ?? items[0],
      chefNote: "A favourite from our kitchen.",
    });
    chapterNum++;

    // 02 – The Signature Collection (from real bestsellers / chef specials)
    const signatureList = items
      .filter((m) => m.isBestseller || m.isChefSpecial)
      .slice(0, 5);
    if (signatureList.length > 0) {
      builtChapters.push({
        id: "signature",
        chapterCode: romanFolio(chapterNum),
        label: "Signature",
        spreadIndex: builtSpreads.length,
        kind: "food",
      });
      pushSpread({
        key: "ch-signature",
        chapterCode: romanFolio(chapterNum),
        chapterId: "signature",
        chapterTitle: "The Signature Collection",
        chapterSubtitle: "House-defining plates beloved across our tables.",
        template: "signature",
        artworkKind: "food",
        items: signatureList,
        featuredItem: signatureList[0],
        chefNote: "A favourite from our kitchen.",
      });
      chapterNum++;
    }

    // 03..N – Dynamic Category Chapters from live Backend Categories
    specificCategories.forEach((cat) => {
      const catItems = items.filter((m) => m.category === cat.id);
      if (catItems.length === 0) return;

      const chCode = romanFolio(chapterNum);
      const artKind = inferArtworkKind(cat);
      const catStartIdx = builtSpreads.length;

      builtChapters.push({
        id: cat.id,
        chapterCode: chCode,
        label: cat.name,
        categoryId: cat.id,
        spreadIndex: catStartIdx,
        kind: artKind,
      });

      const totalPages = Math.ceil(catItems.length / ITEMS_PER_SPREAD);
      for (let p = 0; p < totalPages; p++) {
        const chunk = catItems.slice(
          p * ITEMS_PER_SPREAD,
          (p + 1) * ITEMS_PER_SPREAD
        );
        const template =
          artKind === "coffee"
            ? "beverage_journal"
            : p === 0
              ? "chapter_catalogue"
              : "full_feature";

        pushSpread({
          key: `ch-${cat.id}-${p}`,
          chapterCode: chCode,
          chapterId: cat.id,
          chapterTitle: cat.name,
          chapterSubtitle: cat.description,
          category: cat,
          template,
          artworkKind: artKind,
          items: chunk,
          featuredItem:
            chunk.find((m) => m.isChefSpecial || m.isBestseller) ?? chunk[0],
          chefNote: getChefNoteForCategory(cat.id, chunk),
        });
      }

      chapterNum++;
    });

    // Final Chapter – Seasonal Specials & Offers Insert (if offers or seasonal dishes exist)
    const seasonalDishes = items
      .filter((m) => m.isNew || m.isChefSpecial)
      .slice(0, 4);
    if (activeOffers.length > 0 || seasonalDishes.length > 0) {
      builtChapters.push({
        id: "seasonal",
        chapterCode: romanFolio(chapterNum),
        label: "Seasonal",
        spreadIndex: builtSpreads.length,
        kind: "seasonal",
      });
      pushSpread({
        key: "ch-seasonal",
        chapterCode: romanFolio(chapterNum),
        chapterId: "seasonal",
        chapterTitle: "Seasonal Specials",
        chapterSubtitle: "Limited-time kitchen creations and dining offers.",
        template: "seasonal_special",
        artworkKind: "seasonal",
        items: seasonalDishes.length > 0 ? seasonalDishes : items.slice(0, 4),
        offers: activeOffers,
        coupons: activeCoupons,
        chefNote: "Enjoy while freshly curated.",
      });
    }

    // Wire "Next Chapter" links cleanly at the end of every chapter spread
    for (let i = 0; i < builtSpreads.length - 1; i++) {
      const curr = builtSpreads[i];
      const next = builtSpreads[i + 1];
      if (curr.chapterId !== next.chapterId) {
        curr.nextChapterLabel = next.chapterTitle;
        curr.nextChapterSpreadIndex = i + 1;
      }
    }

    return { spreads: builtSpreads, chapters: builtChapters };
  }, [activeCategory, categories, isFiltered, items]);

  // Keep spread index valid when items or category filters change
  useEffect(() => {
    setSpreadIndex(0);
  }, [activeCategory, isFiltered, items.length]);

  const safeIndex = Math.min(spreadIndex, Math.max(0, spreads.length - 1));
  const currentSpread = spreads[safeIndex];

  // Remember chapter bookmark across page turns in sessionStorage
  useEffect(() => {
    if (!isBookOpen || !currentSpread || typeof window === "undefined") return;
    if (
      currentSpread.chapterId === "welcome" ||
      currentSpread.chapterId === "filtered"
    ) {
      return;
    }
    const nextBm = {
      chapterId: currentSpread.chapterId,
      label: currentSpread.chapterTitle,
    };
    setSavedBookmark(nextBm);
    try {
      window.sessionStorage.setItem(BOOKMARK_SESSION_KEY, JSON.stringify(nextBm));
    } catch {
      // Ignore storage errors
    }
  }, [isBookOpen, currentSpread]);

  const turnToSpread = useCallback(
    (targetIdx: number, direction?: 1 | -1) => {
      if (isTurning) return;
      if (
        targetIdx < 0 ||
        targetIdx >= spreads.length ||
        targetIdx === safeIndex
      ) {
        return;
      }
      const resolvedDir = direction ?? (targetIdx > safeIndex ? 1 : -1);
      setTurnDirection(resolvedDir);
      setIsTurning(true);
      setSpreadIndex(targetIdx);

      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
      turnTimerRef.current = setTimeout(
        () => setIsTurning(false),
        shouldReduceMotion ? 60 : 340
      );
    },
    [isTurning, safeIndex, shouldReduceMotion, spreads.length]
  );

  const goPrev = useCallback(
    () => turnToSpread(safeIndex - 1, -1),
    [safeIndex, turnToSpread]
  );
  const goNext = useCallback(
    () => turnToSpread(safeIndex + 1, 1),
    [safeIndex, turnToSpread]
  );

  // Keyboard Arrow navigation when inside the open book
  useEffect(() => {
    if (!isBookOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, isBookOpen]);

  const handleOpenCover = (resumeBookmark = false) => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(BOOK_OPENED_SESSION_KEY, "1");
      } catch {
        // Ignore storage errors
      }
    }
    setIsBookOpen(true);

    if (resumeBookmark && savedBookmark) {
      const target = chapters.find((c) => c.id === savedBookmark.chapterId);
      if (target) {
        setSpreadIndex(target.spreadIndex);
      }
    }
  };

  const handleReturnToCover = () => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(BOOK_OPENED_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    setIsBookOpen(false);
  };

  const handleToggleFullscreen = async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement && bookStageRef.current) {
        await bookStageRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Gracefully ignore fullscreen denial
    }
  };

  const handleChapterClick = (ch: EditorialChapterLink) => {
    if (activeCategory !== "all" && ch.categoryId) {
      onSelectCategory(ch.categoryId);
      return;
    }
    if (activeCategory !== "all") {
      onSelectCategory("all");
    }
    turnToSpread(ch.spreadIndex);
  };

  if (loading) {
    return (
      <div className="mt-6 rounded-[2rem] bg-[#39231C] p-4 shadow-editorial">
        <div className="grid min-h-[560px] grid-cols-2 divide-x divide-[#C6A46A]/35 rounded-2xl bg-[#F8F3EA]">
          <div className="animate-pulse space-y-4 p-8">
            <div className="h-3 w-32 bg-[#EAE0CE]" />
            <div className="h-9 w-2/3 bg-[#EAE0CE]" />
            <div className="aspect-[16/10] w-full rounded-xl bg-[#EAE0CE]" />
            <div className="h-20 w-full rounded-xl bg-[#EAE0CE]" />
          </div>
          <div className="animate-pulse space-y-4 p-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 w-full rounded-xl bg-[#EAE0CE]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-6">
        <ErrorState message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (!isBookOpen) {
    return (
      <BookCoverStage
        totalChapters={chapters.length}
        totalDishes={items.length}
        savedBookmarkTitle={savedBookmark?.label ?? null}
        onOpenBook={handleOpenCover}
      />
    );
  }

  return (
    <div
      ref={bookStageRef}
      className={cn(
        "mt-5 space-y-4 select-none",
        isFullscreen &&
          "fixed inset-0 z-[75] mt-0 flex flex-col justify-center overflow-y-auto bg-[#231410] p-6"
      )}
    >
      {/* Top Book Studio Chrome: Chapter Index + Bookmark + Cover + Fullscreen + Cart */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Clickable Dynamic Chapters */}
        <nav
          aria-label="Digital Book Chapters"
          className="flex flex-wrap items-center gap-1.5"
        >
          {chapters.map((ch) => {
            const active =
              currentSpread?.chapterId === ch.id ||
              (activeCategory !== "all" && ch.categoryId === activeCategory);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleChapterClick(ch)}
                className={cn(
                  "inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer rounded-t-xl rounded-b-sm",
                  active
                    ? "border-[#76233D] bg-[#76233D] text-[#F8F3EA] shadow-sm"
                    : "border-[#C6A46A]/45 bg-[#F8F3EA] text-[#39231C] hover:border-[#76233D]/50 hover:bg-[#EAE0CE]"
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[10px]",
                    active ? "text-[#C6A46A]" : "text-[#76233D]"
                  )}
                >
                  {ch.chapterCode}
                </span>
                <span>{ch.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Utilities: Bookmark indicator, Return to Cover, Fullscreen & Live Cart */}
        <div className="flex flex-wrap items-center gap-2">
          {savedBookmark && (
            <span className="hidden xl:inline-flex items-center gap-1 rounded-full border border-[#C6A46A]/50 bg-[#F8F3EA] px-3 py-1 text-[11px] font-medium text-[#76233D]">
              <Bookmark className="h-3 w-3 fill-[#76233D] text-[#76233D]" />
              {savedBookmark.label}
            </span>
          )}

          <button
            type="button"
            onClick={handleReturnToCover}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#F8F3EA] px-3 py-1.5 text-xs font-semibold text-[#39231C] transition-colors hover:bg-[#EAE0CE] cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#76233D]" />
            Cover
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen menu book"}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#F8F3EA] px-3 py-1.5 text-xs font-semibold text-[#39231C] transition-colors hover:bg-[#EAE0CE] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-[#76233D]" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-[#76233D]" />
            )}
            <span className="hidden xl:inline">
              {isFullscreen ? "Exit" : "Fullscreen"}
            </span>
          </button>

          <button
            type="button"
            onClick={openCart}
            className="inline-flex items-center gap-2 rounded-full border border-[#76233D] bg-[#76233D] px-3.5 py-1.5 text-xs font-bold text-[#F8F3EA] shadow-sm transition-transform hover:scale-[1.02] cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#C6A46A]" />
            <span>
              Plate ({itemCount}) • {formatPrice(total)}
            </span>
          </button>
        </div>
      </div>

      {/* Bound Espresso Hardcover Book Cradle */}
      <div className="relative mx-auto w-full max-w-[1320px] rounded-[2rem] bg-[#39231C] p-3.5 shadow-[0_26px_70px_-18px_rgba(32,18,14,0.48)] ring-1 ring-[#C6A46A]/35">
        {/* Stacked Page Edges on Both Sides */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-6 left-1.5 w-2 rounded-l bg-gradient-to-r from-[#C6A46A]/30 to-[#EAE0CE]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-6 right-1.5 w-2 rounded-r bg-gradient-to-l from-[#C6A46A]/30 to-[#EAE0CE]"
        />

        {/* Burgundy Bookmark Ribbon Hanging from Spine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 left-1/2 z-30 h-9 w-4 -translate-x-1/2 rounded-b-sm bg-[#76233D] shadow-md ring-1 ring-[#C6A46A]/55"
        />

        <div
          className="relative overflow-hidden rounded-[1.45rem] border border-[#C6A46A]/45 bg-[#F8F3EA]"
          style={{ perspective: "1900px" }}
        >
          {/* Central Spine Depth & Paper Gutter Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-12 -translate-x-1/2 bg-gradient-to-r from-black/0 via-[#39231C]/14 to-black/0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-4 left-1/2 z-20 w-px -translate-x-1/2 bg-[#39231C]/20"
          />

          {/* Turning Leaf Shadow Overlay for 3D Spine Rotation */}
          <AnimatePresence>
            {isTurning && !shouldReduceMotion && (
              <motion.div
                key={`leaf-${spreadIndex}-${turnDirection}`}
                initial={{
                  rotateY: turnDirection === 1 ? 0 : 0,
                  opacity: 0.72,
                }}
                animate={{
                  rotateY: turnDirection === 1 ? -175 : 175,
                  opacity: 0,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.34, ease: [0.34, 0.08, 0.24, 1] }}
                style={{
                  transformOrigin:
                    turnDirection === 1 ? "left center" : "right center",
                  transformStyle: "preserve-3d",
                }}
                className={cn(
                  "pointer-events-none absolute inset-y-0 z-30 w-1/2 border border-[#C6A46A]/45 bg-gradient-to-r from-[#EAE0CE] via-[#F8F3EA] to-[#EAE0CE] shadow-2xl",
                  turnDirection === 1 ? "right-0 rounded-r-2xl" : "left-0 rounded-l-2xl"
                )}
              />
            )}
          </AnimatePresence>

          {/* Animated Open Spread */}
          <AnimatePresence mode="wait" initial={false}>
            {currentSpread && (
              <motion.div
                key={currentSpread.key}
                initial={
                  shouldReduceMotion
                    ? { opacity: 0.9 }
                    : {
                        opacity: 0.55,
                        y: 4,
                        scale: 0.992,
                      }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0.9 }
                    : { opacity: 0.45, scale: 0.994 }
                }
                transition={{
                  duration: shouldReduceMotion ? 0.08 : 0.26,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={PAPER_TEXTURE_STYLE}
                className="relative grid min-h-[550px] grid-cols-12"
              >
                <BookSpreadContent
                  spread={currentSpread}
                  chapters={chapters}
                  onJumpToSpread={(idx) => turnToSpread(idx)}
                  onResetFilters={onResetFilters}
                  isFiltered={isFiltered}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Book Folio Controls */}
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={goPrev}
          disabled={safeIndex === 0 || isTurning}
          aria-label="Previous spread"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#F8F3EA] px-4 py-2 text-xs font-semibold text-[#39231C] transition-colors hover:border-[#76233D] hover:text-[#76233D] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous Page
        </button>

        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5">
            {spreads.map((sp, idx) => (
              <button
                key={sp.key}
                type="button"
                onClick={() => turnToSpread(idx)}
                aria-label={`Go to spread ${idx + 1}: ${sp.chapterTitle}`}
                className={cn(
                  "h-2 rounded-full transition-all cursor-pointer",
                  idx === safeIndex
                    ? "w-7 bg-[#76233D]"
                    : "w-2 bg-[#39231C]/20 hover:bg-[#76233D]/55"
                )}
              />
            ))}
          </div>
          <p className="text-[11px] font-medium text-[#302B29]/75">
            {currentSpread?.chapterTitle} • Spread {safeIndex + 1} of{" "}
            {spreads.length} (Use ← / → keys)
          </p>
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={safeIndex >= spreads.length - 1 || isTurning}
          aria-label="Next spread"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#76233D] bg-[#76233D] px-4 py-2 text-xs font-semibold text-[#F8F3EA] transition-colors hover:bg-[#5E1A30] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          Next Page
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
