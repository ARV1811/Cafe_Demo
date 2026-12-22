import { ApiResponse, Offer } from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import {
  mockCreateOffer,
  mockDeleteOffer,
  mockGetActiveOffers,
  mockUpdateOffer,
} from "./mock/coupon.mock";

export const offerService = {
  async getOffers(includeInactive = true): Promise<ApiResponse<Offer[]>> {
    if (apiConfig.useMock) {
      return mockGetActiveOffers(includeInactive);
    }
    return apiRequest<Offer[]>(API_ENDPOINTS.OFFERS);
  },

  async createOffer(data: Omit<Offer, "id">): Promise<ApiResponse<Offer>> {
    if (apiConfig.useMock) {
      return mockCreateOffer(data);
    }
    return apiRequest<Offer>(API_ENDPOINTS.OFFERS, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateOffer(
    id: string,
    data: Partial<Offer>
  ): Promise<ApiResponse<Offer>> {
    if (apiConfig.useMock) {
      return mockUpdateOffer(id, data);
    }
    return apiRequest<Offer>(API_ENDPOINTS.OFFER_BY_ID(id), {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteOffer(
    id: string
  ): Promise<ApiResponse<{ deletedId: string }>> {
    if (apiConfig.useMock) {
      return mockDeleteOffer(id);
    }
    return apiRequest<{ deletedId: string }>(API_ENDPOINTS.OFFER_BY_ID(id), {
      method: "DELETE",
    });
  },
};
