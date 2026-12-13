import { useState } from "react"
import type { Order } from "@/features/orders/order.types"
import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import { useCreateAttempt } from "@/hooks/useCreateAttempt"
import { getRetryIn, recordRateLimit } from "@/hooks/read-limit"
import type { ResourceState } from "@/hooks/useResource"
import { checkoutAttemptKey } from "@/lib/pending-attempt"
import { toAppError } from "@/services/core/error"
import { useSessionStore } from "@/stores/session-store"
import {
  checkoutOrder,
  listPayments,
  matchesPaidOrder,
  matchesIntent,
} from "../payment.api"
import type { CheckoutDraft, CheckoutInput, Payment } from "../payment.types"
import { explainPaymentError } from "../payment-errors"
import { isCheckoutInput } from "../payment-input"

export interface CheckoutProps {
  restaurantId: string
  slug: string
  orderId: string
  detail: ResourceState<Order> & {
    canCheckout: boolean
    replace: (order: Order) => void
  }
  refreshPos: () => void
  refreshing: boolean
}

export type Checkout = ReturnType<typeof useCheckout>

export function useCheckout({
  restaurantId,
  slug,
  orderId,
  detail,
  refreshPos,
  refreshing,
}: CheckoutProps) {
  const userId = useSessionStore((s) => s.user?.id)
  const generation = useSessionStore((s) => s.sessionGeneration)
  const order = detail.data
  const [review, setReview] = useState(false)
  const blocked = refreshing || detail.loading || !!detail.error || !userId

  function refresh() {
    void detail.refresh()
    refreshPos()
  }

  const attempt = useCreateAttempt<
    CheckoutDraft,
    CheckoutInput,
    { payment: Payment; order: Order }
  >({
    scope: userId ? checkoutAttemptKey(userId, restaurantId, orderId) : null,
    generation,
    subject: "giao dịch",
    build(draft, idempotency_key) {
      if (!order || !detail.canCheckout)
        throw new Error("Đơn chưa thể thanh toán.")
      return {
        ...draft,
        idempotency_key,
        expected_version: order.version,
        expected_total: order.total_amount,
      }
    },
    validate: isCheckoutInput,
    async send(input) {
      const result = await trackRestaurantChange(
        checkoutOrder(restaurantId, orderId, input),
        slug
      )
      if (result.payment.processed_by_user_id !== userId)
        throw { reason: "RESULT_UNKNOWN" }
      return result
    },
    async find(key, signal, input) {
      await waitForRestaurantChanges(signal, slug)
      const rateKey = "payments/" + restaurantId
      const retryAfter = getRetryIn(rateKey, generation)
      if (retryAfter) throw { status: 429, retryAfter }
      const list = await listPayments(
        restaurantId,
        { order_id: orderId, limit: 1 },
        signal
      ).catch((cause) => {
        const error = toAppError(cause)
        if (error.status === 429)
          recordRateLimit(rateKey, error.retryAfter ?? 60, generation)
        throw cause
      })
      const payment = list.data[0]
      if (!payment) return null
      const paid = await detail.refresh()
      signal.throwIfAborted()
      if (!paid || !matchesPaidOrder(paid, payment))
        throw { reason: "PAYMENT_ORDER_MISMATCH" }
      if (
        payment.idempotency_key !== key ||
        payment.processed_by_user_id !== userId ||
        (input && !matchesIntent(paid, payment, input))
      )
        throw { status: 409, reason: "IDEMPOTENCY_KEY_REUSED" }
      return { payment, order: paid }
    },
    explain: explainPaymentError,
    onConflict() {
      setReview(true)
      refresh()
    },
  })
  async function settle(request: ReturnType<typeof attempt.retry>) {
    const result = await request
    if (!result) return
    detail.replace(result.order)
    // A replay refers to the old order. Read the current occupancy even if
    // the original checkout response said that the table was available.
    refreshPos()
  }
  return {
    ...attempt,
    blocked,
    review,
    submit: async (draft: CheckoutDraft) => {
      if (!blocked && !review && detail.canCheckout)
        await settle(attempt.submit(draft))
    },
    retry: () => settle(attempt.retry()),
    check: () => settle(attempt.check()),
    acknowledge() {
      if (attempt.pending && !attempt.endReview()) return
      setReview(false)
      attempt.reset()
      if (attempt.pending) refresh()
    },
  }
}
