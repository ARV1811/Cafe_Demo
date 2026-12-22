import {
  ApiResponse,
  CafeSettings,
  CustomerRecord,
  HomepageContent,
  ReviewRecord,
  StaffMember,
  StaffRole,
} from "@/types";
import { apiConfig, apiRequest } from "./api/apiClient";
import { API_ENDPOINTS } from "./api/endpoints";
import {
  mockCreateStaffMember,
  mockGetCustomers,
  mockGetHomepageContent,
  mockGetReviews,
  mockGetSettings,
  mockGetStaff,
  mockUpdateHomepageContent,
  mockUpdateReview,
  mockUpdateSettings,
  mockUpdateStaffMember,
} from "./mock/admin.mock";

export const homepageService = {
  async getHomepageContent(): Promise<ApiResponse<HomepageContent>> {
    if (apiConfig.useMock) {
      return mockGetHomepageContent();
    }
    return apiRequest<HomepageContent>(API_ENDPOINTS.HOMEPAGE_CONTENT);
  },

  async updateHomepageContent(
    data: Partial<HomepageContent>
  ): Promise<ApiResponse<HomepageContent>> {
    if (apiConfig.useMock) {
      return mockUpdateHomepageContent(data);
    }
    return apiRequest<HomepageContent>(API_ENDPOINTS.HOMEPAGE_CONTENT, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
};

export const adminService = {
  async getCustomers(): Promise<ApiResponse<CustomerRecord[]>> {
    if (apiConfig.useMock) return mockGetCustomers();
    return apiRequest<CustomerRecord[]>(API_ENDPOINTS.CUSTOMERS);
  },

  async getReviews(): Promise<ApiResponse<ReviewRecord[]>> {
    if (apiConfig.useMock) return mockGetReviews();
    return apiRequest<ReviewRecord[]>(API_ENDPOINTS.REVIEWS);
  },

  async updateReview(
    id: string,
    patch: Partial<ReviewRecord>
  ): Promise<ApiResponse<ReviewRecord[]>> {
    if (apiConfig.useMock) return mockUpdateReview(id, patch);
    return apiRequest<ReviewRecord[]>(`${API_ENDPOINTS.REVIEWS}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  async getStaff(): Promise<ApiResponse<StaffMember[]>> {
    if (apiConfig.useMock) return mockGetStaff();
    return apiRequest<StaffMember[]>(API_ENDPOINTS.STAFF);
  },

  async updateStaffMember(
    id: string,
    patch: Partial<StaffMember>
  ): Promise<ApiResponse<StaffMember[]>> {
    if (apiConfig.useMock) return mockUpdateStaffMember(id, patch);
    return apiRequest<StaffMember[]>(`${API_ENDPOINTS.STAFF}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  async createStaffMember(data: {
    name: string;
    email: string;
    role: StaffRole;
    shift: string;
  }): Promise<ApiResponse<StaffMember[]>> {
    if (apiConfig.useMock) return mockCreateStaffMember(data);
    return apiRequest<StaffMember[]>(API_ENDPOINTS.STAFF, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getSettings(): Promise<ApiResponse<CafeSettings>> {
    if (apiConfig.useMock) return mockGetSettings();
    return apiRequest<CafeSettings>(API_ENDPOINTS.SETTINGS);
  },

  async updateSettings(
    data: Partial<CafeSettings>
  ): Promise<ApiResponse<CafeSettings>> {
    if (apiConfig.useMock) return mockUpdateSettings(data);
    return apiRequest<CafeSettings>(API_ENDPOINTS.SETTINGS, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
};
