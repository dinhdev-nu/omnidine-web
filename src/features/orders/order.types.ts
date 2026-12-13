import type { ResourceState } from "@/hooks/useResource"
import type { Page, PageQuery } from "@/services/core/types"

export type OrderFeed = ResourceState<Page<Order>>
export type OrderType = "dine_in" | "takeaway"
export type OrderStatus = "pending" | "confirmed" | "completed" | "cancelled"
export type OrderItemStatus =
  | "pending"
  | "preparing"
  | "ready"
  | "served"
  | "cancelled"
export type DiscountType = "none" | "fixed" | "percent"

export interface NewOrderItem {
  menu_item_id: string
  quantity: number
  notes?: string | null
}

export type POSCreateInput = {
  request_id: string
  items: NewOrderItem[]
  customer_name?: string | null
  customer_phone?: string | null
  notes?: string | null
} & (
  | { order_type: "dine_in"; table_id: string }
  | { order_type: "takeaway"; table_id?: never }
)

export interface ListOrdersQuery extends PageQuery {
  status?: OrderStatus
  order_type?: OrderType
  table_id?: string
  date?: string
  request_id?: string
}

interface Cancellation {
  cancelled_by_user_id: string | null
  cancelled_at: string | null
  cancel_reason: string | null
}

export interface OrderItem extends NewOrderItem, Cancellation {
  id: string
  item_name: string
  unit_price: number
  total_price: number
  notes: string | null
  status: OrderItemStatus
}

export interface OrderTotals {
  subtotal: number
  discount_type: DiscountType
  discount_value: number
  discount_amount: number
  tax_rate: number
  service_charge_rate: number
  tax_amount: number
  service_charge_amount: number
  total_amount: number
}

export interface Order extends Cancellation, OrderTotals {
  id: string
  restaurant_id: string
  order_number: string
  order_type: OrderType
  source: "pos" | "qr"
  request_id: string
  table_id: string | null
  table_snapshot: { table_number: string; name: string | null } | null
  customer_name: string | null
  customer_phone: string | null
  notes: string | null
  status: OrderStatus
  payment_status: "unpaid" | "paid"
  version: number
  payment_id: string | null
  items: OrderItem[]
  currency: "VND"
  created_by_user_id: string | null
  confirmed_by_user_id: string | null
  confirmed_at: string | null
  discount_by_user_id: string | null
  discount_reason: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export type OrderChange =
  | { kind: "confirm" }
  | { kind: "cancel"; cancel_reason: string }
  | { kind: "add"; items: NewOrderItem[] }
  | { kind: "edit"; itemId: string; quantity?: number; notes?: string | null }
  | {
      kind: "progress"
      itemId: string
      status: "preparing" | "ready" | "served"
    }
  | { kind: "cancelItem"; itemId: string; cancel_reason: string }
  | {
      kind: "discount"
      discount_type: DiscountType
      discount_value: number
      discount_reason: string
    }
