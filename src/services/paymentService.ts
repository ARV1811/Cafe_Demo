import { ApiResponse, PaymentAttempt, PaymentMethod } from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import {
  mockGetPaymentStatus,
  mockInitiatePayment,
} from "./mock/diningSession.mock";

export const paymentService = {
  async initiatePayment(
    sessionId: string,
    amount: number,
    options?: {
      method?: PaymentMethod;
      customerName?: string;
      customerPhone?: string;
      simulateFailure?: boolean;
    }
  ): Promise<ApiResponse<PaymentAttempt>> {
    if (apiConfig.useMock) {
      return mockInitiatePayment(sessionId, amount, options);
    }
    return apiRequest<PaymentAttempt>("/payments/initiate", {
      method: "POST",
      body: JSON.stringify({ sessionId, amount, ...options }),
    });
  },

  async getPaymentStatus(
    paymentId: string
  ): Promise<ApiResponse<PaymentAttempt>> {
    if (apiConfig.useMock) {
      return mockGetPaymentStatus(paymentId);
    }
    return apiRequest<PaymentAttempt>(
      `/payments/${encodeURIComponent(paymentId)}`
    );
  },
};
