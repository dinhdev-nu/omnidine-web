import type {
  Order,
  OrderItem,
  OrderTotals,
} from "@/features/orders/order.types"
import type { DiningTable } from "@/features/tables/table.types"
import type { PageQuery } from "@/services/core/types"

export type CheckoutDraft = { notes?: string | null } & (
  | { method: "cash"; cash_tendered: number }
  | {
      method: "banking_transfer"
      reference_number: string
      confirmed_received: true
    }
)

export type CheckoutInput = CheckoutDraft & {
  idempotency_key: string
  expected_version: number
  expected_total: number
}

export type PaymentMethod = CheckoutDraft["method"]

export interface ListPaymentsQuery extends PageQuery {
  order_id?: string
  method?: PaymentMethod
  date?: string
}

interface PaymentDetails {
  payment_number: string
  order_id: string
  amount: number
  currency: "VND"
  method: PaymentMethod
  cash_tendered: number | null
  change_amount: number
  reference_number: string | null
  processed_at: string
}

export interface ReceiptSnapshot
  extends
    PaymentDetails,
    OrderTotals,
    Pick<Order, "order_number" | "order_type"> {
  payment_id: string
  restaurant: {
    id: string
    name: string
    address: string
    city: string
    phone: string | null
  }
  table: Order["table_snapshot"]
  items: (Pick<
    OrderItem,
    "item_name" | "unit_price" | "quantity" | "total_price" | "notes"
  > & { order_item_id: string })[]
  processed_by: { user_id: string; full_name: string }
}

export interface Payment extends PaymentDetails {
  id: string
  restaurant_id: string
  status: "completed"
  idempotency_key: string
  processed_by_user_id: string
  notes: string | null
  receipt: ReceiptSnapshot
  created_at: string
  updated_at: string
}

export interface CheckoutResult {
  order: Order
  payment: Payment
  table: DiningTable | null
  idempotent: boolean
}
