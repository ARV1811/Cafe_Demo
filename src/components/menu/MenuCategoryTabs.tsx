"use client";

import React from "react";
import { motion } from "motion/react";
import { MenuCategory, MenuCategoryId } from "@/types";
import { cn } from "@/lib/utils";

interface MenuCategoryTabsProps {
  categories: MenuCategory[];
  activeCategory: MenuCategoryId;
  onSelect: (id: MenuCategoryId) => void;
}

export function MenuCategoryTabs({
  categories,
  activeCategory,
  onSelect,
}: MenuCategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Menu Categories"
      className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-2"
    >
      {categories.map((cat) => {
        const isActive = cat.id === activeCategory;
        return (
          <button
            key={cat.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={cn(
              "relative shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:px-5 sm:py-2.5 sm:text-sm cursor-pointer",
              isActive
                ? "text-[#FFFBF7]"
                : "border border-[#362019]/12 bg-[#FFFBF7] text-[#362019] hover:border-[#7C1835]/35"
            )}
          >
            {isActive && (
              <motion.span
                layoutId="activeMenuCategoryPill"
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="absolute inset-0 rounded-full bg-[#7C1835] shadow-burgundy"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <span>{cat.name}</span>
              {typeof cat.itemCount === "number" && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px]",
                    isActive
                      ? "bg-white/20 text-[#FFFBF7]"
                      : "bg-[#FFF0E5] text-[#6E5248]"
                  )}
                >
                  {cat.itemCount}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
