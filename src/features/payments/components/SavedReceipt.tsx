import { useCallback } from "react"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import type { Order } from "@/features/orders/order.types"
import { useResource } from "@/hooks/useResource"
import { getPayment, matchesPaidOrder } from "../payment.api"
import { Receipt } from "./Receipt"

interface Props {
  restaurantId: string
  paymentId: string | null
  order?: Order
  orderId?: string
  focusOnMount?: boolean
}

export function SavedReceipt({
  restaurantId,
  paymentId,
  order,
  orderId,
  focusOnMount,
}: Props) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!paymentId) throw new Error("Thiếu giao dịch.")
      return getPayment(restaurantId, paymentId, signal)
    },
    [restaurantId, paymentId]
  )
  const resource = useResource(paymentId ? load : null, false, "session", {
    rateKey: "payment/" + restaurantId + "/" + paymentId,
  })
  if (!paymentId)
    return (
      <p role="alert">
        Đơn đã thanh toán nhưng thiếu mã giao dịch. Hãy liên hệ quản lý.
      </p>
    )
  if (!resource.data)
    return <ResourceStateMessage resource={resource} label="biên nhận" />
  if (
    (order && !matchesPaidOrder(order, resource.data)) ||
    (orderId && resource.data.order_id !== orderId)
  )
    return (
      <p role="alert">Biên nhận không khớp với đơn. Hãy liên hệ quản lý.</p>
    )
  return <Receipt receipt={resource.data.receipt} focusOnMount={focusOnMount} />
}
