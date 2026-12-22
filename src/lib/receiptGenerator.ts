import { ConsolidatedBill, PaymentAttempt } from "@/types";
import { formatPrice, formatTimeAgoOrClock } from "./formatters";
import {
  buildConsolidatedWhatsAppBillText,
  buildConsolidatedWhatsAppBillUrl,
} from "./whatsapp";

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Renders a crisp high-DPI PNG receipt image on an HTML5 canvas so guests
 * can preview, download, print, or share both the receipt image and bill text.
 */
export async function generateConsolidatedReceiptBlob(
  bill: ConsolidatedBill,
  payment?: PaymentAttempt | null,
  overrideGuestName?: string,
  overridePhone?: string
): Promise<Blob> {
  const width = 760;
  const padX = 48;
  const contentWidth = width - padX * 2;

  // Pre-measure height dynamically
  const itemLinesCount = bill.orders.reduce(
    (sum, ord) => sum + ord.items.length + 1,
    0
  );
  const extraRows =
    (bill.discountAmount > 0 ? 1 : 0) + (bill.serviceCharge > 0 ? 1 : 0);
  const estimatedHeight = Math.max(
    720,
    510 + itemLinesCount * 36 + extraRows * 30
  );

  const canvas = document.createElement("canvas");
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = estimatedHeight * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is not available.");
  }

  ctx.scale(scale, scale);

  // Outer warm cream paper
  ctx.fillStyle = "#FFFBF7";
  ctx.fillRect(0, 0, width, estimatedHeight);

  // Subtle paper border
  ctx.strokeStyle = "rgba(54, 32, 25, 0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, width - 28, estimatedHeight - 28);

  // Burgundy Header Band
  ctx.fillStyle = "#7C1835";
  ctx.fillRect(14, 14, width - 28, 134);

  ctx.fillStyle = "#FFFBF7";
  ctx.font = "bold 32px Georgia, serif";
  ctx.fillText("Brew & Bite Cafe", padX, 68);

  ctx.fillStyle = "#F6D398";
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText('"Good Food. Good Mood." — Official Receipt', padX, 98);

  ctx.fillStyle = "rgba(255, 240, 229, 0.85)";
  ctx.font = "600 13px sans-serif";
  ctx.fillText(
    `Issued ${new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })} • ${formatTimeAgoOrClock(new Date().toISOString())}`,
    padX,
    126
  );

  // PAID stamp badge on header right
  const isPaid =
    Boolean(payment?.status === "verified") ||
    bill.session.status === "paid" ||
    bill.session.status === "closed";
  ctx.fillStyle = isPaid ? "#10B981" : "#F6A078";
  ctx.beginPath();
  ctx.roundRect(width - padX - 138, 48, 138, 40, 20);
  ctx.fill();
  ctx.fillStyle = isPaid ? "#FFFFFF" : "#362019";
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(isPaid ? "PAID • VERIFIED" : "OPEN TAB", width - padX - 69, 73);
  ctx.textAlign = "left";

  let y = 186;

  // Session & Guest metadata box
  const guestName =
    overrideGuestName?.trim() ||
    payment?.customerName ||
    bill.session.guestName ||
    "Guest";
  const guestPhone =
    overridePhone?.trim() ||
    payment?.customerPhone ||
    bill.session.guestPhone ||
    "—";

  ctx.fillStyle = "#FFF0E5";
  ctx.beginPath();
  ctx.roundRect(padX, y - 24, contentWidth, 118, 16);
  ctx.fill();

  ctx.fillStyle = "#6E5248";
  ctx.font = "600 13px sans-serif";
  ctx.fillText("TABLE / SESSION", padX + 20, y);
  ctx.fillText("GUEST", padX + 350, y);

  y += 24;
  ctx.fillStyle = "#362019";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(
    `Table ${bill.session.tableNumber} • #${bill.session.sessionCode}`,
    padX + 20,
    y
  );
  ctx.fillText(guestName.slice(0, 24), padX + 350, y);

  y += 26;
  ctx.fillStyle = "#6E5248";
  ctx.font = "500 14px sans-serif";
  ctx.fillText(
    payment
      ? `Ref: ${payment.referenceCode} (${payment.method.toUpperCase()})`
      : `Orders: ${bill.orderCount} (${bill.totalItemsCount} items)`,
    padX + 20,
    y
  );
  ctx.fillText(`WhatsApp: ${guestPhone}`, padX + 350, y);

  y += 58;

  // Divider
  const drawDashedLine = (lineY: number) => {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(54, 32, 25, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, lineY);
    ctx.lineTo(width - padX, lineY);
    ctx.stroke();
    ctx.restore();
  };

  drawDashedLine(y);
  y += 30;

  // Itemized Orders
  for (const order of bill.orders) {
    ctx.fillStyle = "#7C1835";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(
      `ORDER #${order.orderNumber} (${formatTimeAgoOrClock(order.createdAt)})`,
      padX,
      y
    );
    y += 26;

    for (const item of order.items) {
      const label = `${item.quantity}x ${item.name}`;
      ctx.font = "500 16px sans-serif";
      ctx.fillStyle = "#362019";
      const wrapped = wrapText(ctx, label, contentWidth - 130);
      wrapped.forEach((line, idx) => {
        ctx.fillText(line, padX + 8, y);
        if (idx === 0) {
          ctx.textAlign = "right";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText(formatPrice(item.lineTotal), width - padX, y);
          ctx.textAlign = "left";
          ctx.font = "500 16px sans-serif";
        }
        y += 24;
      });
      y += 4;
    }
    y += 10;
  }

  drawDashedLine(y);
  y += 32;

  // Totals Breakdown
  const drawSummaryRow = (
    label: string,
    value: string,
    highlight = false
  ) => {
    ctx.fillStyle = highlight ? "#7C1835" : "#6E5248";
    ctx.font = highlight ? "bold 22px sans-serif" : "500 16px sans-serif";
    ctx.fillText(label, padX, y);
    ctx.textAlign = "right";
    ctx.fillStyle = highlight ? "#7C1835" : "#362019";
    ctx.fillText(value, width - padX, y);
    ctx.textAlign = "left";
    y += highlight ? 36 : 28;
  };

  drawSummaryRow("Subtotal", formatPrice(bill.subtotal));
  if (bill.discountAmount > 0) {
    drawSummaryRow("Discounts", `-${formatPrice(bill.discountAmount)}`);
  }
  drawSummaryRow("Cafe GST (5%)", formatPrice(bill.taxAmount));
  if (bill.serviceCharge > 0) {
    drawSummaryRow("Service Charge (5%)", formatPrice(bill.serviceCharge));
  }

  y += 6;
  drawDashedLine(y - 12);
  y += 16;
  drawSummaryRow(
    isPaid ? "TOTAL PAID" : "TOTAL PAYABLE",
    formatPrice(bill.totalPayable),
    true
  );

  // Footer
  ctx.fillStyle = "#6E5248";
  ctx.font = "italic 14px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "Thank you for dining with Brew & Bite Cafe!",
    width / 2,
    estimatedHeight - 40
  );
  ctx.textAlign = "left";

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to render receipt PNG."));
    }, "image/png");
  });
}

export async function downloadConsolidatedReceiptPng(
  bill: ConsolidatedBill,
  payment?: PaymentAttempt | null,
  overrideGuestName?: string,
  overridePhone?: string
): Promise<string> {
  const blob = await generateConsolidatedReceiptBlob(
    bill,
    payment,
    overrideGuestName,
    overridePhone
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `brew-bite-receipt-${bill.session.sessionCode}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return url;
}

export function printConsolidatedReceipt(
  bill: ConsolidatedBill,
  payment?: PaymentAttempt | null,
  overrideGuestName?: string,
  overridePhone?: string
): void {
  const guestName =
    overrideGuestName?.trim() ||
    payment?.customerName ||
    bill.session.guestName ||
    "Guest";
  const guestPhone =
    overridePhone?.trim() ||
    payment?.customerPhone ||
    bill.session.guestPhone ||
    "—";
  const isPaid =
    Boolean(payment?.status === "verified") ||
    bill.session.status === "paid" ||
    bill.session.status === "closed";

  const ordersHtml = bill.orders
    .map(
      (order) => `
      <div class="order-block">
        <div class="order-head">Order #${order.orderNumber} <span>${formatTimeAgoOrClock(order.createdAt)}</span></div>
        ${order.items
          .map(
            (it) =>
              `<div class="row"><span>${it.quantity}× ${it.name}</span><span>${formatPrice(it.lineTotal)}</span></div>`
          )
          .join("")}
      </div>`
    )
    .join("");

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Brew & Bite Receipt - #${bill.session.sessionCode}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #362019; margin: 0; padding: 24px; background: #FFFBF7; }
  .sheet { max-width: 420px; margin: 0 auto; border: 1px solid #d9c8bd; border-radius: 16px; overflow: hidden; background: #fff; }
  .head { background: #7C1835; color: #FFFBF7; padding: 20px; }
  .head h1 { margin: 0; font-size: 22px; }
  .head p { margin: 4px 0 0; font-size: 12px; color: #F6D398; }
  .badge { display: inline-block; margin-top: 10px; background: ${isPaid ? "#10B981" : "#F6A078"}; color: ${isPaid ? "#fff" : "#362019"}; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
  .body { padding: 18px 20px; font-size: 13px; }
  .meta { background: #FFF0E5; padding: 12px; border-radius: 10px; margin-bottom: 14px; font-size: 12px; line-height: 1.5; }
  .order-block { margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px dashed #d9c8bd; }
  .order-head { font-weight: 700; color: #7C1835; font-size: 12px; display: flex; justify-content: space-between; margin-bottom: 6px; }
  .row { display: flex; justify-content: space-between; margin: 4px 0; }
  .total { font-size: 17px; font-weight: 800; color: #7C1835; border-top: 2px solid #7C1835; padding-top: 10px; margin-top: 10px; }
  .foot { text-align: center; font-size: 12px; color: #6E5248; padding: 14px 20px 20px; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <h1>Brew &amp; Bite Cafe</h1>
      <p>"Good Food. Good Mood." • Official Digital Receipt</p>
      <span class="badge">${isPaid ? "PAID • VERIFIED" : "OPEN TAB"}</span>
    </div>
    <div class="body">
      <div class="meta">
        <div><strong>Table:</strong> ${bill.session.tableNumber} • <strong>Session:</strong> #${bill.session.sessionCode}</div>
        <div><strong>Guest:</strong> ${guestName} (${guestPhone})</div>
        ${payment ? `<div><strong>Payment Ref:</strong> ${payment.referenceCode} (${payment.method.toUpperCase()})</div>` : ""}
      </div>
      ${ordersHtml}
      <div class="row"><span>Subtotal</span><span>${formatPrice(bill.subtotal)}</span></div>
      ${bill.discountAmount > 0 ? `<div class="row"><span>Discounts</span><span>-${formatPrice(bill.discountAmount)}</span></div>` : ""}
      <div class="row"><span>Cafe GST (5%)</span><span>${formatPrice(bill.taxAmount)}</span></div>
      ${bill.serviceCharge > 0 ? `<div class="row"><span>Service Charge (5%)</span><span>${formatPrice(bill.serviceCharge)}</span></div>` : ""}
      <div class="row total"><span>${isPaid ? "Total Paid" : "Total Payable"}</span><span>${formatPrice(bill.totalPayable)}</span></div>
    </div>
    <div class="foot">Thank you for dining with Brew &amp; Bite Cafe!</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=520,height=740");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

/**
 * Shares BOTH the visual PNG Receipt file AND the full text bill summary.
 * Uses native Web Share API (files + text) on supported mobile browsers so
 * WhatsApp receives both the receipt image and text; falls back cleanly on
 * desktop by downloading the PNG receipt and opening WhatsApp with the text + link.
 */
export async function shareReceiptAndText(
  bill: ConsolidatedBill,
  payment?: PaymentAttempt | null,
  overrideGuestName?: string,
  overridePhone?: string
): Promise<"native_shared" | "whatsapp_and_download"> {
  const receiptUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/billing?session=${encodeURIComponent(bill.session.id)}`
      : undefined;

  const text = buildConsolidatedWhatsAppBillText(
    bill,
    payment,
    overrideGuestName,
    receiptUrl
  );

  const blob = await generateConsolidatedReceiptBlob(
    bill,
    payment,
    overrideGuestName,
    overridePhone
  );
  const file = new File(
    [blob],
    `brew-bite-receipt-${bill.session.sessionCode}.png`,
    { type: "image/png" }
  );

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title: `Brew & Bite Receipt #${bill.session.sessionCode}`,
      text,
      files: [file],
    });
    return "native_shared";
  }

  // Fallback for desktop browsers: download PNG + copy image if supported + open WhatsApp text
  const dlUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = dlUrl;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof ClipboardItem !== "undefined"
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
    } catch {
      // Clipboard image permission may be declined; PNG download still succeeded
    }
  }

  const waUrl = buildConsolidatedWhatsAppBillUrl(
    bill,
    payment,
    overridePhone,
    overrideGuestName,
    receiptUrl
  );
  if (typeof window !== "undefined") {
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }
  return "whatsapp_and_download";
}
