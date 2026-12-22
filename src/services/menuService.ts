import {
  ApiResponse,
  AvailabilityStatus,
  CreateMenuItemInput,
  MenuCategory,
  MenuItem,
  PublishStatus,
  UpdateMenuItemInput,
} from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import {
  MenuQueryParams,
  mockCreateMenuItem,
  mockDeleteMenuItem,
  mockGetMenu,
  mockGetMenuItemById,
  mockPublishMenuItem,
  mockUpdateAvailability,
  mockUpdateMenuItem,
} from "./mock/menu.mock";
import { mockGetCategories } from "./mock/category.mock";

export const menuService = {
  async getMenu(params?: MenuQueryParams): Promise<ApiResponse<MenuItem[]>> {
    if (apiConfig.useMock) {
      return mockGetMenu(params);
    }
    const query = new URLSearchParams();
    if (params?.category && params.category !== "all")
      query.set("category", params.category);
    if (params?.search) query.set("search", params.search);
    if (params?.vegOnly) query.set("vegOnly", "true");
    if (params?.includeDrafts) query.set("includeDrafts", "true");
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return apiRequest<MenuItem[]>(`${API_ENDPOINTS.MENU}${suffix}`);
  },

  async getCategories(
    includeDisabled = false
  ): Promise<ApiResponse<MenuCategory[]>> {
    if (apiConfig.useMock) {
      return mockGetCategories(includeDisabled);
    }
    return apiRequest<MenuCategory[]>(API_ENDPOINTS.MENU_CATEGORIES);
  },

  async getMenuById(id: string): Promise<ApiResponse<MenuItem>> {
    if (apiConfig.useMock) {
      return mockGetMenuItemById(id);
    }
    return apiRequest<MenuItem>(API_ENDPOINTS.MENU_ITEM_BY_ID(id));
  },

  // Backward-compatible alias used by storefront hooks
  async getMenuItemById(id: string): Promise<ApiResponse<MenuItem>> {
    return this.getMenuById(id);
  },

  async createMenuItem(
    data: CreateMenuItemInput
  ): Promise<ApiResponse<MenuItem>> {
    if (apiConfig.useMock) {
      return mockCreateMenuItem(data);
    }
    return apiRequest<MenuItem>(API_ENDPOINTS.MENU, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateMenuItem(
    id: string,
    data: UpdateMenuItemInput
  ): Promise<ApiResponse<MenuItem>> {
    if (apiConfig.useMock) {
      return mockUpdateMenuItem(id, data);
    }
    return apiRequest<MenuItem>(API_ENDPOINTS.MENU_ITEM_BY_ID(id), {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteMenuItem(
    id: string
  ): Promise<ApiResponse<{ deletedId: string }>> {
    if (apiConfig.useMock) {
      return mockDeleteMenuItem(id);
    }
    return apiRequest<{ deletedId: string }>(API_ENDPOINTS.MENU_ITEM_BY_ID(id), {
      method: "DELETE",
    });
  },

  async updateAvailability(
    id: string,
    status: AvailabilityStatus
  ): Promise<ApiResponse<MenuItem>> {
    if (apiConfig.useMock) {
      return mockUpdateAvailability(id, status);
    }
    return apiRequest<MenuItem>(API_ENDPOINTS.MENU_ITEM_AVAILABILITY(id), {
      method: "PATCH",
      body: JSON.stringify({ availabilityStatus: status }),
    });
  },

  async publishMenuItem(
    id: string,
    publishStatus: PublishStatus = "published"
  ): Promise<ApiResponse<MenuItem>> {
    if (apiConfig.useMock) {
      return mockPublishMenuItem(id, publishStatus);
    }
    return apiRequest<MenuItem>(API_ENDPOINTS.MENU_ITEM_PUBLISH(id), {
      method: "PATCH",
      body: JSON.stringify({ publishStatus }),
    });
  },
};
