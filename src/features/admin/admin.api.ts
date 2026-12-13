import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import type { AdminQuery, AdminUser } from "./admin.types"

// A return to the list while a lock is in flight must wait for its outcome.
const pendingLocks = new Map<number, Promise<unknown>>()

export async function listUsers(
  params: AdminQuery<AdminUser["status"]>,
  signal: AbortSignal
) {
  const generation = useSessionStore.getState().sessionGeneration
  const pending = pendingLocks.get(generation)
  if (pending) await Promise.allSettled([pending])
  signal.throwIfAborted()
  if (!isCurrentSession(generation))
    throw new Error("Phiên đăng nhập đã thay đổi.")
  const response = await apiClient.get<ApiSuccessResponse<Page<AdminUser>>>(
    "/admin/users",
    { params, signal }
  )
  return unwrapResponseData(response)
}

export async function setUserStatus(
  id: string,
  action: "lock" | "unlock",
  reason: string
) {
  const generation = useSessionStore.getState().sessionGeneration
  const request = apiClient.patch<ApiSuccessResponse<AdminUser>>(
    `/admin/users/${id}/status`,
    { action, reason }
  )
  pendingLocks.set(generation, request)
  try {
    const user = unwrapResponseData(await request)
    const expected =
      action === "lock"
        ? "inactive"
        : user.email_verified_at
          ? "active"
          : "pending"
    if (user.id !== id || user.status !== expected)
      throw new Error("Không xác nhận được trạng thái tài khoản.")
    return user
  } finally {
    pendingLocks.delete(generation)
  }
}

export async function listRestaurants(
  {
    status,
    ...query
  }: AdminQuery<Restaurant["platform_status"]> & { owner_id?: string },
  signal: AbortSignal
) {
  await waitForRestaurantChanges(signal)
  const response = await apiClient.get<ApiSuccessResponse<Page<Restaurant>>>(
    "/admin/restaurants",
    { params: { ...query, platform_status: status }, signal }
  )
  return unwrapResponseData(response)
}

export async function setPlatformStatus(
  id: string,
  status: Restaurant["platform_status"],
  reason: string
) {
  const response = await trackRestaurantChange(
    apiClient.patch<ApiSuccessResponse<Restaurant>>(
      `/admin/restaurants/${id}/status`,
      { status, reason }
    )
  )
  const restaurant = unwrapResponseData(response)
  if (restaurant.id !== id || restaurant.platform_status !== status)
    throw new Error("Không xác nhận được trạng thái nhà hàng.")
  return restaurant
}
