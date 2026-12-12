import {
  apiClient,
  sessionCookie,
  unwrapResponseData,
} from "@/services/core/client"
import type { ApiSuccessResponse, SessionResult } from "@/services/core/types"
import type { LoginInput, RegisterInput } from "./auth.types"

async function post<T = { message: string }>(
  path: string,
  body: object,
  config?: typeof sessionCookie
): Promise<T> {
  const response = await apiClient.post<ApiSuccessResponse<T>>(
    `/auths/${path}`,
    body,
    config
  )
  return unwrapResponseData(response)
}

export function register(input: RegisterInput) {
  return post<{ email: string; verification_required: true }>("register", input)
}

export function verifyEmail(input: { email: string; otp: string }) {
  return post("verify-otp", input)
}

export function resendOtp(email: string) {
  return post("resend-otp", { email })
}

export function login(input: LoginInput) {
  return post<SessionResult>("login", input, sessionCookie)
}

export function logout() {
  return post("logout", {}, sessionCookie)
}

export function changePassword(input: {
  current_password: string
  new_password: string
}) {
  return post("change-password", input, sessionCookie)
}

export function forgotPassword(email: string) {
  return post<{ reset_session_token: string; expires_in: number }>(
    "forgot-password",
    { email }
  )
}

export function verifyResetOtp(input: { session_token: string; otp: string }) {
  return post<{ reset_grant: string; expires_in: number }>(
    "reset-password/verify-otp",
    input
  )
}

export function resetPassword(input: {
  reset_grant: string
  new_password: string
}) {
  return post("reset-password", input, sessionCookie)
}
