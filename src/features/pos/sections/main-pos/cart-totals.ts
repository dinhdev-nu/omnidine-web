import type { CartSelection } from "@/features/menu/cart-selection"

// BE rates have six decimal places. Round each charge half-up in VND.
function charge(base: bigint, rate: number) {
  const units = BigInt(Math.round(rate * 1_000_000))
  return (base * units + 500_000n) / 1_000_000n
}

export function previewCart(
  items: CartSelection[],
  taxRate: number,
  serviceRate: number
) {
  const subtotal = items.reduce(
    (sum, item) => sum + BigInt(item.price) * BigInt(item.quantity),
    0n
  )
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

export type CartPreview = NonNullable<ReturnType<typeof previewCart>>
