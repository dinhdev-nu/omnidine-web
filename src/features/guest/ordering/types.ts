import type { MenuCatalogData } from "@/features/menu/menu.types"
export type NotificationType = "success" | "warning" | "error" | "info"

export interface OrderingNotification {
  id: number
  type: NotificationType
  message: string
  time: string
  orderId?: string
}

export interface PublicMenu extends MenuCatalogData {
  restaurant: {
    id: string
    name: string
    logo_url: string | null
    ordering: { can_order: boolean }
  }
}

export interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  note?: string
}
