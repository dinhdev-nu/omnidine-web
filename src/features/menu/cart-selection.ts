import type { CatalogItem } from "./menu.types"

// Only unsent selections use live menu data. The initial name and price
// identify removed items and price changes without mutating the draft.
export interface CartSelection {
  id: string
  name: string
  price: number
  quantity: number
  note?: string
}

export function addSelection(lines: CartSelection[], item: CatalogItem) {
  if (!item.is_available) return lines
  const { id, name, base_price: price } = item
  if (!lines.some((line) => line.id === id)) {
    return [...lines, { id, name, price, quantity: 1 }]
  }
  return lines.map((line) =>
    line.id === id ? { ...line, quantity: line.quantity + 1 } : line
  )
}

export function resolveSelection(
  lines: CartSelection[],
  menu: CatalogItem[],
  canOrder: boolean
) {
  if (!lines.length) return []
  const catalog = new Map(menu.map((item) => [item.id, item]))
  return lines.map((line) => {
    const item = catalog.get(line.id)
    const available = !!item?.is_available
    const price = item?.base_price ?? line.price
    return {
      ...line,
      name: item?.name ?? line.name,
      price,
      previousPrice: line.price !== price ? line.price : undefined,
      available,
      canIncrease: available && canOrder,
    }
  })
}

export type CartLine = ReturnType<typeof resolveSelection>[number]

export function canSetQuantity(
  lines: CartLine[],
  id: string,
  quantity: number
) {
  const line = lines.find((item) => item.id === id)
  return !!line && (quantity <= line.quantity || line.canIncrease)
}
