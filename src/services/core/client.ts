import axios, {
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios"
import {
  acceptSession,
  clearSession,
  isCurrentSession,
  useSessionStore,
} from "@/stores/session-store"
import type { SessionResult } from "@/features/auth/auth.types"
import { toAppError } from "./error"
import type { ApiSuccessResponse, AppError } from "./types"

const options = {
  baseURL: import.meta.env.VITE_API_URL || "",
  withCredentials: true,
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "OmniDine",
  },
}

export const apiClient = axios.create(options)
// Refresh uses only the HttpOnly cookie and must never enter its own retry handler.
const refreshClient = axios.create(options)

export function unwrapResponseData<T>({
  data,
}: AxiosResponse<ApiSuccessResponse<T>>): T {
  if (data?.success !== true || data.data === undefined) {
    throw new Error("Phản hồi của máy chủ không hợp lệ.")
  }
  return data.data
}

function invalidSession(error: AppError) {
  return (
    (error.status === 401 &&
      (error.errorCode === "AUTH_001" || error.errorCode === "AUTH_005")) ||
    (error.status === 403 && error.errorCode === "AUTH_004")
  )
}

function assertCurrent(generation: number) {
  if (!isCurrentSession(generation)) {
    throw new axios.CanceledError("Phiên đăng nhập đã thay đổi.")
  }
}

async function rotateToken(generation: number) {
  for (let attempt = 0; ; attempt++) {
    assertCurrent(generation)
    try {
      const result = unwrapResponseData(
        await refreshClient.post<ApiSuccessResponse<SessionResult>>(
          "/auths/refresh-token",
          {}
        )
      )
      assertCurrent(generation)
      const { user } = useSessionStore.getState()
      if (user && result.user?.id && user.id !== result.user.id) {
        clearSession(generation)
        throw new axios.CanceledError("Tài khoản đã thay đổi.")
      }
      acceptSession(result, generation, true)
      return
    } catch (error) {
      assertCurrent(generation)
      const failure = toAppError(error)
      if (
        failure.status === 409 &&
        failure.reason === "REFRESH_CONFLICT" &&
        attempt < 2
      ) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)))
        continue
      }
      if (
        invalidSession(failure) ||
        (failure.status === 401 && failure.errorCode === "AUTH_003")
      ) {
        clearSession(generation)
      } else {
        useSessionStore.setState({ status: "unavailable" })
      }
      throw failure
    }
  }
}

let refresh: { generation: number; pending: Promise<void> } | undefined

export function refreshSession(generation: number): Promise<void> {
  assertCurrent(generation)
  if (refresh?.generation === generation) return refresh.pending
  const pending = rotateToken(generation).finally(() => {
    if (refresh?.pending === pending) refresh = undefined
  })
  refresh = { generation, pending }
  return pending
}

// A late Set-Cookie from refresh must finish before another cookie mutation.
export async function waitForRefresh() {
  await refresh?.pending.catch(() => undefined)
}

interface SessionRequest extends InternalAxiosRequestConfig {
  sessionGeneration?: number
  retried?: boolean
}

function attachSession(config: SessionRequest) {
  const url = config.url ?? ""
  if (
    url.startsWith("/public/") ||
    (url.startsWith("/auths/") && url !== "/auths/change-password")
  ) {
    return config
  }

  const { accessToken, sessionGeneration } = useSessionStore.getState()
  config.sessionGeneration ??= sessionGeneration
  assertCurrent(config.sessionGeneration)
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`)
  return config
}

// Capture the generation synchronously, not in a later microtask after login/logout.
apiClient.interceptors.request.use(
  attachSession,
  (error: unknown) => {
    throw error
  },
  { synchronous: true }
)

apiClient.interceptors.response.use(
  (response) => {
    const config: SessionRequest = response.config
    if (config.sessionGeneration !== undefined)
      assertCurrent(config.sessionGeneration)
    return response
  },
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) throw error
    const failure = toAppError(error)
    const request: SessionRequest = error.config
    const generation = request.sessionGeneration
    if (generation === undefined) throw failure
    assertCurrent(generation)

    const { accessToken, status } = useSessionStore.getState()
    if (invalidSession(failure) && accessToken) clearSession(generation)
    if (
      failure.status !== 401 ||
      failure.errorCode !== "AUTH_003" ||
      request.retried ||
      !accessToken ||
      status !== "authenticated"
    )
      throw failure

    request.retried = true
    // A concurrent request may have refreshed this session before this 401 arrived.
    if (request.headers.get("Authorization") === `Bearer ${accessToken}`) {
      await refreshSession(generation)
    }
    assertCurrent(generation)
    return apiClient(request)
  }
)
