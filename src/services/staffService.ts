import { cafeRepository } from "@/repositories/cafeRepository";
import {
  ApiResponse,
  PermissionKey,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
  StaffTask,
  StaffTaskStatus,
} from "@/types";
import { simulateNetworkDelay } from "./mock/mockDelay";
import {
  mockCreateStaffMember,
  mockGetStaff,
  mockUpdateStaffMember,
} from "./mock/admin.mock";

export const staffService = {
  async getStaff(): Promise<ApiResponse<StaffMember[]>> {
    return mockGetStaff();
  },

  async createStaffMember(data: {
    name: string;
    email: string;
    role: StaffRole;
    shift: string;
  }): Promise<ApiResponse<StaffMember[]>> {
    return mockCreateStaffMember(data);
  },

  async updateStaffMember(
    id: string,
    patch: Partial<StaffMember>
  ): Promise<ApiResponse<StaffMember[]>> {
    return mockUpdateStaffMember(id, patch);
  },

  async getPermissions(): Promise<ApiResponse<RolePermissionMatrix>> {
    await simulateNetworkDelay(100);
    return {
      success: true,
      data: cafeRepository.getSnapshot().rolePermissions,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async updatePermissions(
    role: StaffRole,
    permissions: PermissionKey[]
  ): Promise<ApiResponse<RolePermissionMatrix>> {
    await simulateNetworkDelay(140);
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      rolePermissions: {
        ...prev.rolePermissions,
        [role]: permissions,
      },
    }));
    return {
      success: true,
      data: next.rolePermissions,
      message: `${role.toUpperCase()} permissions saved.`,
      meta: { timestamp: new Date().toISOString() },
    };
  },
};

export const taskService = {
  async getTasks(): Promise<ApiResponse<StaffTask[]>> {
    await simulateNetworkDelay(120);
    return {
      success: true,
      data: cafeRepository.getSnapshot().staffTasks,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async createTask(
    data: Omit<StaffTask, "id" | "comments" | "createdAt">
  ): Promise<ApiResponse<StaffTask[]>> {
    await simulateNetworkDelay(160);
    const task: StaffTask = {
      ...data,
      id: `tsk_${Date.now().toString(36)}`,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      staffTasks: [task, ...prev.staffTasks],
    }));
    return {
      success: true,
      data: next.staffTasks,
      message: `Task "${task.title}" created.`,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async updateTaskStatus(
    taskId: string,
    status: StaffTaskStatus
  ): Promise<ApiResponse<StaffTask[]>> {
    await simulateNetworkDelay(110);
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      staffTasks: prev.staffTasks.map((t) =>
        t.id === taskId ? { ...t, status } : t
      ),
    }));
    return {
      success: true,
      data: next.staffTasks,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async addTaskComment(
    taskId: string,
    authorName: string,
    text: string
  ): Promise<ApiResponse<StaffTask[]>> {
    await simulateNetworkDelay(120);
    const comment = {
      id: `cmt_${Date.now().toString(36)}`,
      authorName,
      text: text.trim(),
      createdAt: "Just now",
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      staffTasks: prev.staffTasks.map((t) =>
        t.id === taskId ? { ...t, comments: [...t.comments, comment] } : t
      ),
    }));
    return {
      success: true,
      data: next.staffTasks,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async deleteTask(taskId: string): Promise<ApiResponse<StaffTask[]>> {
    await simulateNetworkDelay(120);
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      staffTasks: prev.staffTasks.filter((t) => t.id !== taskId),
    }));
    return {
      success: true,
      data: next.staffTasks,
      meta: { timestamp: new Date().toISOString() },
    };
  },
};
