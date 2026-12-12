export interface ApiSuccessResponse<T> {
  success: true
  statusCode: number
  message: string
  data: T
  correlationId: string
  timestamp: string
}

export interface AppError {
  status?: number
  errorCode?: string
  message: string
  details?: unknown
  reason?: string
  retryAfter?: number
  correlationId?: string
}
