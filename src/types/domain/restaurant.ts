export interface PublicRestaurantDetail {
  id: string
  name: string
  slug: string
  address: string
  city: string
  phone: string | null
  description: string | null
  logo_url: string | null
  operating_hours: Array<{
    day: number
    is_closed: boolean
    open_time?: string
    close_time?: string
  }> | null
  currency: "VND"
  tax_rate: number
  service_charge_rate: number
  ordering: {
    can_order: boolean
    reason:
      | "unpublished"
      | "owner_closed"
      | "suspended"
      | "table_inactive"
      | "table_busy"
      | "no_saleable_items"
      | null
  }
}

export interface PublicRestaurantSearchItem {
  id: string
  name: string
  slug: string
  description: string | null
  cuisine_type: string | null
  price_range: 1 | 2 | 3 | 4 | null
  logo_url: string | null
  cover_image_url: string | null
  address: string
  city: string
  district: string | null
  ward: string | null
  latitude: number | null
  longitude: number | null
  phone: string | null
  accepts_online_orders: boolean
  distance_km: number | null
}

export interface PublicRestaurantsSearchQuery {
  city?: string
  cuisine_type?: string
  price_range?: Array<1 | 2 | 3 | 4>
  accepts_online?: boolean
  lat?: number
  lng?: number
  radius_km?: number
  q?: string
  sort?: "distance" | "name"
  page?: number
  limit?: number
}
