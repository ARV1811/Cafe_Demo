import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateCartItemKey(
  menuItemId: string,
  sizeId?: string,
  addonIds: string[] = [],
  specialNote?: string
): string {
  const sortedAddons = [...addonIds].sort().join(",");
  const normalizedNote = (specialNote ?? "").trim().toLowerCase();
  return `${menuItemId}__${sizeId ?? "default"}__${sortedAddons}__${normalizedNote}`;
}
