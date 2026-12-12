export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"

export interface DailyOperatingHour {
  closed: boolean
  open: string
  close: string
}

export type OperatingHours = Record<DayKey, DailyOperatingHour>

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
  operating_hours: OperatingHours
  accepts_online_orders: boolean
  distance_km: number | null
}

export interface PublicRestaurantDetail extends Omit<
  PublicRestaurantSearchItem,
  "distance_km"
> {
  gallery_urls: string[]
  email: string | null
  website: string | null
  is_published: boolean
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
