import React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "burgundy" | "peach" | "golden" | "cream" | "outline";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  burgundy: "bg-[#7C1835] text-[#FFFBF7]",
  peach: "bg-[#F6A078]/25 text-[#362019] border border-[#F6A078]/50",
  golden: "bg-[#F6D398]/55 text-[#362019] border border-[#F6D398]",
  cream: "bg-[#FFF0E5] text-[#7C1835] border border-[#7C1835]/15",
  outline: "bg-transparent text-[#362019] border border-[#362019]/20",
};

export function Badge({
  children,
  variant = "cream",
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide uppercase",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
