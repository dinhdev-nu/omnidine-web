import type { MenuItemFormData } from "./menu-item-modal.types"

export const STATUS_OPTIONS = [
  { value: "available", label: "Đang bán" },
  { value: "unavailable", label: "Tạm ngưng" },
]

export const DEFAULT_MENU_ITEM: MenuItemFormData = {
  name: "",
  description: "",
  price: "",
  sortOrder: "",
  category: "",
  status: "available",
}
