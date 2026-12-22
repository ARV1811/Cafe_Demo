"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Receipt,
  ShoppingBag,
} from "lucide-react";
import { useCartStore, useTableStore } from "@/store";
import { useTableSession } from "@/features/table-order/useTableSession";
import { CartItemRow } from "@/components/cart/CartItemRow";
import { CouponBox } from "@/components/cart/CouponBox";
import { CartSummary } from "@/components/cart/CartSummary";
import { Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";
import { DiningMode } from "@/types";

const MODE_LABELS: Array<{ id: DiningMode; label: string }> = [
  { id: "dine_in", label: "Dine-In Table" },
  { id: "takeaway", label: "Takeaway" },
  { id: "delivery", label: "Delivery" },
];

function CartPageInner() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const diningMode = useCartStore((s) => s.diningMode);
  const setDiningMode = useCartStore((s) => s.setDiningMode);
  const clearCart = useCartStore((s) => s.clearCart);
  const tableNumber = useTableStore((s) => s.tableNumber);
  const activeSession = useTableStore((s) => s.activeSession);
  const { placeDineInOrder, placingOrder, sessionBill } = useTableSession();

  const [kitchenNote, setKitchenNote] = useState("");

  const isDineInSession = Boolean(tableNumber && diningMode === "dine_in");
  const menuHref = tableNumber
    ? `/menu?table=${encodeURIComponent(tableNumber)}`
    : "/menu";

  const handleDineInPlace = async () => {
    const order = await placeDineInOrder(kitchenNote);
    if (order) {
      setKitchenNote("");
      router.push(menuHref);
    }
  };

  return (
    <div className="min-h-[80vh] bg-[#FFFBF7] pt-24 pb-32 sm:pt-28 sm:pb-24">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href={menuHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Continue Ordering
            </Link>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#362019] sm:text-4xl">
              Your Shopping{" "}
              <span className="font-script font-normal text-[#7C1835]">
                Plate
              </span>
            </h1>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-[#6E5248] hover:text-[#7C1835] underline cursor-pointer"
            >
              Clear Current Plate
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 space-y-4">
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" />}
              title="Your current plate is empty"
              description="Add artisanal wood-fired pizzas, handmade pastas, or specialty espresso pours to place an order."
              actionLabel="Continue Ordering"
              onAction={() => router.push(menuHref)}
            />
            {isDineInSession &&
              activeSession &&
              (sessionBill?.orderCount ?? 0) > 0 && (
                <div className="text-center">
                  <Link
                    href={`/billing?session=${encodeURIComponent(activeSession.id)}`}
                  >
                    <Button variant="secondary" size="lg">
                      <Receipt className="h-4 w-4" />
                      Complete Dining &amp; Pay Bill
                    </Button>
                  </Link>
                </div>
              )}
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <CartItemRow key={item.cartItemKey} item={item} />
                ))}
              </AnimatePresence>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-3xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-6 shadow-card space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#6E5248]">
                    Service Mode
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {MODE_LABELS.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setDiningMode(mode.id)}
                        className={cn(
                          "rounded-full py-2 text-xs font-semibold transition-all cursor-pointer",
                          diningMode === mode.id
                            ? "bg-[#7C1835] text-[#FFFBF7]"
                            : "border border-[#362019]/12 bg-[#FFFBF7] text-[#362019]"
                        )}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {isDineInSession && (
                  <div>
                    <label className="text-xs font-semibold text-[#362019]">
                      Kitchen Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={kitchenNote}
                      onChange={(e) => setKitchenNote(e.target.value)}
                      placeholder="Allergies, spice level..."
                      className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
                    />
                  </div>
                )}

                <CouponBox />
                <CartSummary />

                {isDineInSession ? (
                  <div className="space-y-2.5">
                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      disabled={placingOrder}
                      onClick={handleDineInPlace}
                      className="w-full"
                    >
                      <ChefHat className="h-4 w-4" />
                      {placingOrder
                        ? "Sending to Kitchen..."
                        : "Place Order to Kitchen (Pay Later)"}
                    </Button>
                    {activeSession && (sessionBill?.orderCount ?? 0) > 0 && (
                      <Link
                        href={`/billing?session=${encodeURIComponent(activeSession.id)}`}
                        className="block"
                      >
                        <Button variant="outline" size="md" className="w-full">
                          <Receipt className="h-4 w-4" />
                          Complete Dining &amp; Pay Bill
                        </Button>
                      </Link>
                    )}
                  </div>
                ) : (
                  <Link href="/checkout" className="block">
                    <Button variant="primary" size="lg" className="w-full">
                      Proceed to Checkout
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Cart Action Bar */}
      {items.length > 0 && (
        <div className="fixed inset-x-4 bottom-20 z-40 lg:hidden">
          {isDineInSession ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={placingOrder}
              onClick={handleDineInPlace}
              className="w-full shadow-burgundy"
            >
              <ChefHat className="h-4 w-4" />
              {placingOrder
                ? "Sending to Kitchen..."
                : "Place Table Order to Kitchen"}
            </Button>
          ) : (
            <Link href="/checkout" className="block">
              <Button
                variant="primary"
                size="lg"
                className="w-full shadow-burgundy"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={<div className="pt-28 px-6">Loading cart...</div>}>
      <CartPageInner />
    </Suspense>
  );
}
