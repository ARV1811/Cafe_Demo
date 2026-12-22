import { ApiResponse, MenuCategory } from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import {
  mockCreateCategory,
  mockDeleteCategory,
  mockGetCategories,
  mockUpdateCategory,
} from "./mock/category.mock";

export const categoryService = {
  async getCategories(
    includeDisabled = true
  ): Promise<ApiResponse<MenuCategory[]>> {
    if (apiConfig.useMock) {
      return mockGetCategories(includeDisabled);
    }
    return apiRequest<MenuCategory[]>(API_ENDPOINTS.MENU_CATEGORIES);
  },

  async createCategory(
    data: Omit<MenuCategory, "id" | "slug" | "itemCount"> & { slug?: string }
  ): Promise<ApiResponse<MenuCategory>> {
    if (apiConfig.useMock) {
      return mockCreateCategory(data);
    }
    return apiRequest<MenuCategory>(API_ENDPOINTS.MENU_CATEGORIES, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateCategory(
    id: string,
    data: Partial<MenuCategory>
  ): Promise<ApiResponse<MenuCategory>> {
    if (apiConfig.useMock) {
      return mockUpdateCategory(id, data);
    }
    return apiRequest<MenuCategory>(API_ENDPOINTS.CATEGORY_BY_ID(id), {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteCategory(
    id: string
  ): Promise<ApiResponse<{ deletedId: string }>> {
    if (apiConfig.useMock) {
      return mockDeleteCategory(id);
    }
    return apiRequest<{ deletedId: string }>(API_ENDPOINTS.CATEGORY_BY_ID(id), {
      method: "DELETE",
    });
  },
};
