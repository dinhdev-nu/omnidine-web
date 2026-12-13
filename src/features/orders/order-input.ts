import {
  MAX_CART_LINES,
  MAX_ITEM_QUANTITY,
} from "@/features/menu/cart-selection"
import type { NewOrderItem, POSCreateInput } from "./order.types"

function text(value: unknown, length: number) {
  return (
    value == null || (typeof value === "string" && [...value].length <= length)
  )
}

function objectId(value: unknown) {
  return typeof value === "string" && /^[0-9a-f]{24}$/i.test(value)
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
}

function isItem(item: unknown): item is NewOrderItem {
  return (
    record(item) &&
    Object.keys(item).every((key) =>
      ["menu_item_id", "quantity", "notes"].includes(key)
    ) &&
    objectId(item.menu_item_id) &&
    text(item.notes, 2000) &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= MAX_ITEM_QUANTITY
  )
}

// Never submit price, actor, extra fields or another table's QR from storage.
export function isOrderInput(
  input: unknown,
  fields: string[]
): input is Record<string, unknown> & {
  request_id: string
  items: NewOrderItem[]
  notes?: string | null
} {
  const allowed = ["request_id", "items", "notes", ...fields]
  return (
    record(input) &&
    Object.keys(input).every((key) => allowed.includes(key)) &&
    typeof input.request_id === "string" &&
    text(input.notes, 2000) &&
    Array.isArray(input.items) &&
    input.items.length >= 1 &&
    input.items.length <= MAX_CART_LINES &&
    input.items.every(isItem)
  )
}

export function isPosInput(input: unknown): input is POSCreateInput {
  return (
    isOrderInput(input, [
      "order_type",
      "table_id",
      "customer_name",
      "customer_phone",
    ]) &&
    text(input.customer_name, 120) &&
    text(input.customer_phone, 30) &&
    (input.order_type === "dine_in"
      ? objectId(input.table_id)
      : input.order_type === "takeaway" && !("table_id" in input))
  )
}
