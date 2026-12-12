import type { MenuCatalogData } from "@/features/menu/menu.types"
import type { Restaurant } from "@/features/restaurants/restaurant.types"

export type PosCapability =
  | "manage_restaurant"
  | "manage_menu"
  | "toggle_availability"
  | "manage_tables"
  | "manage_staff"
  | "operate_orders"
  | "checkout"
  | "view_report"

export interface PosInitData extends MenuCatalogData {
  restaurant: Restaurant
  role: "owner" | "staff"
  membership_id: string | null
  capabilities: PosCapability[]
  receiving: {
    can_order: boolean
    reason: "owner_closed" | "suspended" | "no_saleable_items" | null
  }
  tables: Array<{
    id: string
    table_number: string
    name: string | null
    capacity: number
    status: "available" | "occupied"
    is_active: boolean
  }>
}
