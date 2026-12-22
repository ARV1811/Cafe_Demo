"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  Coffee,
  Menu as MenuIcon,
  QrCode,
  Search,
  ShoppingBag,
} from "lucide-react";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { useReducedMotionSafe, useScrollPosition } from "@/hooks";
import { useCartStore, useTableStore, useUIStore } from "@/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "Offers", href: "/#offers" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const scrollY = useScrollPosition();
  const isScrolled = scrollY > 24;
  const { shouldReduceMotion } = useReducedMotionSafe();

  const { itemCount } = useCartTotals();
  const lastAddedAt = useCartStore((s) => s.lastAddedAt);
  const tableNumber = useTableStore((s) => s.tableNumber);
  const isQrSession = useTableStore((s) => s.isQrSession);

  const openCart = useUIStore((s) => s.openCart);
  const openSearch = useUIStore((s) => s.openSearch);
  const openMobileDrawer = useUIStore((s) => s.openMobileDrawer);
  const openTableModal = useUIStore((s) => s.openTableModal);

  const [cartPulse, setCartPulse] = useState(false);

  // Focused QR mode hides marketing navigation links when a table QR is active
  const isQrFocusedMode = Boolean(isQrSession && tableNumber);
  const logoHref = isQrFocusedMode
    ? `/menu?table=${encodeURIComponent(tableNumber!)}`
    : "/";

  useEffect(() => {
    if (!lastAddedAt) return;
    setCartPulse(true);
    const t = setTimeout(() => setCartPulse(false), 500);
    return () => clearTimeout(t);
  }, [lastAddedAt]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        isScrolled || isQrFocusedMode
          ? "py-2.5 bg-[#FFFBF7]/95 backdrop-blur-md border-b border-[#362019]/10 shadow-sm"
          : "py-4 bg-transparent"
      )}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href={logoHref} className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7C1835] text-[#FFFBF7] shadow-burgundy transition-transform duration-300 group-hover:rotate-[-8deg] sm:h-10 sm:w-10">
            <Coffee className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="flex min-w-0 flex-col leading-none">
            <span className="truncate font-display text-base font-bold tracking-tight text-[#362019] sm:text-xl">
              Brew &amp; Bite{" "}
              <span className="font-script text-xl font-normal text-[#7C1835] sm:text-2xl">
                Cafe
              </span>
            </span>
            <span className="truncate text-[9px] font-medium uppercase tracking-[0.18em] text-[#6E5248] sm:text-[10px] sm:tracking-[0.22em]">
              {isQrFocusedMode ? `Table ${tableNumber} Menu` : "Good Food. Good Mood."}
            </span>
          </div>
        </Link>

        {/* Desktop Nav — Hidden when guest scanned a Table QR */}
        {!isQrFocusedMode && (
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href.split("#")[0]) &&
                    link.href === "/menu";
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "group relative py-1 text-sm font-medium transition-colors",
                    isActive
                      ? "text-[#7C1835]"
                      : "text-[#362019]/85 hover:text-[#7C1835]"
                  )}
                >
                  {link.label}
                  {isActive ? (
                    <motion.span
                      layoutId="activeNavbarUnderline"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute bottom-0 left-0 h-[2px] w-full rounded-full bg-[#7C1835]"
                    />
                  ) : (
                    <span className="absolute bottom-0 left-0 h-[2px] w-0 rounded-full bg-[#7C1835] transition-all duration-300 group-hover:w-full" />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {/* Table QR Indicator / Switcher */}
          <button
            onClick={openTableModal}
            type="button"
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer sm:gap-1.5 sm:px-3 sm:text-xs",
              tableNumber
                ? "border-[#7C1835]/30 bg-[#FFF0E5] text-[#7C1835]"
                : "hidden sm:inline-flex border-[#362019]/15 bg-[#FFFBF7]/80 text-[#362019] hover:border-[#7C1835]/40"
            )}
            title="Select or switch dine-in QR table"
          >
            <QrCode className="h-3.5 w-3.5 text-[#7C1835]" />
            <span>{tableNumber ? `T${tableNumber.replace(/^T/i, "")}` : "Table QR"}</span>
          </button>

          {/* Search */}
          <button
            onClick={openSearch}
            type="button"
            aria-label="Search menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/12 bg-[#FFFBF7]/80 text-[#362019] transition-colors hover:border-[#7C1835]/40 hover:text-[#7C1835] cursor-pointer sm:h-10 sm:w-10"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Cart Button */}
          <motion.button
            onClick={openCart}
            type="button"
            aria-label={`Open cart (${itemCount} items)`}
            animate={
              cartPulse && !shouldReduceMotion
                ? { scale: [1, 1.16, 0.96, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.4 }}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/12 bg-[#FFFBF7]/80 text-[#362019] transition-colors hover:border-[#7C1835]/40 hover:text-[#7C1835] cursor-pointer sm:h-10 sm:w-10"
          >
            <ShoppingBag className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#7C1835] px-1 text-[10px] font-bold text-[#FFFBF7] shadow-sm sm:h-5 sm:min-w-5">
                {itemCount}
              </span>
            )}
          </motion.button>

          {/* Order Now CTA & Hamburger hidden in focused QR Table mode */}
          {!isQrFocusedMode && (
            <>
              <Link href="/menu" className="hidden md:inline-flex">
                <Button variant="primary" size="sm" className="px-5 py-2.5">
                  Order Now
                </Button>
              </Link>

              <button
                onClick={openMobileDrawer}
                type="button"
                aria-label="Open menu drawer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/12 bg-[#FFFBF7] text-[#362019] lg:hidden cursor-pointer sm:h-10 sm:w-10"
              >
                <MenuIcon className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
