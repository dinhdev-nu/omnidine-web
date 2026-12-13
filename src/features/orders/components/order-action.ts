import { charge } from "@/features/menu/cart-totals"
import { parseRate } from "@/lib/format"
import type { OrderChange, OrderItem } from "../order.types"

export type OrderAction =
  | { kind: "cancel" | "add" | "discount" }
  | { kind: "edit" | "cancelItem"; item: OrderItem }

export interface FormError {
  field: "reason" | "discount_value" | "quantity"
  message: string
}

function discount(
  data: FormData,
  reason: string,
  subtotal: number
): OrderChange | FormError {
  const type = data.get("discount_type")
  const input = String(data.get("discount_value") ?? "").trim()
  const field = "discount_value"
  let value = 0
  if (type === "percent") {
    const rate = parseRate(input)
    if (rate === undefined || rate >= 1)
      return { field, message: "Nhập tỷ lệ từ 0 đến 99,9999%." }
    value = rate
  } else if (type === "fixed") {
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(Number(input)))
      return { field, message: "Nhập số tiền nguyên không âm." }
    value = Number(input)
  } else if (type !== "none")
    return { field, message: "Vui lòng chọn loại giảm giá." }

  const amount =
    type === "percent" ? charge(BigInt(subtotal), value) : BigInt(value)
  if (amount >= BigInt(subtotal))
    return {
      field,
      message: "Mức giảm sau khi làm tròn phải nhỏ hơn tiền tạm tính.",
    }
  return {
    kind: "discount",
    discount_type: type,
    discount_value: value,
    discount_reason: reason,
  }
}

// Quantity, required options and field lengths are validated by the form.
export function readOrderChange(
  action: OrderAction,
  data: FormData,
  subtotal: number
): OrderChange | FormError {
  if (action.kind === "add") {
    const notes = data.getAll("notes")
    const quantities = data.getAll("quantity")
    return {
      kind: "add",
      items: data.getAll("menu_item_id").map((value, i) => ({
        menu_item_id: String(value),
        quantity: Number(quantities[i]),
        notes: String(notes[i]).trim() || undefined,
      })),
    }
  }
  if (action.kind === "edit") {
    const { item } = action
    const quantity = Number(data.get("quantity"))
    const notes = String(data.get("notes") ?? "")
    const change: OrderChange = { kind: "edit", itemId: item.id }
    if (quantity !== item.quantity) change.quantity = quantity
    if (notes !== (item.notes ?? "").replace(/\r\n?/g, "\n"))
      change.notes = notes.trim() || null
    if (change.quantity === undefined && change.notes === undefined)
      return {
        field: "quantity",
        message: "Hãy sửa số lượng hoặc ghi chú trước khi lưu.",
      }
    return change
  }
  const reason = String(data.get("reason") ?? "").trim()
  if (!reason) return { field: "reason", message: "Vui lòng nhập lý do." }
  if (action.kind === "discount") return discount(data, reason, subtotal)
  if (action.kind === "cancelItem")
    return { kind: "cancelItem", itemId: action.item.id, cancel_reason: reason }
  return { kind: "cancel", cancel_reason: reason }
}
