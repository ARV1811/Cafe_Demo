"use client";

import React from "react";
import { AlertCircle, Check } from "lucide-react";
import {
  CustomizationGroup,
  MenuItemAddon,
  MenuItemSize,
} from "@/types";
import { formatPrice } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/* ==================== SIZE / PORTION SELECTOR ==================== */
export function ProductSizeSelector({
  sizes,
  selectedSize,
  onSelectSize,
}: {
  sizes?: MenuItemSize[];
  selectedSize?: MenuItemSize;
  onSelectSize: (size: MenuItemSize) => void;
}) {
  if (!sizes || sizes.length === 0) return null;

  return (
    <div className="space-y-2.5 border-t border-[#C6A46A]/35 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#39231C]/75">
          Size / Portion
        </p>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#76233D]">
          Select 1
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {sizes.map((size) => {
          const isSelected = selectedSize?.id === size.id;
          return (
            <button
              key={size.id}
              type="button"
              onClick={() => onSelectSize(size)}
              aria-pressed={isSelected}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer",
                isSelected
                  ? "border-[#76233D] bg-[#EAE0CE]/65 text-[#39231C] font-semibold ring-1 ring-[#76233D]/25"
                  : "border-[#C6A46A]/45 bg-[#F8F3EA] text-[#302B29] hover:border-[#76233D]/55 hover:bg-white"
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                    isSelected
                      ? "border-[#76233D] bg-[#76233D] text-[#F8F3EA]"
                      : "border-[#39231C]/30 bg-white"
                  )}
                >
                  {isSelected && <Check className="h-2.5 w-2.5" />}
                </span>
                <span className="truncate">{size.label}</span>
              </span>

              <span
                className={cn(
                  "shrink-0 font-semibold",
                  isSelected ? "text-[#76233D]" : "text-[#302B29]/75"
                )}
              >
                {size.priceDelta === 0
                  ? "Included"
                  : size.priceDelta > 0
                    ? `+${formatPrice(size.priceDelta)}`
                    : formatPrice(size.priceDelta)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== DYNAMIC CUSTOMISATION GROUPS ==================== */
export function ProductCustomisationGroups({
  groups,
  selectedByGroup,
  validationErrors,
  onToggleOption,
}: {
  groups?: CustomizationGroup[];
  selectedByGroup: Record<string, string[]>;
  validationErrors: Record<string, string>;
  onToggleOption: (group: CustomizationGroup, optionId: string) => void;
}) {
  if (!groups || groups.length === 0) return null;

  return (
    <div className="space-y-4 border-t border-[#C6A46A]/35 pt-4">
      {groups.map((group) => {
        const chosen = selectedByGroup[group.id] ?? [];
        const err = validationErrors[group.id];

        return (
          <div key={group.id} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#39231C]/75">
                {group.name}
              </p>
              <span
                className={cn(
                  "px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                  group.required
                    ? "bg-[#76233D]/12 text-[#76233D]"
                    : "bg-[#EAE0CE] text-[#302B29]/75"
                )}
              >
                {group.required
                  ? group.minSelection > 1
                    ? `Required • Choose ${group.minSelection}`
                    : "Required"
                  : group.maxSelection > 1
                    ? `Optional • Up to ${group.maxSelection}`
                    : "Optional"}
              </span>
            </div>

            <div className="space-y-1.5">
              {group.options.map((opt) => {
                const isSelected = chosen.includes(opt.id);
                const isRadio = group.maxSelection === 1;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onToggleOption(group, opt.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer",
                      isSelected
                        ? "border-[#76233D] bg-[#EAE0CE]/55 text-[#39231C] font-semibold"
                        : "border-[#C6A46A]/45 bg-white text-[#302B29] hover:border-[#76233D]/45"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center border",
                          isRadio ? "rounded-full" : "rounded",
                          isSelected
                            ? "border-[#76233D] bg-[#76233D] text-[#F8F3EA]"
                            : "border-[#39231C]/30 bg-white"
                        )}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                      <span>{opt.label}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-[#76233D]">
                      {opt.additionalPrice > 0
                        ? `+${formatPrice(opt.additionalPrice)}`
                        : "Included"}
                    </span>
                  </button>
                );
              })}
            </div>

            {err && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {err}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ==================== OPTIONAL ADDITIONS / ADD-ONS ==================== */
export function ProductAddonSelector({
  addons,
  selectedAddons,
  onToggleAddon,
}: {
  addons?: MenuItemAddon[];
  selectedAddons: MenuItemAddon[];
  onToggleAddon: (addon: MenuItemAddon) => void;
}) {
  if (!addons || addons.length === 0) return null;

  return (
    <div className="space-y-2.5 border-t border-[#C6A46A]/35 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#39231C]/75">
          Optional Additions
        </p>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#302B29]/65">
          {selectedAddons.length > 0
            ? `${selectedAddons.length} selected`
            : "Customise plate"}
        </span>
      </div>

      <div className="space-y-1.5">
        {addons.map((addon) => {
          const checked = selectedAddons.some((a) => a.id === addon.id);
          return (
            <button
              key={addon.id}
              type="button"
              onClick={() => onToggleAddon(addon)}
              aria-pressed={checked}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer",
                checked
                  ? "border-[#76233D] bg-[#EAE0CE]/55 text-[#39231C] font-semibold"
                  : "border-[#C6A46A]/45 bg-white text-[#302B29] hover:border-[#76233D]/45"
              )}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                    checked
                      ? "border-[#76233D] bg-[#76233D] text-[#F8F3EA]"
                      : "border-[#39231C]/30 bg-white"
                  )}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <span>{addon.label}</span>
              </span>

              <span className="shrink-0 font-semibold text-[#76233D]">
                +{formatPrice(addon.price)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== SPECIAL KITCHEN INSTRUCTIONS ==================== */
export const MAX_KITCHEN_NOTE_LENGTH = 240;

export function KitchenInstructions({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-2 border-t border-[#C6A46A]/35 pt-4">
      <div className="flex items-center justify-between">
        <label
          htmlFor="desktop-kitchen-instructions"
          className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#39231C]/75"
        >
          Special Instructions
        </label>
        <span className="text-[10px] text-[#302B29]/60">
          {value.length} / {MAX_KITCHEN_NOTE_LENGTH}
        </span>
      </div>

      <input
        id="desktop-kitchen-instructions"
        type="text"
        value={value}
        maxLength={MAX_KITCHEN_NOTE_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Add a special note for the kitchen..."
        className="w-full rounded-xl border border-[#C6A46A]/55 bg-white px-3.5 py-2.5 text-xs text-[#39231C] placeholder:text-[#302B29]/50 focus:border-[#76233D] focus:outline-none focus:ring-2 focus:ring-[#76233D]/15"
      />
    </div>
  );
}
