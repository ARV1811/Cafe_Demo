import {
  ApiResponse,
  ConsolidatedBill,
  CreateOrderPayload,
  DiningSession,
  Order,
} from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { cafeRepository } from "@/repositories/cafeRepository";
import { waiterService } from "./waiterService";
import {
  mockAddOrderToSession,
  mockCloseSession,
  mockCreateSession,
  mockGetActiveSession,
  mockGetAllSessions,
  mockGetConsolidatedBill,
  mockGetSessionOrders,
  mockRequestFinalBill,
} from "./mock/diningSession.mock";

export const diningSessionService = {
  async getAllSessions(): Promise<ApiResponse<DiningSession[]>> {
    if (apiConfig.useMock) {
      return mockGetAllSessions();
    }
    return apiRequest<DiningSession[]>("/dining-sessions");
  },

  async getActiveSession(
    tableId: string
  ): Promise<ApiResponse<DiningSession | null>> {
    if (apiConfig.useMock) {
      return mockGetActiveSession(tableId);
    }
    return apiRequest<DiningSession | null>(
      `/dining-sessions/active/${encodeURIComponent(tableId)}`
    );
  },

  async createSession(tableId: string): Promise<ApiResponse<DiningSession>> {
    if (apiConfig.useMock) {
      return mockCreateSession(tableId);
    }
    return apiRequest<DiningSession>("/dining-sessions", {
      method: "POST",
      body: JSON.stringify({ tableId }),
    });
  },

  async addOrder(
    sessionId: string,
    orderData: Omit<CreateOrderPayload, "diningMode" | "diningSessionId">
  ): Promise<ApiResponse<{ session: DiningSession; order: Order }>> {
    if (apiConfig.useMock) {
      if (typeof window !== "undefined") {
        try {
          const snap = cafeRepository.getSnapshot();
          const localSession = snap.diningSessions.find(
            (s) => s.id === sessionId || s.sessionCode === sessionId
          );
          const result = await waiterService.submitTableOrder({
            ...orderData,
            diningMode: "dine_in",
            tableNumber: orderData.tableNumber ?? localSession?.tableNumber,
            diningSessionId: localSession?.id ?? sessionId,
          });
          if (result.session) {
            return {
              success: true,
              data: { session: result.session, order: result.order },
              message: `Order #${result.order.orderNumber} sent to kitchen.`,
              meta: { timestamp: result.order.createdAt },
            };
          }
        } catch {
          // Fall back to local mock repository if server API is unavailable
        }
      }
      return mockAddOrderToSession(sessionId, orderData);
    }
    return apiRequest<{ session: DiningSession; order: Order }>(
      `/dining-sessions/${encodeURIComponent(sessionId)}/orders`,
      {
        method: "POST",
        body: JSON.stringify(orderData),
      }
    );
  },

  async getSessionOrders(sessionId: string): Promise<ApiResponse<Order[]>> {
    if (apiConfig.useMock) {
      return mockGetSessionOrders(sessionId);
    }
    return apiRequest<Order[]>(
      `/dining-sessions/${encodeURIComponent(sessionId)}/orders`
    );
  },

  async getConsolidatedBill(
    sessionId: string,
    extraDiscount = 0,
    serviceChargeRate = 0
  ): Promise<ApiResponse<ConsolidatedBill>> {
    if (apiConfig.useMock) {
      return mockGetConsolidatedBill(sessionId, extraDiscount, serviceChargeRate);
    }
    return apiRequest<ConsolidatedBill>(
      `/dining-sessions/${encodeURIComponent(sessionId)}/bill`
    );
  },

  async requestFinalBill(
    sessionId: string
  ): Promise<ApiResponse<DiningSession>> {
    if (apiConfig.useMock) {
      return mockRequestFinalBill(sessionId);
    }
    return apiRequest<DiningSession>(
      `/dining-sessions/${encodeURIComponent(sessionId)}/request-bill`,
      { method: "POST" }
    );
  },

  async closeSession(
    sessionId: string,
    options?: { releaseTable?: boolean; managerOverride?: boolean }
  ): Promise<ApiResponse<DiningSession>> {
    if (apiConfig.useMock) {
      return mockCloseSession(sessionId, options);
    }
    return apiRequest<DiningSession>(
      `/dining-sessions/${encodeURIComponent(sessionId)}/close`,
      {
        method: "POST",
        body: JSON.stringify(options ?? {}),
      }
    );
  },
};
