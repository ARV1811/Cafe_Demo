import { ConsolidatedBill, Order, PaymentAttempt } from "@/types";
import { formatPrice } from "./formatters";

/**
 * Strips non-digit characters to produce a WhatsApp-compatible phone string.
 * Assumes 10-digit numbers without country code default to +91 (or preserves existing country code).
 */
export function normalizeWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppBillText(order: Order): string {
  const lines: string[] = [
    `*Brew & Bite Cafe — Official Digital Bill*`,
    `_"Good Food. Good Mood."_`,
    ``,
    `*Order:* #${order.orderNumber}`,
    `*Guest:* ${order.customer.name || "Guest"}`,
    `*Service:* ${
      order.tableNumber
        ? `Table ${order.tableNumber} (Dine-In)`
        : order.diningMode.replace("_", " ").toUpperCase()
    }`,
    `*Payment:* ${order.paymentMethod.toUpperCase()} (${
      order.paymentStatus === "paid" ? "PAID" : "CONFIRMED"
    })`,
    ``,
    `*Items Ordered:*`,
    ...order.items.map(
      (item) =>
        `• ${item.quantity}x ${item.name} — ${formatPrice(item.lineTotal)}`
    ),
    ``,
    `Subtotal: ${formatPrice(order.subtotal)}`,
  ];

  if (order.discountAmount > 0) {
    lines.push(
      `Promo (${order.couponCode ?? "DISCOUNT"}): -${formatPrice(
        order.discountAmount
      )}`
    );
  }

  lines.push(`Tax: ${formatPrice(order.taxAmount)}`);

  if (order.deliveryFee > 0) {
    lines.push(`Delivery: ${formatPrice(order.deliveryFee)}`);
  }

  lines.push(`*Total Paid: ${formatPrice(order.totalAmount)}*`);
  lines.push(``);
  lines.push(`Estimated Prep Time: ~${order.estimatedPrepMinutes} mins`);
  lines.push(`Thank you for dining with Brew & Bite Cafe!`);

  return lines.join("\n");
}

export function buildWhatsAppBillUrl(order: Order): string {
  const phoneDigits = normalizeWhatsAppDigits(order.customer.phone);
  const text = encodeURIComponent(buildWhatsAppBillText(order));
  return `https://wa.me/${phoneDigits}?text=${text}`;
}

export function buildConsolidatedWhatsAppBillText(
  bill: ConsolidatedBill,
  payment?: PaymentAttempt | null,
  overrideGuestName?: string,
  receiptUrl?: string
): string {
  const lines: string[] = [
    `*Brew & Bite Cafe — Consolidated Table Bill*`,
    `_"Good Food. Good Mood."_`,
    ``,
    `*Table:* ${bill.session.tableNumber}`,
    `*Session:* #${bill.session.sessionCode}`,
    `*Guest:* ${
      overrideGuestName?.trim() ||
      payment?.customerName ||
      bill.session.guestName ||
      "Guest"
    }`,
    payment
      ? `*Payment Ref:* ${payment.referenceCode} (${payment.method.toUpperCase()} • VERIFIED)`
      : `*Status:* ${bill.session.status.toUpperCase()}`,
    ``,
    `*Orders Included (${bill.orderCount}):*`,
  ];

  bill.orders.forEach((order) => {
    lines.push(`--- Order #${order.orderNumber} ---`);
    order.items.forEach((it) => {
      lines.push(`• ${it.quantity}x ${it.name} — ${formatPrice(it.lineTotal)}`);
    });
  });

  lines.push(``);
  lines.push(`Subtotal: ${formatPrice(bill.subtotal)}`);
  if (bill.discountAmount > 0) {
    lines.push(`Discounts: -${formatPrice(bill.discountAmount)}`);
  }
  lines.push(`Cafe GST: ${formatPrice(bill.taxAmount)}`);
  if (bill.serviceCharge > 0) {
    lines.push(`Service Charge: ${formatPrice(bill.serviceCharge)}`);
  }
  lines.push(`*Total Paid: ${formatPrice(bill.totalPayable)}*`);
  if (receiptUrl) {
    lines.push(``);
    lines.push(`Official Receipt: ${receiptUrl}`);
  }
  lines.push(``);
  lines.push(`Thank you for dining with Brew & Bite Cafe!`);

  return lines.join("\n");
}

export function buildConsolidatedWhatsAppBillUrl(
  bill: ConsolidatedBill,
  payment?: PaymentAttempt | null,
  overridePhone?: string,
  overrideGuestName?: string,
  receiptUrl?: string
): string {
  const phone =
    overridePhone ||
    payment?.customerPhone ||
    bill.session.guestPhone ||
    "";
  const phoneDigits = normalizeWhatsAppDigits(phone);
  const text = buildConsolidatedWhatsAppBillText(
    bill,
    payment,
    overrideGuestName,
    receiptUrl
  );

  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}
