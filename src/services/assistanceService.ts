import { cafeRepository } from "@/repositories/cafeRepository";
import {
  ApiResponse,
  AssistanceRequestType,
  CustomerAssistanceRequest,
} from "@/types";
import { simulateNetworkDelay } from "./mock/mockDelay";

/**
 * Customer Assistance / Waiter Call service.
 * Bridges QR Table guests and Waiter / Manager live dashboards.
 */
export const assistanceService = {
  async getRequests(): Promise<ApiResponse<CustomerAssistanceRequest[]>> {
    await simulateNetworkDelay(90);
    const list = [...cafeRepository.getSnapshot().assistanceRequests].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      success: true,
      data: list,
      meta: { timestamp: new Date().toISOString(), total: list.length },
    };
  },

  async createRequest(input: {
    tableNumber: string;
    diningSessionId?: string;
    requestType?: AssistanceRequestType;
    note?: string;
  }): Promise<ApiResponse<CustomerAssistanceRequest>> {
    await simulateNetworkDelay(110);
    const snap = cafeRepository.getSnapshot();
    const table = snap.tables.find(
      (t) => t.tableNumber.toUpperCase() === input.tableNumber.toUpperCase()
    );
    const created: CustomerAssistanceRequest = {
      id: `asr_${Date.now().toString(36)}`,
      tableNumber: input.tableNumber.toUpperCase(),
      diningSessionId: input.diningSessionId,
      requestType: input.requestType ?? "waiter_help",
      note: input.note?.trim() || "Guest requested table assistance.",
      status: "pending",
      assignedWaiterName: table?.assignedWaiterName,
      createdAt: new Date().toISOString(),
    };

    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      assistanceRequests: [created, ...prev.assistanceRequests],
    }));

    return {
      success: true,
      data: created,
      message: `Table ${created.tableNumber} waiter call sent.`,
      meta: { timestamp: created.createdAt },
    };
  },

  async completeRequest(
    requestId: string,
    waiterName?: string
  ): Promise<ApiResponse<CustomerAssistanceRequest[]>> {
    await simulateNetworkDelay(100);
    const now = new Date().toISOString();
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      assistanceRequests: prev.assistanceRequests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: "completed",
              assignedWaiterName: waiterName ?? req.assignedWaiterName,
              completedAt: now,
            }
          : req
      ),
    }));

    return {
      success: true,
      data: next.assistanceRequests,
      message: "Assistance request completed.",
      meta: { timestamp: now },
    };
  },
};
