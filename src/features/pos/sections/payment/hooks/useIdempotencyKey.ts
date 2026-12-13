import { useMemo } from "react"
import type { Order } from "@/features/orders/order.types"
import { generateIdempotencyKey } from "../utils/payment"

export function useIdempotencyKey(
  restaurantId: string,
  orderData: Order | null
): string {
  return useMemo(() => {
    if (!restaurantId || !orderData?.id) {
      return ""
    }

    return generateIdempotencyKey()
  }, [restaurantId, orderData?.id])
}
