import { apiClient, unwrapResponseData } from "@/services/core/client"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import type { ApiSuccessResponse, Page, PageQuery } from "@/services/core/types"
import type {
  ArchivedFilter,
  Restaurant,
  RestaurantCreate,
  RestaurantPatch,
} from "./restaurant.types"

type RestaurantResponse = ApiSuccessResponse<Restaurant>

// Navigating away does not cancel a server write. A new view in the same
// session should read the resulting state, even when the write failed.
const pendingChanges = new Map<
  Promise<unknown>,
  { generation: number; menuSlug?: string }
>()

export async function trackRestaurantChange<T>(
  request: Promise<T>,
  menuSlug?: string
) {
  pendingChanges.set(request, {
    generation: useSessionStore.getState().sessionGeneration,
    menuSlug,
  })
  try {
    return await request
  } finally {
    pendingChanges.delete(request)
  }
}

export async function waitForRestaurantChanges(
  signal: AbortSignal,
  slug?: string
) {
  const generation = useSessionStore.getState().sessionGeneration
  const pending = Array.from(pendingChanges).filter(
    ([, scope]) =>
      scope.generation === generation &&
      (!scope.menuSlug || scope.menuSlug === slug)
  )
  if (pending.length)
    await Promise.allSettled(pending.map(([request]) => request))
  signal.throwIfAborted()
  if (!isCurrentSession(generation))
    throw new Error("Phiên đăng nhập đã thay đổi.")
}

export async function getOwnerRestaurants(
  params: PageQuery & { archived?: ArchivedFilter } = {},
  signal?: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<Page<Restaurant>>>(
    "/restaurants",
    { params, signal }
  )
  return unwrapResponseData(response)
}

export async function getRestaurantDetail(id: string, signal: AbortSignal) {
  await waitForRestaurantChanges(signal)
  const response = await apiClient.get<RestaurantResponse>(
    `/restaurants/${id}`,
    { signal }
  )
  return unwrapResponseData(response)
}

export async function checkRestaurantSlug(slug: string, signal?: AbortSignal) {
  const response = await apiClient.post<
    ApiSuccessResponse<{ slug: string; available: boolean }>
  >("/restaurants/check-slug", { slug }, { signal })
  return unwrapResponseData(response)
}

export async function createRestaurant(input: RestaurantCreate) {
  const response = await apiClient.post<RestaurantResponse>(
    "/restaurants",
    input
  )
  return unwrapResponseData(response)
}

export async function updateRestaurant(id: string, input: RestaurantPatch) {
  const response = await apiClient.patch<RestaurantResponse>(
    `/restaurants/${id}`,
    input
  )
  return unwrapResponseData(response)
}

export async function setRestaurantPublished(id: string, published: boolean) {
  const response = await apiClient.patch<RestaurantResponse>(
    `/restaurants/${id}/publish`,
    { is_published: published }
  )
  return unwrapResponseData(response)
}

export async function setRestaurantReceiving(id: string, accepting: boolean) {
  const response = await apiClient.patch<RestaurantResponse>(
    `/restaurants/${id}/online-orders`,
    { accepts_orders: accepting }
  )
  return unwrapResponseData(response)
}

export async function archiveRestaurant(id: string) {
  const response = await apiClient.delete<RestaurantResponse>(
    `/restaurants/${id}`
  )
  return unwrapResponseData(response)
}
