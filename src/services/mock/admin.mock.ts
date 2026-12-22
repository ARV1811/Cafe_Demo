import { cafeRepository } from "@/repositories/cafeRepository";
import {
  ApiResponse,
  CafeSettings,
  CustomerRecord,
  HomepageContent,
  ReviewRecord,
  StaffMember,
  StaffRole,
} from "@/types";
import { simulateNetworkDelay } from "./mockDelay";

export async function mockGetHomepageContent(): Promise<
  ApiResponse<HomepageContent>
> {
  await simulateNetworkDelay(100);
  const snapshot = cafeRepository.getSnapshot();
  return {
    success: true,
    data: snapshot.homepageContent,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateHomepageContent(
  data: Partial<HomepageContent>
): Promise<ApiResponse<HomepageContent>> {
  await simulateNetworkDelay(220);
  const now = new Date().toISOString();
  const next = cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    homepageContent: {
      ...prev.homepageContent,
      ...data,
      updatedAt: now,
    },
  }));
  return {
    success: true,
    data: next.homepageContent,
    message: "Homepage content published.",
    meta: { timestamp: now },
  };
}

export async function mockGetCustomers(): Promise<ApiResponse<CustomerRecord[]>> {
  await simulateNetworkDelay(140);
  return {
    success: true,
    data: cafeRepository.getSnapshot().customers,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockGetReviews(): Promise<ApiResponse<ReviewRecord[]>> {
  await simulateNetworkDelay(140);
  return {
    success: true,
    data: cafeRepository.getSnapshot().reviews,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateReview(
  id: string,
  patch: Partial<ReviewRecord>
): Promise<ApiResponse<ReviewRecord[]>> {
  await simulateNetworkDelay(160);
  const next = cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    reviews: prev.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  }));
  return {
    success: true,
    data: next.reviews,
    message: "Review updated.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockGetStaff(): Promise<ApiResponse<StaffMember[]>> {
  await simulateNetworkDelay(120);
  return {
    success: true,
    data: cafeRepository.getSnapshot().staff,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateStaffMember(
  id: string,
  patch: Partial<StaffMember>
): Promise<ApiResponse<StaffMember[]>> {
  await simulateNetworkDelay(160);
  const next = cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    staff: prev.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  }));
  return {
    success: true,
    data: next.staff,
    message: "Staff member updated.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockCreateStaffMember(data: {
  name: string;
  email: string;
  role: StaffRole;
  shift: string;
}): Promise<ApiResponse<StaffMember[]>> {
  await simulateNetworkDelay(180);
  const initials = data.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const member: StaffMember = {
    id: `stf_${Date.now().toString(36)}`,
    name: data.name,
    email: data.email,
    role: data.role,
    shift: data.shift,
    isActive: true,
    avatarInitials: initials || "BB",
  };

  const next = cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    staff: [member, ...prev.staff],
  }));

  return {
    success: true,
    data: next.staff,
    message: `${data.name} added to team.`,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockGetSettings(): Promise<ApiResponse<CafeSettings>> {
  await simulateNetworkDelay(100);
  return {
    success: true,
    data: cafeRepository.getSnapshot().settings,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateSettings(
  data: Partial<CafeSettings>
): Promise<ApiResponse<CafeSettings>> {
  await simulateNetworkDelay(200);
  const next = cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    settings: { ...prev.settings, ...data },
  }));
  return {
    success: true,
    data: next.settings,
    message: "Cafe settings saved.",
    meta: { timestamp: new Date().toISOString() },
  };
}
