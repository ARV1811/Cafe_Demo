"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { orderService } from "@/services";
import { useCartStore, useOrderStore, useUIStore } from "@/store";
import { CheckoutFormValues } from "@/lib/validation";
import { buildWhatsAppBillUrl } from "@/lib/whatsapp";
import { useCartTotals } from "@/features/cart/useCartTotals";

export type PaymentStage = "idle" | "processing_payment" | "payment_success";

export function useOrderSubmission() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [paymentStage, setPaymentStage] = useState<PaymentStage>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const items = useCartStore((s) => s.items);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const clearCart = useCartStore((s) => s.clearCart);
  const totals = useCartTotals();
  const setActiveOrder = useOrderStore((s) => s.setActiveOrder);
  const pushToast = useUIStore((s) => s.pushToast);

  async function submitOrder(values: CheckoutFormValues) {
    setSubmitting(true);
    setPaymentStage("processing_payment");
    setSubmitError(null);

    try {
      const response = await orderService.createOrder({
        items: items.map((item) => ({
          menuItemId: item.menuItem.id,
          name: item.menuItem.name,
          image: item.menuItem.image,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          customization: item.customization,
        })),
        diningMode: values.diningMode,
        tableNumber:
          values.diningMode === "dine_in"
            ? values.tableNumber?.trim().toUpperCase()
            : undefined,
        customer: {
          name: values.customerName.trim(),
          phone: values.phone.trim(),
          email: values.email?.trim() || undefined,
          address: values.address?.trim() || undefined,
        },
        paymentMethod: values.paymentMethod,
        paymentStatus: values.paymentMethod === "cash" ? "pending_cash" : "paid",
        couponCode: appliedCoupon?.code,
        orderInstructions: values.orderInstructions?.trim() || undefined,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        deliveryFee: totals.deliveryFee,
        totalAmount: totals.total,
      });

      const createdOrder = response.data;
      setPaymentStage("payment_success");

      // Automatically open WhatsApp bill share to guest's mobile number
      const waUrl = buildWhatsAppBillUrl(createdOrder);
      if (typeof window !== "undefined") {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }

      setActiveOrder(createdOrder);
      clearCart();
      pushToast({
        title: `Payment Successful • Order #${createdOrder.orderNumber}`,
        description: `Digital bill shared to WhatsApp (${createdOrder.customer.phone}).`,
        tone: "success",
      });

      await new Promise((r) => setTimeout(r, 900));
      router.push(`/orders/${createdOrder.id}?paid=1`);
      return createdOrder;
    } catch (err) {
      setPaymentStage("idle");
      const message =
        err instanceof Error ? err.message : "Could not submit your order.";
      setSubmitError(message);
      return null;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    submitOrder,
    submitting,
    paymentStage,
    submitError,
  };
}
