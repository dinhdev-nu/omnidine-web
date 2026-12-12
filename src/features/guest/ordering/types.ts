import type { MenuCatalogData } from "@/features/menu/menu.types"
import type { PublicRestaurantDetail } from "@/types/domain/restaurant"

export interface PublicMenu extends MenuCatalogData {
  restaurant: PublicRestaurantDetail
}

export interface PublicTableContext {
  restaurant: PublicRestaurantDetail
  table: { id: string; table_number: string; name: string | null }
  ordering: PublicRestaurantDetail["ordering"]
}

export interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  note?: string
}
