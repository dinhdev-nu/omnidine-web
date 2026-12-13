import { useCallback } from "react"
import { waitForRestaurantChanges } from "@/features/restaurants/restaurant.api"
import { useResource } from "@/hooks/useResource"
import { getOrderDetail } from "../order.api"
import { newerOrder, canCheckoutOrder } from "../order-policy"

export function useOrderDetail(
  restaurantId: string,
  slug: string,
  orderId?: string,
  mode: "pos" | "history" = "pos"
) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!orderId) throw new Error("Thiếu đơn hàng.")
      await waitForRestaurantChanges(signal, slug)
      return getOrderDetail(restaurantId, orderId, signal)
    },
    [restaurantId, slug, orderId]
  )
  const detail = useResource(orderId ? load : null, true, "session", {
    pollIntervalMs: mode === "pos" ? 5000 : 0,
    shouldPoll: (order) =>
      order.status !== "completed" && order.status !== "cancelled",
    rateKey: "order/" + restaurantId + "/" + orderId,
    reconcile: newerOrder,
  })
  return {
    ...detail,
    canCheckout: !!detail.data && canCheckoutOrder(detail.data),
  }
}
