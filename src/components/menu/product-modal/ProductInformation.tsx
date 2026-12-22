"use client";

import React from "react";
import { AlertTriangle, Clock, Star } from "lucide-react";
import { MenuItem } from "@/types";
import { formatPrice } from "@/lib/formatters";
import { VegIndicator } from "@/components/ui";

export function ProductMetadata({ item }: { item: MenuItem }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#302B29]/80">
      <VegIndicator isVeg={item.isVeg} showLabel />

      {item.foodType === "vegan" && (
        <span className="border border-emerald-700/30 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
          Vegan
        </span>
      )}

      <span className="text-[#C6A46A]">•</span>

      <span className="inline-flex items-center gap-1 font-semibold text-[#39231C]">
        <Star className="h-3.5 w-3.5 fill-[#C6A46A] text-[#C6A46A]" />
        {item.rating}
        <span className="font-normal text-[#302B29]/65">
          ({item.reviewCount})
        </span>
      </span>

      <span className="text-[#C6A46A]">•</span>

      <span className="inline-flex items-center gap-1 text-[#302B29]/85">
        <Clock className="h-3.5 w-3.5 text-[#76233D]" />
        {item.prepTimeMinutes} min prep
      </span>

      {item.spiceLevel && (
        <>
          <span className="text-[#C6A46A]">•</span>
          <span className="border border-[#C6A46A]/55 bg-[#EAE0CE]/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#39231C]">
            {item.spiceLevel}
          </span>
        </>
      )}
    </div>
  );
}

export function ProductInformation({ item }: { item: MenuItem }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2 border-b border-[#C6A46A]/35 pb-4">
        <ProductMetadata item={item} />

        <div className="flex items-baseline justify-between gap-4 pt-1">
          <h2
            id="desktop-product-modal-title"
            className="font-display text-2xl font-bold leading-snug text-[#39231C] xl:text-[28px]"
          >
            {item.name}
          </h2>

          <div className="shrink-0 text-right">
            <span className="font-display text-xl font-bold text-[#76233D]">
              {formatPrice(item.price)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <span className="ml-2 text-xs text-[#302B29]/50 line-through">
                {formatPrice(item.originalPrice)}
              </span>
            )}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#302B29]/85">
          {item.longDescription || item.description}
        </p>
      </div>

      {/* Ingredient Details (Only when supplied by API) */}
      {item.ingredients && item.ingredients.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#39231C]/70">
            Crafted With
          </p>
          <div className="flex flex-wrap gap-1.5">
            {item.ingredients.map((ing) => (
              <span
                key={ing}
                className="border border-[#C6A46A]/45 bg-[#EAE0CE]/45 px-2.5 py-1 text-[11px] font-medium text-[#39231C]"
              >
                {ing}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Allergen Warning (Only when supplied by API) */}
      {item.allergens && item.allergens.length > 0 && (
        <div className="flex items-center gap-2 border-l-2 border-[#76233D] bg-[#EAE0CE]/55 px-3 py-2 text-xs text-[#39231C]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#76233D]" />
          <span>
            <strong>Allergens:</strong> {item.allergens.join(", ")}
          </span>
        </div>
      )}
    </div>
  );
}
