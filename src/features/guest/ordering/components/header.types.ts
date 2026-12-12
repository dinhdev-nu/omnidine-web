import type { OrderingNotification } from "../types"

export interface HeaderProps {
  isOperational?: boolean
  notifications?: OrderingNotification[]
  restaurantName?: string | null
  restaurantLogo?: string | null
  restaurantSlug?: string | null
}
