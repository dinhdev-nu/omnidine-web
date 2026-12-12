export interface HoursSlot {
  day: number
  is_closed: boolean
  open_time?: string
  close_time?: string
}

export interface Restaurant {
  id: string
  owner_id: string
  name: string
  slug: string
  address: string
  city: string
  phone: string | null
  description: string | null
  logo_url: string | null
  operating_hours: HoursSlot[] | null
  is_published: boolean
  accepts_orders: boolean
  platform_status: "active" | "suspended"
  platform_status_reason: string | null
  currency: "VND"
  timezone: "Asia/Ho_Chi_Minh"
  tax_rate: number
  service_charge_rate: number
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export type ArchivedFilter = "exclude" | "only" | "all"

export type RestaurantCreate = Pick<
  Restaurant,
  "name" | "slug" | "address" | "city"
> &
  Partial<Pick<Restaurant, "phone" | "description">>

export type RestaurantPatch = Partial<
  Pick<
    Restaurant,
    | "name"
    | "address"
    | "city"
    | "phone"
    | "description"
    | "operating_hours"
    | "tax_rate"
    | "service_charge_rate"
  >
>
