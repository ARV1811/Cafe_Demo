"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CartSummary } from "@/components/cart/CartSummary";
import { CouponBox } from "@/components/cart/CouponBox";
import { TableBanner } from "@/components/qr-order/TableBanner";
import { EmptyState } from "@/components/ui";
import { formatPrice } from "@/lib/formatters";

function CheckoutContent() {
  const items = useCartStore((s) => s.items);

  return (
    <div className="min-h-[80vh] bg-[#FFF0E5]/45 pt-24 pb-24 sm:pt-28">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Add More Dishes
        </Link>

        <h1 className="mt-2 mb-6 font-display text-3xl font-bold text-[#362019] sm:text-4xl">
          Checkout &amp;{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Confirm Order
          </span>
        </h1>

        <TableBanner />

        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title="Nothing to check out yet"
            description="Browse the Brew & Bite menu and add your favorite dishes before checking out."
            actionLabel="Go to Menu"
            onAction={() => {
              window.location.href = "/menu";
            }}
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <CheckoutForm />
            </div>

            <aside className="lg:col-span-5">
              <div className="sticky top-24 space-y-5 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial">
                <h2 className="font-display text-xl font-bold text-[#362019]">
                  Order Summary
                </h2>

                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.cartItemKey}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#FFF0E5]">
                          <Image
                            src={item.menuItem.image}
                            alt={item.menuItem.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#362019]">
                            {item.quantity}x {item.menuItem.name}
                          </p>
                          {item.customization.selectedSize && (
                            <p className="truncate text-[11px] text-[#6E5248]">
                              {item.customization.selectedSize.label}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#7C1835]">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <CouponBox />
                <CartSummary />
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="pt-28 px-6">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
