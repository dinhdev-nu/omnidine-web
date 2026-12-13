import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import type {
  ListOrdersQuery,
  Order,
  OrderChange,
  POSCreateInput,
} from "./order.types"

type OrderResponse = ApiSuccessResponse<Order>

const ordersPath = (restaurantId: string) =>
  `/restaurants/${restaurantId}/orders`

export async function listOrders(
  restaurantId: string,
  query: ListOrdersQuery = {},
  signal?: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<Page<Order>>>(
    ordersPath(restaurantId),
    { params: query, signal }
  )
  const page = unwrapResponseData(response)
  if (page.data.some((order) => order.restaurant_id !== restaurantId))
    throw new Error("Danh sách có đơn không thuộc nhà hàng này.")
  return page
}

export async function getOrderDetail(
  restaurantId: string,
  orderId: string,
  signal?: AbortSignal
) {
  const response = await apiClient.get<OrderResponse>(
    `${ordersPath(restaurantId)}/${encodeURIComponent(orderId)}`,
    { signal }
  )
  const order = unwrapResponseData(response)
  if (order.id !== orderId || order.restaurant_id !== restaurantId)
    throw new Error("Đơn không thuộc nhà hàng này.")
  return order
}

export async function createPosOrder(
  restaurantId: string,
  input: POSCreateInput
) {
  const response = await apiClient.post<
    ApiSuccessResponse<{ order: Order; idempotent: boolean }>
  >(ordersPath(restaurantId), input)
  const { order } = unwrapResponseData(response)
  if (
    !order?.id ||
    !order.order_number ||
    order.source !== "pos" ||
    !Number.isSafeInteger(order.total_amount) ||
    order.restaurant_id !== restaurantId ||
    order.request_id !== input.request_id.toLowerCase()
  )
    throw new Error("Chưa xác nhận được đơn vừa tạo.")
  return order
}

export async function changeOrder(
  restaurantId: string,
  orderId: string,
  expectedVersion: number,
  change: OrderChange
) {
  const path = `${ordersPath(restaurantId)}/${encodeURIComponent(orderId)}`
  const version = { expected_version: expectedVersion }
  const patch = (suffix: string, fields: object) =>
    apiClient.patch<OrderResponse>(path + suffix, { ...version, ...fields })

  let response
  switch (change.kind) {
    case "confirm":
      response = await patch("/status", { status: "confirmed" })
      break
    case "cancel":
      response = await patch("/cancel", { cancel_reason: change.cancel_reason })
      break
    case "add":
      response = await apiClient.post<OrderResponse>(path + "/items", {
        ...version,
        items: change.items,
      })
      break
    case "edit":
      response = await patch(`/items/${change.itemId}`, {
        quantity: change.quantity,
        notes: change.notes,
      })
      break
    case "progress":
      response = await patch(`/items/${change.itemId}/status`, {
        status: change.status,
      })
      break
    case "cancelItem":
      response = await apiClient.delete<OrderResponse>(
        `${path}/items/${change.itemId}`,
        {
          data: { ...version, cancel_reason: change.cancel_reason },
        }
      )
      break
    case "discount":
      response = await patch("/discount", {
        type: change.discount_type,
        value: change.discount_value,
        reason: change.discount_reason,
      })
      break
  }
  return unwrapResponseData(response)
}
