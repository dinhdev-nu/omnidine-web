import type { Order } from "./order.types"

export function newerOrder(previous: Order, incoming: Order) {
  return previous.id === incoming.id && previous.version > incoming.version
    ? previous
    : incoming
}

export function canCheckoutOrder(order: Order) {
  return (
    order.status === "confirmed" &&
    order.payment_status === "unpaid" &&
    !order.payment_id &&
    order.total_amount > 0 &&
    order.items.some((item) => item.status === "served") &&
    order.items.every(
      (item) => item.status === "served" || item.status === "cancelled"
    )
  )
}
