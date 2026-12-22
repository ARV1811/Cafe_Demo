import { ApiResponse, Table } from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import { waiterService } from "./waiterService";
import {
  mockCreateTable,
  mockDeleteTable,
  mockGetAllTables,
  mockGetTableDetails,
  mockUpdateTable,
} from "./mock/table.mock";

export const tableService = {
  async getTables(): Promise<ApiResponse<Table[]>> {
    if (apiConfig.useMock) {
      return mockGetAllTables();
    }
    return apiRequest<Table[]>(API_ENDPOINTS.TABLES);
  },

  async getAllTables(): Promise<ApiResponse<Table[]>> {
    return this.getTables();
  },

  async getTableDetails(tableNumber: string): Promise<ApiResponse<Table>> {
    if (apiConfig.useMock) {
      return mockGetTableDetails(tableNumber);
    }
    return apiRequest<Table>(API_ENDPOINTS.TABLE_DETAILS(tableNumber));
  },

  async createTable(
    data: Omit<Table, "id" | "qrPath">
  ): Promise<ApiResponse<Table>> {
    if (apiConfig.useMock) {
      return mockCreateTable(data);
    }
    return apiRequest<Table>(API_ENDPOINTS.TABLES, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateTable(
    id: string,
    data: Partial<Table>
  ): Promise<ApiResponse<Table>> {
    if (apiConfig.useMock) {
      return mockUpdateTable(id, data);
    }
    return apiRequest<Table>(`${API_ENDPOINTS.TABLES}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async assignWaiter(
    tableId: string,
    waiterId?: string,
    waiterName?: string
  ): Promise<ApiResponse<Table>> {
    const res = await this.updateTable(tableId, {
      assignedWaiterId: waiterId,
      assignedWaiterName: waiterName,
    });
    if (typeof window !== "undefined") {
      waiterService
        .assignWaiterToTable({
          tableNumberOrId: res.data.tableNumber || tableId,
          waiterId,
          waiterName,
        })
        .catch(() => {});
    }
    return res;
  },

  async deleteTable(id: string): Promise<ApiResponse<{ deletedId: string }>> {
    if (apiConfig.useMock) {
      return mockDeleteTable(id);
    }
    return apiRequest<{ deletedId: string }>(`${API_ENDPOINTS.TABLES}/${id}`, {
      method: "DELETE",
    });
  },
};
