import type { CheckoutInput } from "./payment.types"

const uuidV4 =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i
const commonFields = [
  "idempotency_key",
  "expected_version",
  "expected_total",
  "notes",
  "method",
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isInteger(value: unknown, min: number): value is number {
  return (
    typeof value === "number" && Number.isSafeInteger(value) && value >= min
  )
}

// Pending requests restored from storage must obey the same whitelist as checkout.
export function isCheckoutInput(value: unknown): value is CheckoutInput {
  if (!isRecord(value)) return false
  const { idempotency_key, expected_version, expected_total, method, notes } =
    value
  if (
    typeof idempotency_key !== "string" ||
    !uuidV4.test(idempotency_key) ||
    !isInteger(expected_version, 0) ||
    !isInteger(expected_total, 1) ||
    (notes != null && (typeof notes !== "string" || [...notes].length > 2000))
  )
    return false

  const extra = Object.keys(value).filter((key) => !commonFields.includes(key))
  if (method === "cash") {
    return (
      isInteger(value.cash_tendered, expected_total) &&
      extra.every((key) => key === "cash_tendered")
    )
  }
  return (
    method === "banking_transfer" &&
    value.confirmed_received === true &&
    typeof value.reference_number === "string" &&
    value.reference_number.trim().length > 0 &&
    [...value.reference_number.trim()].length <= 120 &&
    extra.every(
      (key) => key === "reference_number" || key === "confirmed_received"
    )
  )
}
