import React from "react";
import { cn } from "@/lib/utils";

interface VegIndicatorProps {
  isVeg: boolean;
  showLabel?: boolean;
  className?: string;
}

export function VegIndicator({
  isVeg,
  showLabel = false,
  className,
}: VegIndicatorProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className={cn(
          "inline-flex h-4 w-4 items-center justify-center rounded-[4px] border-[1.5px] bg-[#FFFBF7]",
          isVeg ? "border-emerald-700" : "border-[#9B2848]"
        )}
        title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
        aria-label={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      >
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            isVeg ? "bg-emerald-700" : "bg-[#9B2848]"
          )}
        />
      </span>
      {showLabel && (
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#6E5248]">
          {isVeg ? "Veg" : "Non-Veg"}
        </span>
      )}
    </span>
  );
}
