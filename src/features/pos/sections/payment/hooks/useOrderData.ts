import { useCallback } from "react"
import { getOrderDetail } from "@/features/orders/order.api"
import { explainOrderError } from "@/features/orders/order-errors"
import { useResource } from "@/hooks/useResource"

export function useOrderData(restaurantId: string, orderId: string) {
  const load = useCallback(
    (signal: AbortSignal) => getOrderDetail(restaurantId, orderId, signal),
    [restaurantId, orderId]
  )
  const { data, loading, error } = useResource(
    restaurantId && orderId ? load : null
  )
  return {
    orderData: data,
    isLoading: loading,
    error: error ? explainOrderError(error) : "",
  }
}
