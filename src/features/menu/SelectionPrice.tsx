import { formatMoney } from "@/lib/format"
import type { CartLine } from "./cart-selection"

export function SelectionPrice({ item }: { item: CartLine }) {
  if (!item.available)
    return (
      <p role="status" className="text-sm text-red-700">
        Món này đã ngừng bán.
      </p>
    )

  return (
    <>
      <p className="text-xs text-foreground tabular-nums">
        {formatMoney(item.price)} × {item.quantity}
      </p>
      {item.previousPrice !== undefined && (
        <p role="status" className="text-xs text-primary">
          Giá đã đổi từ {formatMoney(item.previousPrice)}
        </p>
      )}
    </>
  )
}
