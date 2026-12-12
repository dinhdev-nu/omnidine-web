export type NotificationType = "success" | "warning" | "error" | "info"

export interface OrderingNotification {
  id: number
  type: NotificationType
  message: string
  time: string
  orderId?: string
}

export interface OrderingMenuItem {
  id: string
  name: string
  price: number
  category: string
  image?: string
  description?: string
  stock_quantity?: number
  status?: "available" | "unavailable"
  icon?: string
}

export interface CartItem extends OrderingMenuItem {
  quantity: number
  note?: string
}

export interface TableOption {
  value: string
  label: string
}
