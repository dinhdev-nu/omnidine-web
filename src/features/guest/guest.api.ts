import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"
import {
  publicMenuPath,
  publicRestaurantPath,
  tableQrPath,
} from "@/routes/paths"
import type {
  PublicMenu,
  PublicRestaurantDetail,
  PublicTableContext,
} from "./guest.types"

export async function getPublicRestaurant(slug: string, signal: AbortSignal) {
  const response = await apiClient.get<
    ApiSuccessResponse<PublicRestaurantDetail>
  >(publicRestaurantPath(slug), { signal })
  return unwrapResponseData(response)
}

export async function getPublicMenu(slug: string, signal: AbortSignal) {
  const response = await apiClient.get<ApiSuccessResponse<PublicMenu>>(
    publicMenuPath(slug),
    { signal }
  )
  return unwrapResponseData(response)
}

export async function getPublicTable(qrCode: string, signal: AbortSignal) {
  const response = await apiClient.get<ApiSuccessResponse<PublicTableContext>>(
    tableQrPath(qrCode),
    { signal }
  )
  return unwrapResponseData(response)
}
