import type { PosCapability } from "@/features/pos/pos.types"

export const POS_SECTIONS = [
  {
    path: "",
    label: "Bán hàng",
    icon: "Monitor",
    capability: "operate_orders",
    description: "Chọn món và tạo đơn",
  },
  {
    path: "tables",
    label: "Bàn ăn",
    icon: "Table",
    capability: "operate_orders",
    description: "Trạng thái bàn",
  },
  {
    path: "orders",
    label: "Đơn hàng",
    icon: "History",
    capability: "operate_orders",
    description: "Danh sách đơn hàng",
  },
  {
    path: "payments",
    label: "Giao dịch",
    icon: "CreditCard",
    capability: "checkout",
    description: "Lịch sử thanh toán",
  },
  {
    path: "menu",
    label: "Thực đơn",
    icon: "Utensils",
    capability: "toggle_availability",
    description: "Món và tình trạng bán",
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
