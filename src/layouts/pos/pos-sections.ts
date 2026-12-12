import type { PosCapability } from "@/features/pos/pos.types"

export const POS_SECTIONS = [
  {
    path: "",
    label: "Bán hàng",
    icon: "Monitor",
    capability: "operate_orders",
    description: "Giao diện bán hàng chính",
  },
  {
    path: "tables",
    label: "Bàn ăn",
    icon: "Table",
    capability: "manage_tables",
    description: "Quản lý bàn ăn",
  },
  {
    path: "payments",
    label: "Thanh toán",
    icon: "CreditCard",
    capability: "checkout",
    description: "Xử lý thanh toán",
  },
  {
    path: "orders",
    label: "Đơn hàng",
    icon: "History",
    capability: "operate_orders",
    description: "Danh sách đơn hàng",
  },
  {
    path: "menu",
    label: "Thực đơn",
    icon: "Utensils",
    capability: "manage_menu",
    description: "Quản lý thực đơn",
  },
  {
    path: "staff",
    label: "Nhân viên",
    icon: "Users",
    capability: "manage_staff",
    description: "Quản lý nhân viên",
  },
] as const satisfies ReadonlyArray<{
  path: string
  label: string
  icon: string
  capability: PosCapability
  description: string
}>

export type PosSection = (typeof POS_SECTIONS)[number]
