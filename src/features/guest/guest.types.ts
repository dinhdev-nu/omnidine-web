import type { MenuCatalogData } from "@/features/menu/menu.types"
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
