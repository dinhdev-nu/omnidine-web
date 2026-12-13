import type { MenuCatalogData } from "@/features/menu/menu.types"
import type { NewOrderItem } from "@/features/orders/order.types"
import type { HoursSlot } from "@/features/restaurants/restaurant.types"

export interface PublicRestaurantDetail {
  id: string
  name: string
  slug: string
  address: string
  city: string
  phone: string | null
  description: string | null
  logo_url: string | null
  operating_hours: HoursSlot[] | null
  currency: "VND"
  tax_rate: number
  service_charge_rate: number
  ordering: {
    can_order: boolean
    reason:
      | "unpublished"
      | "owner_closed"
      | "suspended"
      | "table_inactive"
      | "table_busy"
      | "no_saleable_items"
      | null
  }
}

export interface PublicMenu extends MenuCatalogData {
  restaurant: PublicRestaurantDetail
}

export interface PublicTableContext {
  restaurant: PublicRestaurantDetail
  table: { id: string; table_number: string; name: string | null }
  ordering: PublicRestaurantDetail["ordering"]
}

export interface QRCreateInput {
  request_id: string
  qr_code: string
  items: NewOrderItem[]
  notes?: string | null
}

export interface PublicOrderAcknowledgment {
  id: string
  order_number: string
  table: { table_number: string; name: string | null }
  status: "pending"
  total_amount: number
  currency: "VND"
  created_at: string
}
