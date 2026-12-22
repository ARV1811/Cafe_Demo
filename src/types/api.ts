export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, string>;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    timestamp: string;
    total?: number;
  };
}
