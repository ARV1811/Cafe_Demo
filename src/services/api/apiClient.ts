import { ApiError, ApiResponse } from "@/types";

export interface ApiClientConfig {
  baseUrl: string;
  useMock: boolean;
  timeoutMs: number;
  defaultHeaders: Record<string, string>;
}

/**
 * Centralized API Client configuration.
 * Flip `useMock` to `false` and configure `NEXT_PUBLIC_API_BASE_URL`
 * to connect all services to a real REST backend without changing UI code.
 */
export const apiConfig: ApiClientConfig = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.brewandbite.example.com/v1",
  useMock: process.env.NEXT_PUBLIC_USE_MOCK_API !== "false",
  timeoutMs: 10000,
  defaultHeaders: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
};

export class ServiceError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: Record<string, string>;

  constructor(error: ApiError) {
    super(error.message);
    this.name = "ServiceError";
    this.code = error.code;
    this.statusCode = error.statusCode;
    this.details = error.details;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), apiConfig.timeoutMs);

  try {
    const response = await fetch(`${apiConfig.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        ...apiConfig.defaultHeaders,
        ...(options?.headers ?? {}),
      },
      signal: controller.signal,
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new ServiceError({
        code: payload?.code || "API_REQUEST_FAILED",
        message: payload?.message || `Request failed with status ${response.status}`,
        statusCode: response.status,
        details: payload?.details,
      });
    }

    return payload as ApiResponse<T>;
  } catch (err) {
    if (err instanceof ServiceError) {
      throw err;
    }
    throw new ServiceError({
      code: "NETWORK_ERROR",
      message: err instanceof Error ? err.message : "Unable to reach Brew & Bite services",
      statusCode: 503,
    });
  } finally {
    clearTimeout(timeout);
  }
}
