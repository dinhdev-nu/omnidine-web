import { charge } from "@/lib/money"
import { parseObjectId } from "@/lib/query"
import type { Payment, ReceiptSnapshot } from "./payment.types"

function text(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
}

function nullableText(value: unknown) {
  return value === null || typeof value === "string"
}

function objectId(value: unknown) {
  return typeof value === "string" && !!parseObjectId(value)
}

// Check the frozen lines, never the current menu. A cancelled line does not
// belong to the receipt even if the order still carries it.
function validLines({ items, subtotal }: ReceiptSnapshot) {
  if (!Array.isArray(items) || !items.length || items.length > 1000)
    return false
  const ids = new Set<string>()
  let sum = 0
  for (const line of items) {
    if (
      !line ||
      !objectId(line.order_item_id) ||
      ids.has(line.order_item_id) ||
      "status" in line ||
      !text(line.item_name) ||
      !nullableText(line.notes) ||
      !Number.isSafeInteger(line.unit_price) ||
      line.unit_price <= 0 ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 99 ||
      line.total_price !== line.quantity * line.unit_price
    )
      return false
    ids.add(line.order_item_id)
    sum += line.total_price
  }
  return Number.isSafeInteger(sum) && sum === subtotal
}

function matchesCharge(base: number, rate: number, amount: number) {
  return (
    Number.isFinite(rate) &&
    rate >= 0 &&
    rate <= 1 &&
    Number(rate.toFixed(6)) === rate &&
    Number(charge(BigInt(base), rate)) === amount
  )
}

function validTotals(receipt: ReceiptSnapshot) {
  const { subtotal, discount_amount, discount_type, discount_value } = receipt
  if (
    !Number.isSafeInteger(discount_amount) ||
    discount_amount < 0 ||
    discount_amount >= subtotal
  )
    return false
  const base = subtotal - discount_amount
  return (
    ((discount_type === "none" &&
      discount_value === 0 &&
      discount_amount === 0) ||
      (discount_type === "fixed" && discount_amount === discount_value) ||
      (discount_type === "percent" &&
        matchesCharge(subtotal, discount_value, discount_amount))) &&
    matchesCharge(base, receipt.tax_rate, receipt.tax_amount) &&
    matchesCharge(
      base,
      receipt.service_charge_rate,
      receipt.service_charge_amount
    ) &&
    base + receipt.tax_amount + receipt.service_charge_amount ===
      receipt.total_amount
  )
}

function validTender({
  method,
  cash_tendered,
  amount,
  reference_number,
  change_amount,
}: Payment) {
  if (method === "cash") {
    return (
      reference_number === null &&
      cash_tendered !== null &&
      Number.isSafeInteger(cash_tendered) &&
      cash_tendered >= amount &&
      change_amount === cash_tendered - amount
    )
  }
  return (
    method === "banking_transfer" &&
    cash_tendered === null &&
    change_amount === 0 &&
    text(reference_number)
  )
}

function validTable({ order_type, table }: ReceiptSnapshot) {
  return order_type === "takeaway"
    ? table === null
    : order_type === "dine_in" &&
        text(table?.table_number) &&
        nullableText(table?.name)
}

export function validPayment(
  payment: Payment,
  restaurantId: string,
  dayStart?: number
) {
  if (
    !payment?.receipt ||
    typeof payment.receipt !== "object" ||
    typeof payment.processed_at !== "string"
  )
    return false
  const processed = Date.parse(payment.processed_at)
  if (
    !Number.isFinite(processed) ||
    (dayStart !== undefined &&
      !(processed >= dayStart && processed < dayStart + 86_400_000))
  )
    return false
  return (
    objectId(payment.id) &&
    objectId(payment.processed_by_user_id) &&
    text(payment.idempotency_key) &&
    payment.restaurant_id === restaurantId &&
    objectId(payment.order_id) &&
    payment.status === "completed" &&
    Number.isSafeInteger(payment.amount) &&
    payment.amount > 0 &&
    payment.currency === "VND" &&
    text(payment.payment_number) &&
    validTender(payment) &&
    validReceipt(payment)
  )
}

function validReceipt(payment: Payment) {
  const { receipt } = payment
  return (
    !("table_snapshot" in receipt) &&
    receipt.payment_id === payment.id &&
    receipt.restaurant?.id === payment.restaurant_id &&
    receipt.payment_number === payment.payment_number &&
    receipt.order_id === payment.order_id &&
    receipt.amount === payment.amount &&
    receipt.total_amount === payment.amount &&
    receipt.currency === payment.currency &&
    receipt.method === payment.method &&
    receipt.cash_tendered === payment.cash_tendered &&
    receipt.change_amount === payment.change_amount &&
    receipt.reference_number === payment.reference_number &&
    receipt.processed_by?.user_id === payment.processed_by_user_id &&
    receipt.processed_at === payment.processed_at &&
    text(receipt.order_number) &&
    text(receipt.processed_by.full_name) &&
    text(receipt.restaurant.name) &&
    text(receipt.restaurant.address) &&
    text(receipt.restaurant.city) &&
    nullableText(receipt.restaurant.phone) &&
    validTable(receipt) &&
    validLines(receipt) &&
    validTotals(receipt)
  )
}
