"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { ChefHat, Receipt, ShoppingBag, Sparkles } from "lucide-react";
import { TableBanner } from "@/components/qr-order/TableBanner";
import { MenuSection } from "@/components/menu/MenuSection";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { useTableSession } from "@/features/table-order/useTableSession";
import { useCartStore, useTableStore, useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";

function MenuPageContent() {
  const { itemCount, total } = useCartTotals();
  const openCart = useUIStore((s) => s.openCart);
  const diningMode = useCartStore((s) => s.diningMode);
  const tableNumber = useTableStore((s) => s.tableNumber);
  const isQrSession = useTableStore((s) => s.isQrSession);
  const activeSession = useTableStore((s) => s.activeSession);
  const waiterMode = useTableStore((s) => s.waiterMode);

  const { placeDineInOrder, placingOrder, sessionBill } = useTableSession();

  const isQrFocused = Boolean(isQrSession && tableNumber);
  const isDineInSession = Boolean(tableNumber && diningMode === "dine_in");
  const sessionOrderCount =
    sessionBill?.orderCount ?? activeSession?.orderIds.length ?? 0;

  return (
    <div className="bg-[#FFFBF7] pt-20 pb-28 sm:pt-24 sm:pb-24">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {!isQrFocused && (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#7C1835]/15 bg-[#FFF0E5] px-3.5 py-1 text-xs font-semibold text-[#7C1835]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Instant Mobile &amp; Table Ordering</span>
          </div>
        )}
        <TableBanner />
      </div>

      <MenuSection
        compactHeader={isQrFocused}
        headingTitle="Explore Our Kitchen &amp; Roastery"
        headingSubtitle="Tap any dish to customize size, toppings, or kitchen notes—and order straight to your table."
      />

      {/* Sticky One-Handed Mobile Bar */}
      {itemCount > 0 ? (
        <div className="fixed inset-x-4 bottom-20 z-40 md:hidden">
          <div className="flex items-center justify-between gap-3 rounded-full bg-[#7C1835] px-4 py-3 text-[#FFFBF7] shadow-burgundy">
            <button
              type="button"
              onClick={openCart}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFBF7]/15">
                <ShoppingBag className="h-4 w-4 text-[#F6D398]" />
              </span>
              <div>
                <p className="text-xs font-bold">
                  {itemCount} {itemCount === 1 ? "Item" : "Items"}
                </p>
                <p className="text-[11px] text-[#FFF0E5]/85">
                  {formatPrice(total)}
                </p>
              </div>
            </button>

            {isDineInSession ? (
              <button
                type="button"
                disabled={placingOrder}
                onClick={() => placeDineInOrder()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F6D398] px-4 py-2 text-xs font-bold text-[#362019] cursor-pointer"
              >
                <ChefHat className="h-3.5 w-3.5" />
                {placingOrder
                  ? "Sending..."
                  : waiterMode
                    ? "Send Waiter Order"
                    : "Place Order"}
              </button>
            ) : (
              <Link
                href="/checkout"
                className="rounded-full bg-[#F6D398] px-4 py-2 text-xs font-bold text-[#362019]"
              >
                Checkout
              </Link>
            )}
          </div>
        </div>
      ) : (
        isDineInSession &&
        sessionOrderCount > 0 &&
        activeSession && (
          <div className="fixed inset-x-4 bottom-20 z-40 md:hidden">
            <Link
              href={`/billing?session=${encodeURIComponent(activeSession.id)}`}
              className="flex items-center justify-between gap-3 rounded-full bg-[#362019] px-5 py-3 text-[#FFFBF7] shadow-editorial"
            >
              <div className="text-xs">
                <p className="font-bold text-[#F6D398]">
                  {sessionOrderCount} Order(s) •{" "}
                  {formatPrice(sessionBill?.totalPayable ?? 0)}
                </p>
                <p className="text-[10px] text-[#FFF0E5]/80">
                  Table {tableNumber} Running Bill
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F6D398] px-3.5 py-1.5 text-xs font-bold text-[#362019]">
                <Receipt className="h-3.5 w-3.5" />
                Pay Bill
              </span>
            </Link>
          </div>
        )
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 text-sm text-[#6E5248]">
          Loading Brew &amp; Bite menu...
        </div>
      }
    >
      <MenuPageContent />
    </Suspense>
  );
}
