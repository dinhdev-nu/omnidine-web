import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"
import {
  publicMenuPath,
  publicRestaurantPath,
  tableQrPath,
} from "@/routes/paths"
import type {
  PublicMenu,
  PublicOrderAcknowledgment,
  QRCreateInput,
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

export async function createQrOrder(input: QRCreateInput) {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      acknowledgment: PublicOrderAcknowledgment
      idempotent: boolean
    }>
  >("/public/orders", input)
  const { acknowledgment } = unwrapResponseData(response)
  if (
    !acknowledgment?.id ||
    !acknowledgment.order_number ||
    !acknowledgment.table?.table_number ||
    acknowledgment.status !== "pending" ||
    acknowledgment.currency !== "VND" ||
    !Number.isSafeInteger(acknowledgment.total_amount)
  )
    throw new Error("Chưa xác nhận được yêu cầu đặt món.")
  return acknowledgment
}
