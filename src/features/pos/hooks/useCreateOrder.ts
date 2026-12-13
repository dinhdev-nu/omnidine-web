import { createPosOrder, listOrders } from "@/features/orders/order.api"
import { explainOrderError } from "@/features/orders/order-errors"
import { isPosInput } from "@/features/orders/order-input"
import type { Order, POSCreateInput } from "@/features/orders/order.types"
import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import { getRetryIn, recordRateLimit } from "@/hooks/read-limit"
import { useCreateAttempt } from "@/hooks/useCreateAttempt"
import { posAttemptKey } from "@/lib/pending-attempt"
import { toAppError } from "@/services/core/error"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"

type Draft<T> = T extends unknown ? Omit<T, "request_id"> : never

export function useCreateOrder(
  restaurantId: string,
  slug: string,
  onConflict: () => void
) {
  const userId = useSessionStore((state) => state.user?.id)
  const generation = useSessionStore((state) => state.sessionGeneration)
  const rateKey = "orders/" + restaurantId

  return useCreateAttempt<Draft<POSCreateInput>, POSCreateInput, Order>({
    scope: userId && restaurantId ? posAttemptKey(userId, restaurantId) : null,
    generation,
    build: (draft, request_id) => ({ ...draft, request_id }),
    validate: isPosInput,
    send: (payload) =>
      trackRestaurantChange(createPosOrder(restaurantId, payload), slug),
    async find(request_id, signal) {
      await waitForRestaurantChanges(signal, slug)
      if (!isCurrentSession(generation)) return null
      const retryAfter = getRetryIn(rateKey, generation)
      if (retryAfter) throw { status: 429, retryAfter }
      const { data } = await listOrders(
        restaurantId,
        {
          request_id,
          limit: 1,
        },
        signal
      ).catch((cause) => {
        const error = toAppError(cause)
        if (error.status === 429)
          recordRateLimit(rateKey, error.retryAfter ?? 60, generation)
        throw cause
      })
      const order = data[0]
      if (!order) return null
      if (
        order.restaurant_id !== restaurantId ||
        order.request_id !== request_id ||
        order.source !== "pos" ||
        order.created_by_user_id !== userId
      )
        throw { status: 409, reason: "IDEMPOTENCY_KEY_REUSED" }
      return order
    },
    explain: explainOrderError,
    onConflict,
  })
}
