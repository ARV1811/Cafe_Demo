"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageCircle,
  QrCode,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { useOrderTracking } from "@/features/ordering/useOrderTracking";
import { OrderTrackingTimeline } from "@/components/order-tracking/OrderTrackingTimeline";
import { OrderPrepGames } from "@/components/order-tracking/OrderPrepGames";
import { Button, ErrorState } from "@/components/ui";
import { formatPrice } from "@/lib/formatters";
import { buildWhatsAppBillUrl } from "@/lib/whatsapp";
import { useReducedMotionSafe } from "@/hooks";

export default function OrderConfirmationPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? "";
  const { order, loading, error, refreshStatus } = useOrderTracking(orderId);
  const { shouldReduceMotion } = useReducedMotionSafe();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-24 text-center text-sm text-[#6E5248]">
        Fetching your Brew &amp; Bite order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-32 pb-24">
        <ErrorState
          title="Order not found"
          message={error || "We could not locate that order."}
        />
        <div className="mt-6 text-center">
          <Link href="/menu">
            <Button variant="primary">Back to Menu</Button>
          </Link>
        </div>
      </div>
    );
  }

  const whatsappUrl = buildWhatsAppBillUrl(order);

  return (
    <div className="min-h-[85vh] bg-[#FFF0E5]/55 pt-28 pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Order More Dishes
        </Link>

        {/* Order Success & Payment Confirmation Banner */}
        <motion.div
          initial={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 16 }
          }
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-[#7C1835]/15 bg-[#7C1835] p-6 text-[#FFFBF7] shadow-editorial sm:p-9"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FFFBF7]/15 px-3.5 py-1 text-xs font-semibold text-[#F6D398]">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {order.paymentStatus === "paid"
                    ? "Payment Successful & Order Confirmed"
                    : "Order Confirmed"}
                </span>
              </div>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">
                Thank you{order.customer.name && order.customer.name !== "Guest" ? `, ${order.customer.name}` : ""}!
              </h1>
              <p className="text-sm text-[#FFF0E5]/85">
                Order <strong className="text-[#F6D398]">#{order.orderNumber}</strong>{" "}
                is in our kitchen. Your digital bill has been prepared for WhatsApp{" "}
                <strong className="text-[#F6D398]">{order.customer.phone}</strong>.
              </p>

              <div className="pt-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share / View Bill on WhatsApp ({order.customer.phone})
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {order.tableNumber && (
                <div className="rounded-2xl bg-white/12 px-4 py-3 text-center backdrop-blur-xs">
                  <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#F6D398]">
                    <QrCode className="h-3 w-3" />
                    Table
                  </p>
                  <p className="font-display text-2xl font-bold">
                    {order.tableNumber}
                  </p>
                </div>
              )}

              <div className="rounded-2xl bg-white/12 px-4 py-3 text-center backdrop-blur-xs">
                <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#F6D398]">
                  <Clock className="h-3 w-3" />
                  Est. Prep
                </p>
                <p className="font-display text-2xl font-bold">
                  {order.estimatedPrepMinutes}m
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Tracking Timeline + Wait-Time Mini-Games */}
          <div className="space-y-8 lg:col-span-7">
            <OrderTrackingTimeline
              timeline={order.timeline}
              currentStatus={order.status}
              onSimulateNext={(next) => refreshStatus(next)}
            />

            <OrderPrepGames status={order.status} />
          </div>

          {/* Right Column: Digital Receipt & WhatsApp Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between border-b border-[#362019]/10 pb-3">
                <h3 className="font-display text-xl font-bold text-[#362019]">
                  Digital Bill Summary
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase text-[#7C1835]">
                  <UtensilsCrossed className="h-3.5 w-3.5" />
                  {order.diningMode.replace("_", " ")}
                </span>
              </div>

              <div className="rounded-2xl border border-emerald-700/15 bg-emerald-50/70 p-3 text-xs text-emerald-950 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <MessageCircle className="h-4 w-4 text-emerald-700" />
                  WhatsApp: {order.customer.phone}
                </span>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline text-emerald-800"
                >
                  Open Bill
                </a>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.menuItemId}-${idx}`}
                    className="flex items-start justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#362019]">
                        {item.quantity}x {item.name}
                      </p>
                      {item.customization.selectedSize && (
                        <p className="text-xs text-[#6E5248]">
                          {item.customization.selectedSize.label}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-[#362019]">
                      {formatPrice(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#362019]/10 pt-3 space-y-1.5 text-xs text-[#6E5248]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Promo ({order.couponCode})</span>
                    <span>-{formatPrice(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span>{formatPrice(order.taxAmount)}</span>
                </div>
                {order.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery</span>
                    <span>{formatPrice(order.deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#362019]/10 font-display text-base font-bold text-[#362019]">
                  <span>Total ({order.paymentMethod.toUpperCase()})</span>
                  <span className="text-[#7C1835]">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </div>

              {order.orderInstructions && (
                <div className="rounded-2xl bg-[#FFF0E5] p-3 text-xs text-[#6E5248]">
                  <span className="font-semibold text-[#362019]">Note: </span>
                  {order.orderInstructions}
                </div>
              )}

              <div className="flex items-center gap-2 rounded-2xl border border-[#F6D398] bg-[#F6D398]/25 p-3 text-xs text-[#362019]">
                <Sparkles className="h-4 w-4 shrink-0 text-[#7C1835]" />
                <span>
                  Statuses update automatically every few seconds while you play mini-games!
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
