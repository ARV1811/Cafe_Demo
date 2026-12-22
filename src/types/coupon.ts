export type DiscountType = "percentage" | "flat";

export type OfferKind =
  | "percentage"
  | "fixed"
  | "first_order"
  | "combo"
  | "bogo"
  | "time_limited";

export interface Coupon {
  id?: string;
  code: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  offerKind?: OfferKind;
  startDate?: string;
  expiryDate?: string;
  usageLimit?: number;
  usedCount?: number;
  isActive: boolean;
}

export interface Offer {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  couponCode: string;
  discountType?: DiscountType;
  discountValue?: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  offerKind?: OfferKind;
  startDate?: string;
  expiryDate?: string;
  usageLimit?: number;
  usedCount?: number;
  validUntil: string;
  highlightTag: string;
  image: string;
  accentTone: "burgundy" | "peach" | "golden";
  isActive?: boolean;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: Coupon;
  discountAmount: number;
  message: string;
}
