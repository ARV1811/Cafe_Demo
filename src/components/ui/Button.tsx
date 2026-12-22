"use client";

import React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/hooks";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

const variants = {
  primary:
    "bg-[#7C1835] text-[#FFFBF7] hover:bg-[#5E1027] shadow-burgundy border border-transparent",
  secondary:
    "bg-[#F6D398] text-[#362019] hover:bg-[#efc378] border border-[#F6D398]",
  outline:
    "bg-transparent text-[#362019] border border-[#362019]/25 hover:border-[#7C1835] hover:text-[#7C1835]",
  ghost:
    "bg-transparent text-[#362019] hover:bg-[#FFF0E5] border border-transparent",
};

const sizes = {
  sm: "px-4 py-2 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();

  return (
    <motion.button
      whileHover={shouldReduceMotion || disabled ? undefined : { y: -1.5 }}
      whileTap={shouldReduceMotion || disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.18 }}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
    >
      {children}
    </motion.button>
  );
}
