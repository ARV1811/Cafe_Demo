import {
  ApiResponse,
  CreateOrderPayload,
  Order,
  OrderPriority,
  OrderStatus,
  OrderTimelineStep,
} from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import { waiterService } from "./waiterService";
import {
  KitchenQueuePayload,
  mockAssignChef,
  mockAssignWaiterToOrder,
  mockCreateOrder,
  mockGetKitchenQueue,
  mockGetOrderById,
  mockGetOrders,
  mockGetOrderStatus,
  mockNudgeKitchen,
  mockUpdateOrderStatus,
  mockUpdatePriority,
} from "./mock/order.mock";

export const orderService = {
  async getOrders(): Promise<ApiResponse<Order[]>> {
    if (apiConfig.useMock) {
      return mockGetOrders();
    }
    return apiRequest<Order[]>(API_ENDPOINTS.ORDERS);
  },

  async getKitchenQueue(): Promise<ApiResponse<KitchenQueuePayload>> {
    if (apiConfig.useMock) {
      return mockGetKitchenQueue();
    }
    return apiRequest<KitchenQueuePayload>(`${API_ENDPOINTS.ORDERS}/kitchen-queue`);
  },

  async createOrder(payload: CreateOrderPayload): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      return mockCreateOrder(payload);
    }
    return apiRequest<Order>(API_ENDPOINTS.ORDERS, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getOrderById(orderId: string): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      return mockGetOrderById(orderId);
    }
    return apiRequest<Order>(API_ENDPOINTS.ORDER_BY_ID(orderId));
  },

  async updateOrderStatus(
    id: string,
    status: OrderStatus,
    meta?: { chefId?: string; chefName?: string; cancelReason?: string }
  ): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      const res = await mockUpdateOrderStatus(id, status, meta);
      if (typeof window !== "undefined") {
        waiterService
          .updateOrderOrItems({
            orderId: id,
            action: status === "ready" ? "mark_item_ready" : "order_status",
            status,
          })
          .catch(() => {});
      }
      return res;
    }
    return apiRequest<Order>(API_ENDPOINTS.ORDER_STATUS(id), {
      method: "PATCH",
      body: JSON.stringify({ status, ...meta }),
    });
  },

  async markItemReady(
    orderId: string,
    itemIndices?: number[]
  ): Promise<ApiResponse<Order>> {
    const order = await waiterService.updateOrderOrItems({
      orderId,
      action: "mark_item_ready",
      itemIndices,
    });
    return {
      success: true,
      data: order,
      meta: { timestamp: order.updatedAt },
    };
  },

  async serveOrderItems(
    orderId: string,
    itemIndices?: number[],
    waiterId?: string,
    waiterName?: string
  ): Promise<ApiResponse<Order>> {
    const order = await waiterService.updateOrderOrItems({
      orderId,
      action: "serve_items",
      itemIndices,
      waiterId,
      waiterName,
    });
    return {
      success: true,
      data: order,
      meta: { timestamp: order.updatedAt },
    };
  },

  async acceptOrder(
    orderId: string,
    chefId?: string,
    chefName?: string
  ): Promise<ApiResponse<Order>> {
    return this.updateOrderStatus(orderId, "accepted", { chefId, chefName });
  },

  async startPreparing(orderId: string): Promise<ApiResponse<Order>> {
    return this.updateOrderStatus(orderId, "preparing");
  },

  async markReady(orderId: string): Promise<ApiResponse<Order>> {
    return this.updateOrderStatus(orderId, "ready");
  },

  async markServed(orderId: string): Promise<ApiResponse<Order>> {
    return this.updateOrderStatus(orderId, "served");
  },

  async cancelOrder(
    orderId: string,
    reason: string
  ): Promise<ApiResponse<Order>> {
    return this.updateOrderStatus(orderId, "cancelled", {
      cancelReason: reason,
    });
  },

  async assignChef(
    orderId: string,
    chefId: string
  ): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      return mockAssignChef(orderId, chefId);
    }
    return apiRequest<Order>(`${API_ENDPOINTS.ORDER_BY_ID(orderId)}/assign-chef`, {
      method: "PATCH",
      body: JSON.stringify({ chefId }),
    });
  },

  async updatePriority(
    orderId: string,
    priority: OrderPriority,
    reason?: string
  ): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      return mockUpdatePriority(orderId, priority, reason);
    }
    return apiRequest<Order>(`${API_ENDPOINTS.ORDER_BY_ID(orderId)}/priority`, {
      method: "PATCH",
      body: JSON.stringify({ priority, reason }),
    });
  },

  async assignWaiter(
    orderId: string,
    waiterId: string
  ): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      return mockAssignWaiterToOrder(orderId, waiterId);
    }
    return apiRequest<Order>(`${API_ENDPOINTS.ORDER_BY_ID(orderId)}/assign-waiter`, {
      method: "PATCH",
      body: JSON.stringify({ waiterId }),
    });
  },

  async nudgeKitchen(orderId: string): Promise<ApiResponse<Order>> {
    if (apiConfig.useMock) {
      return mockNudgeKitchen(orderId);
    }
    return apiRequest<Order>(`${API_ENDPOINTS.ORDER_BY_ID(orderId)}/nudge-kitchen`, {
      method: "POST",
    });
  },

  async getOrderStatus(
    orderId: string,
    overrideStatus?: OrderStatus
  ): Promise<
    ApiResponse<{
      status: OrderStatus;
      timeline: OrderTimelineStep[];
      updatedAt: string;
    }>
  > {
    if (apiConfig.useMock) {
      return mockGetOrderStatus(orderId, overrideStatus);
    }
    return apiRequest(API_ENDPOINTS.ORDER_STATUS(orderId));
  },
};
