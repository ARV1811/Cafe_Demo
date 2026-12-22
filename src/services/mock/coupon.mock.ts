import { cafeRepository } from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import { formatPrice } from "@/lib/formatters";
import {
  ApiResponse,
  Coupon,
  CouponValidationResult,
  Offer,
} from "@/types";
import { simulateNetworkDelay } from "./mockDelay";

export async function mockValidateCoupon(
  code: string,
  subtotal: number
): Promise<ApiResponse<CouponValidationResult>> {
  await simulateNetworkDelay(200);

  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return {
      success: true,
      data: {
        valid: false,
        discountAmount: 0,
        message: "Please enter a promo code.",
      },
    };
  }

  const snapshot = cafeRepository.getSnapshot();
  const coupon = snapshot.coupons.find(
    (c) => c.code.toUpperCase() === normalized && c.isActive
  );
  if (!coupon) {
    return {
      success: true,
      data: {
        valid: false,
        discountAmount: 0,
        message: `Coupon "${normalized}" is invalid or inactive.`,
      },
    };
  }

  if (subtotal < coupon.minOrderAmount) {
    return {
      success: true,
      data: {
        valid: false,
        discountAmount: 0,
        message: `Add ${formatPrice(coupon.minOrderAmount - subtotal)} more to unlock ${coupon.code}.`,
      },
    };
  }

  let discountAmount = 0;
  if (coupon.discountType === "percentage") {
    discountAmount = (subtotal * coupon.discountValue) / 100;
    if (coupon.maxDiscountAmount) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  discountAmount = Math.min(Number(discountAmount.toFixed(2)), subtotal);

  return {
    success: true,
    data: {
      valid: true,
      coupon,
      discountAmount,
      message: `${coupon.title} applied (-${formatPrice(discountAmount)})`,
    },
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockGetActiveOffers(
  includeInactive = false
): Promise<ApiResponse<Offer[]>> {
  await simulateNetworkDelay(140);
  const snapshot = cafeRepository.getSnapshot();
  const offers = includeInactive
    ? snapshot.offers
    : snapshot.offers.filter((o) => o.isActive !== false);
  return {
    success: true,
    data: offers,
    meta: { timestamp: new Date().toISOString(), total: offers.length },
  };
}

export async function mockCreateOffer(
  data: Omit<Offer, "id">
): Promise<ApiResponse<Offer>> {
  await simulateNetworkDelay(220);

  const id = `offer_${Date.now().toString(36)}`;
  const newOffer: Offer = { ...data, id, isActive: data.isActive ?? true };
  const normalizedCode = data.couponCode.trim().toUpperCase();

  const matchingCoupon: Coupon = {
    id: `cpn_${id}`,
    code: normalizedCode,
    title: data.title,
    description: data.description,
    discountType: data.discountType ?? "percentage",
    discountValue: data.discountValue ?? 10,
    minOrderAmount: data.minOrderAmount ?? 0,
    maxDiscountAmount: data.maxDiscountAmount,
    offerKind: data.offerKind,
    startDate: data.startDate,
    expiryDate: data.expiryDate,
    usageLimit: data.usageLimit,
    usedCount: data.usedCount ?? 0,
    isActive: newOffer.isActive ?? true,
  };

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    offers: [newOffer, ...prev.offers],
    coupons: [
      matchingCoupon,
      ...prev.coupons.filter((c) => c.code !== normalizedCode),
    ],
  }));

  return {
    success: true,
    data: newOffer,
    message: "Offer & coupon created.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateOffer(
  id: string,
  data: Partial<Offer>
): Promise<ApiResponse<Offer>> {
  await simulateNetworkDelay(200);

  let updated: Offer | null = null;
  cafeRepository.updateSnapshot((prev) => {
    const nextOffers = prev.offers.map((offer) => {
      if (offer.id !== id) return offer;
      updated = { ...offer, ...data };
      return updated;
    });

    const nextCoupons = prev.coupons.map((cpn) => {
      if (!updated) return cpn;
      if (
        cpn.code === updated.couponCode ||
        cpn.id === `cpn_${id}`
      ) {
        return {
          ...cpn,
          code: updated.couponCode,
          title: updated.title,
          description: updated.description,
          discountType: updated.discountType ?? cpn.discountType,
          discountValue: updated.discountValue ?? cpn.discountValue,
          minOrderAmount: updated.minOrderAmount ?? cpn.minOrderAmount,
          maxDiscountAmount: updated.maxDiscountAmount ?? cpn.maxDiscountAmount,
          startDate: updated.startDate ?? cpn.startDate,
          expiryDate: updated.expiryDate ?? cpn.expiryDate,
          usageLimit: updated.usageLimit ?? cpn.usageLimit,
          isActive: updated.isActive ?? cpn.isActive,
        };
      }
      return cpn;
    });

    return {
      ...prev,
      offers: nextOffers,
      coupons: nextCoupons,
    };
  });

  if (!updated) {
    throw new ServiceError({
      code: "OFFER_NOT_FOUND",
      message: "Offer not found.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: updated,
    message: "Offer updated.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockDeleteOffer(
  id: string
): Promise<ApiResponse<{ deletedId: string }>> {
  await simulateNetworkDelay(180);

  cafeRepository.updateSnapshot((prev) => {
    const target = prev.offers.find((o) => o.id === id);
    return {
      ...prev,
      offers: prev.offers.filter((o) => o.id !== id),
      coupons: target
        ? prev.coupons.filter((c) => c.code !== target.couponCode)
        : prev.coupons,
    };
  });

  return {
    success: true,
    data: { deletedId: id },
    message: "Offer deleted.",
    meta: { timestamp: new Date().toISOString() },
  };
}
