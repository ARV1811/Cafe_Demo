import { ApiResponse, CouponValidationResult, Offer } from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import { mockGetActiveOffers, mockValidateCoupon } from "./mock/coupon.mock";

export const couponService = {
  async validateCoupon(
    code: string,
    subtotal: number
  ): Promise<ApiResponse<CouponValidationResult>> {
    if (apiConfig.useMock) {
      return mockValidateCoupon(code, subtotal);
    }
    return apiRequest<CouponValidationResult>(API_ENDPOINTS.COUPONS_VALIDATE, {
      method: "POST",
      body: JSON.stringify({ code, subtotal }),
    });
  },

  async getActiveOffers(): Promise<ApiResponse<Offer[]>> {
    if (apiConfig.useMock) {
      return mockGetActiveOffers();
    }
    return apiRequest<Offer[]>(API_ENDPOINTS.OFFERS);
  },
};
