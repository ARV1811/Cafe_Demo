"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, QrCode, ReceiptText, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { useTableStore, useUIStore } from "@/store";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount } = useCartTotals();
  const tableNumber = useTableStore((s) => s.tableNumber);
  const isQrSession = useTableStore((s) => s.isQrSession);
  const openCart = useUIStore((s) => s.openCart);
  const openTableModal = useUIStore((s) => s.openTableModal);

  const isQrFocusedMode = Boolean(isQrSession && tableNumber);
  const menuHref = isQrFocusedMode
    ? `/menu?table=${encodeURIComponent(tableNumber!)}`
    : "/menu";

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      className="fixed inset-x-3 bottom-3 z-50 flex items-center justify-around rounded-full border border-[#362019]/12 bg-[#FFFBF7]/95 px-2 py-2 shadow-editorial backdrop-blur-md md:hidden"
    >
      {!isQrFocusedMode && (
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
            pathname === "/" ? "text-[#7C1835]" : "text-[#6E5248]"
          )}
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </Link>
      )}

      <Link
        href={menuHref}
        className={cn(
          "flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
          pathname.startsWith("/menu") ? "text-[#7C1835]" : "text-[#6E5248]"
        )}
      >
        <UtensilsCrossed className="h-4 w-4" />
        <span>Menu</span>
      </Link>

      <button
        type="button"
        onClick={openTableModal}
        className={cn(
          "flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer",
          tableNumber ? "text-[#7C1835]" : "text-[#6E5248]"
        )}
      >
        <QrCode className="h-4 w-4" />
        <span>{tableNumber ?? "Table QR"}</span>
      </button>

      <button
        type="button"
        onClick={openCart}
        className="relative flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-medium text-[#362019] cursor-pointer"
      >
        <ShoppingBag className="h-4 w-4 text-[#7C1835]" />
        <span>Cart</span>
        {itemCount > 0 && (
          <span className="absolute right-1.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7C1835] px-1 text-[9px] font-bold text-[#FFFBF7]">
            {itemCount}
          </span>
        )}
      </button>

      <Link
        href="/orders"
        className={cn(
          "flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
          pathname.startsWith("/orders") ? "text-[#7C1835]" : "text-[#6E5248]"
        )}
      >
        <ReceiptText className="h-4 w-4" />
        <span>Orders</span>
      </Link>
    </nav>
  );
}
