import { useCallback } from "react"
import { waitForRestaurantChanges } from "@/features/restaurants/restaurant.api"
import { useResource } from "@/hooks/useResource"
import type { Page } from "@/services/core/types"
import { listOrders } from "../order.api"
import type { ListOrdersQuery, Order } from "../order.types"

export const pendingQuery = { status: "pending", page: 1, limit: 20 } as const

export const pendingCountQuery = { ...pendingQuery, limit: 1 } as const

export function newerOrder(previous: Order, incoming: Order) {
  return previous.id === incoming.id && previous.version > incoming.version
    ? previous
    : incoming
}

function mergePage(previous: Page<Order>, incoming: Page<Order>) {
  const known = new Map(previous.data.map((order) => [order.id, order]))
  return {
    ...incoming,
    data: incoming.data.map((order) => {
      const current = known.get(order.id)
      return current ? newerOrder(current, order) : order
    }),
  }
}

export function useOrders(
  restaurantId: string | undefined,
  slug: string,
  query: ListOrdersQuery
) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!restaurantId) throw new Error("Thiếu nhà hàng")
      await waitForRestaurantChanges(signal, slug)
      return listOrders(restaurantId, query, signal)
    },
    [restaurantId, query, slug]
  )
  return useResource(restaurantId ? load : null, true, "session", {
    pollIntervalMs: 5000,
    rateKey: "orders/" + restaurantId,
    reconcile: mergePage,
  })
}
