export const CURRENCY_CONFIG = {
  locale: "en-IN",
  currency: "INR",
  symbol: "₹",
} as const;

export function formatPrice(amount: number): string {
  const hasDecimals = Math.round(Math.abs(amount % 1) * 100) !== 0;
  return new Intl.NumberFormat(CURRENCY_CONFIG.locale, {
    style: "currency",
    currency: CURRENCY_CONFIG.currency,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatTimeAgoOrClock(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
