import type { Order } from "@/features/orders/order.types"
import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import { isCheckoutInput } from "./payment-input"
import type {
  CheckoutInput,
  CheckoutResult,
  ListPaymentsQuery,
  Payment,
} from "./payment.types"

const paymentsPath = (restaurantId: string) =>
  `/restaurants/${restaurantId}/payments`

// A mismatched receipt is never proof that checkout succeeded.
function invalidPayment(): never {
  throw Object.assign(new Error("Không thể xác minh biên nhận."), {
    reason: "RESULT_UNKNOWN",
  })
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
    typeof reference_number === "string" &&
    !!reference_number.trim()
  )
}

function checkPayment(payment: Payment, restaurantId: string) {
  const { receipt } = payment
  if (
    !payment.id ||
    !payment.processed_by_user_id ||
    !payment.idempotency_key ||
    !validTender(payment) ||
    payment.restaurant_id !== restaurantId ||
    !payment.order_id ||
    payment.status !== "completed" ||
    !Number.isSafeInteger(payment.amount) ||
    payment.amount <= 0 ||
    payment.currency !== "VND" ||
    !payment.payment_number ||
    !Number.isFinite(Date.parse(payment.processed_at)) ||
    receipt?.payment_id !== payment.id ||
    receipt.restaurant?.id !== restaurantId ||
    receipt.payment_number !== payment.payment_number ||
    receipt.order_id !== payment.order_id ||
    receipt.amount !== payment.amount ||
    receipt.total_amount !== payment.amount ||
    receipt.currency !== payment.currency ||
    receipt.method !== payment.method ||
    receipt.cash_tendered !== payment.cash_tendered ||
    receipt.change_amount !== payment.change_amount ||
    receipt.reference_number !== payment.reference_number ||
    receipt.processed_by?.user_id !== payment.processed_by_user_id ||
    receipt.processed_at !== payment.processed_at ||
    !Array.isArray(receipt.items) ||
    !receipt.items.length ||
    !receipt.order_number ||
    !receipt.restaurant.name ||
    !receipt.processed_by.full_name
  )
    invalidPayment()
}

export async function listPayments(
  restaurantId: string,
  query: ListPaymentsQuery = {},
  signal?: AbortSignal
): Promise<Page<Payment>> {
  const response = await apiClient.get<ApiSuccessResponse<Page<Payment>>>(
    paymentsPath(restaurantId),
    { params: query, signal }
  )
  const page = unwrapResponseData(response)
  for (const payment of page.data) {
    checkPayment(payment, restaurantId)
    if (
      (query.order_id && query.order_id !== payment.order_id) ||
      (query.method && query.method !== payment.method)
    )
      invalidPayment()
  }
  return page
}

export async function getPayment(
  restaurantId: string,
  paymentId: string,
  signal?: AbortSignal
): Promise<Payment> {
  const response = await apiClient.get<ApiSuccessResponse<Payment>>(
    `${paymentsPath(restaurantId)}/${encodeURIComponent(paymentId)}`,
    { signal }
  )
  const payment = unwrapResponseData(response)
  checkPayment(payment, restaurantId)
  if (payment.id !== paymentId) invalidPayment()
  return payment
}

export function matchesPaidOrder(order: Order, payment: Payment) {
  return (
    order.restaurant_id === payment.restaurant_id &&
    order.id === payment.order_id &&
    order.status === "completed" &&
    order.payment_status === "paid" &&
    order.payment_id === payment.id &&
    order.total_amount === payment.amount &&
    order.order_number === payment.receipt.order_number &&
    order.order_type === payment.receipt.order_type
  )
}

export function matchesIntent(
  order: Order,
  payment: Payment,
  input: CheckoutInput
) {
  return (
    order.version === input.expected_version + 1 &&
    payment.amount === input.expected_total &&
    payment.idempotency_key === input.idempotency_key.toLowerCase() &&
    payment.method === input.method &&
    payment.notes === (input.notes ?? null) &&
    (input.method === "cash"
      ? payment.cash_tendered === input.cash_tendered
      : payment.reference_number === input.reference_number.trim())
  )
}

// Replays deliberately omit the table, which may already have a new order.
function validTable({ idempotent, order, table }: CheckoutResult) {
  if (idempotent || order.order_type === "takeaway") return table === null
  return (
    table?.restaurant_id === order.restaurant_id &&
    table.id === order.table_id &&
    table.status === "available" &&
    table.active_order_id === null
  )
}

export async function checkoutOrder(
  restaurantId: string,
  orderId: string,
  input: CheckoutInput
): Promise<CheckoutResult> {
  if (!isCheckoutInput(input))
    throw Object.assign(new Error("Yêu cầu thanh toán không hợp lệ."), {
      status: 400,
    })
  const response = await apiClient.post<ApiSuccessResponse<CheckoutResult>>(
    `/restaurants/${restaurantId}/orders/${encodeURIComponent(orderId)}/payments`,
    input
  )
  const result = unwrapResponseData(response)
  const { payment, order, idempotent } = result
  checkPayment(payment, restaurantId)
  if (
    order.id !== orderId ||
    !matchesPaidOrder(order, payment) ||
    !matchesIntent(order, payment, input) ||
    typeof idempotent !== "boolean" ||
    !validTable(result)
  )
    invalidPayment()
  return result
}
