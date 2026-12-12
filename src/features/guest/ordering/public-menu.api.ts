import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"
import type { PublicMenu } from "./types"

export async function getPublicMenu(slug: string) {
  const response = await apiClient.get<ApiSuccessResponse<PublicMenu>>(
    `/public/restaurants/${encodeURIComponent(slug)}/menu`
  )
  return unwrapResponseData(response)
}
