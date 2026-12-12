import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"
import type { PublicRestaurantDetail } from "@/types/domain/restaurant"
import type { PublicMenu } from "./ordering/types"

export async function getPublicRestaurant(slug: string, signal: AbortSignal) {
  const response = await apiClient.get<
    ApiSuccessResponse<PublicRestaurantDetail>
  >(`/public/restaurants/${encodeURIComponent(slug)}`, { signal })
  return unwrapResponseData(response)
}

export async function getPublicMenu(slug: string, signal: AbortSignal) {
  const response = await apiClient.get<ApiSuccessResponse<PublicMenu>>(
    `/public/restaurants/${encodeURIComponent(slug)}/menu`,
    { signal }
  )
  return unwrapResponseData(response)
}
