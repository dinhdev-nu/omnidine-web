export interface ApiSuccessResponse<T> {
  success: true
  statusCode: number
  message: string
  data: T
  correlationId: string
  timestamp: string
}

export interface PageQuery {
  page?: number
  limit?: number
}

export interface Page<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    total_pages: number
  }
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

export interface UserProfile {
  id: string
  email: string
  full_name: string
  phone: string | null
  system_role: "admin" | "user"
  status: "pending" | "active" | "inactive"
  email_verified_at: string | null
  created_at: string
  updated_at: string
}

export interface SessionResult {
  access_token: string
  token_type: "Bearer"
  expires_in: number
  session_expires_at: string
  user: UserProfile
}
