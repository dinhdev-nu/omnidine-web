import { charge } from "@/lib/money"
import type { CartLine } from "./cart-selection"

export function previewCart(
  items: CartLine[],
  taxRate: number,
  serviceRate: number
) {
  let subtotal = 0n
  for (const item of items) {
    if (!item.available || item.lineTotal === undefined) return null
    subtotal += item.lineTotal
  }
  const tax = charge(subtotal, taxRate)
  const service = charge(subtotal, serviceRate)
  const total = subtotal + tax + service
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) return null
  return {
    subtotal: Number(subtotal),
    tax: Number(tax),
    service: Number(service),
    total: Number(total),
    taxRate,
    serviceRate,
  }
}
