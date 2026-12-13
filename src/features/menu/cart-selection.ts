import type { NewOrderItem } from "@/features/orders/order.types"
import type { CatalogItem } from "./menu.types"

export const MAX_CART_LINES = 100
export const MAX_ITEM_QUANTITY = 99

// A menu item may appear on several independently editable lines.
// lineId is local to the draft and never part of the API payload.
export interface CartSelection {
  lineId: number
  menuItemId: string
  name: string
  price?: number
  quantity: number
  note?: string
}

export type LineChange = { quantity: number } | { note: string }

export function restoreSelection(
  menu: CatalogItem[],
  items: NewOrderItem[]
): CartSelection[] {
  const catalog = new Map(menu.map((item) => [item.id, item]))
  return items.map(({ menu_item_id, quantity, notes }, index) => {
    const item = catalog.get(menu_item_id)
    return {
      lineId: index + 1,
      menuItemId: menu_item_id,
      name: item?.name ?? "Món không còn trong thực đơn",
      price: item?.base_price,
      quantity,
      note: notes ?? "",
    }
  })
}

export function selectionLimit(lines: CartSelection[]) {
  if (lines.length >= MAX_CART_LINES)
    return "Một đơn có tối đa " + MAX_CART_LINES + " dòng món."
}

export function addSelection(lines: CartSelection[], item: CatalogItem) {
  if (!item.is_available || lines.length >= MAX_CART_LINES) return lines
  const lineId = (lines.at(-1)?.lineId ?? 0) + 1
  return [
    ...lines,
    {
      lineId,
      menuItemId: item.id,
      name: item.name,
      price: item.base_price,
      quantity: 1,
    },
  ]
}

export function resolveSelection(
  lines: CartSelection[],
  menu: CatalogItem[],
  canOrder: boolean
) {
  if (!lines.length) return []
  const catalog = new Map(menu.map((item) => [item.id, item]))
  return lines.map((line) => {
    const item = catalog.get(line.menuItemId)
    const available = !!item?.is_available
    const price = item?.base_price ?? line.price
    return {
      ...line,
      name: item?.name ?? line.name,
      price,
      lineTotal:
        price === undefined ? undefined : BigInt(price) * BigInt(line.quantity),
      previousPrice: line.price !== price ? line.price : undefined,
      available,
      canIncrease: available && canOrder && line.quantity < MAX_ITEM_QUANTITY,
    }
  })
}

export type CartLine = ReturnType<typeof resolveSelection>[number]

export function updateSelection(
  lines: CartSelection[],
  lineId: number,
  patch: LineChange
) {
  return lines.map((line) =>
    line.lineId === lineId ? { ...line, ...patch } : line
  )
}

export function canSetQuantity(
  lines: CartLine[],
  lineId: number,
  quantity: number
) {
  const line = lines.find((item) => item.lineId === lineId)
  return (
    !!line &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= MAX_ITEM_QUANTITY &&
    (quantity <= line.quantity || line.canIncrease)
  )
}

export function toNewOrderItems(lines: CartSelection[]): NewOrderItem[] {
  return lines.map(({ menuItemId, quantity, note }) => {
    const notes = note?.trim()
    return { menu_item_id: menuItemId, quantity, ...(notes && { notes }) }
  })
}
