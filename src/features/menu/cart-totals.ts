import type { CartLine } from "./cart-selection"

// BE rates have six decimal places. Round each charge half-up in VND.
export function charge(base: bigint, rate: number) {
  const units = BigInt(Math.round(rate * 1_000_000))
  return (base * units + 500_000n) / 1_000_000n
}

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
