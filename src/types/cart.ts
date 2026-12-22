import { MenuItem, MenuItemAddon, MenuItemSize } from "./menu";

export interface CartItemCustomization {
  selectedSize?: MenuItemSize;
  selectedAddons: MenuItemAddon[];
  specialNote?: string;
}

export interface CartItem {
  cartItemKey: string;
  menuItem: MenuItem;
  quantity: number;
  customization: CartItemCustomization;
  unitPrice: number;
  lineTotal: number;
}

export interface CartTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
}
