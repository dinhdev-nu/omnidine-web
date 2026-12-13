import type { CatalogItem } from "./menu.types"

export const MAX_CART_LINES = 100
export const MAX_ITEM_QUANTITY = 99

// Only unsent selections use live menu data. The initial name and price
// identify removed items and price changes without mutating the draft.
export interface CartSelection {
  id: string
  name: string
  price: number
  quantity: number
  note?: string
}

export type LineChange = { quantity: number } | { note: string }

export function selectionLimit(lines: CartSelection[], id: string) {
  const line = lines.find((entry) => entry.id === id)
  if (line && line.quantity >= MAX_ITEM_QUANTITY)
    return "Mỗi món được chọn tối đa " + MAX_ITEM_QUANTITY + " suất."
  if (!line && lines.length >= MAX_CART_LINES)
    return "Một đơn có tối đa " + MAX_CART_LINES + " dòng món."
}

export function addSelection(lines: CartSelection[], item: CatalogItem) {
  if (!item.is_available) return lines
  const { id, name, base_price: price } = item
  if (!lines.some((line) => line.id === id)) {
    if (lines.length >= MAX_CART_LINES) return lines
    return [...lines, { id, name, price, quantity: 1 }]
  }
  return lines.map((line) =>
    line.id === id && line.quantity < MAX_ITEM_QUANTITY
      ? { ...line, quantity: line.quantity + 1 }
      : line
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
      canIncrease: available && canOrder && line.quantity < MAX_ITEM_QUANTITY,
    }
  })
}

export type CartLine = ReturnType<typeof resolveSelection>[number]

export function updateSelection(
  lines: CartSelection[],
  id: string,
  patch: LineChange
) {
  return lines.map((line) => (line.id === id ? { ...line, ...patch } : line))
}

export function canSetQuantity(
  lines: CartLine[],
  id: string,
  quantity: number
) {
  const line = lines.find((item) => item.id === id)
  return (
    !!line &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= MAX_ITEM_QUANTITY &&
    (quantity <= line.quantity || line.canIncrease)
  )
}

export function toNewOrderItems(lines: CartSelection[]) {
  return lines.map(({ id, quantity, note }) => {
    const notes = note?.trim()
    return { menu_item_id: id, quantity, ...(notes && { notes }) }
  })
}
