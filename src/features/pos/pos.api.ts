import { waitForRestaurantChanges } from "@/features/restaurants/restaurant.api"
import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"
import type { PosInitData } from "./pos.types"

export async function fetchPosInit(slug: string, signal: AbortSignal) {
  await waitForRestaurantChanges(signal, slug)
  const response = await apiClient.get<ApiSuccessResponse<PosInitData>>(
    `/restaurants/${encodeURIComponent(slug)}/pos/init`,
    { signal }
  )
  return unwrapResponseData(response)
}
