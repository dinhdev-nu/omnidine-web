export interface TableFields {
  table_number: string
  name: string | null
  capacity: number
  notes: string | null
}

export interface DiningTable extends TableFields {
  id: string
  restaurant_id: string
  is_active: boolean
  status: "available" | "occupied"
  active_order_id: string | null
  qr_code: string
  created_at: string
  updated_at: string
}

export type TableFilter = "all" | "available" | "occupied" | "inactive"

export interface TableSectionProps {
  restaurantId: string
  slug: string
  canManage: boolean
  isPublished: boolean
  onTablesChanged: () => void
}
