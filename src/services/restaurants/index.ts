import { apiClient, unwrapResponseData } from "../core/client"
import type { ApiSuccessResponse, Page } from "../core/types"
import type {
  PublicRestaurantDetail,
  PublicRestaurantsSearchQuery,
  PublicRestaurantSearchItem,
} from "@/types/domain/restaurant"

export async function searchPublicRestaurants(
  query: PublicRestaurantsSearchQuery
): Promise<Page<PublicRestaurantSearchItem>> {
  const params = new URLSearchParams()

  const appendParam = (
    key: string,
    value: string | number | boolean | null | undefined
  ) => {
    if (value === undefined || value === null) return
    params.append(key, String(value))
  }

  const appendArrayParam = (
    key: string,
    value: Array<string | number | boolean> | undefined
  ) => {
    if (!value?.length) return
    for (const item of value) {
      params.append(key, String(item))
    }
  }

  appendParam("city", query.city)
  appendParam("cuisine_type", query.cuisine_type)
  appendArrayParam("price_range", query.price_range)
  appendParam("accepts_online", query.accepts_online)
  appendParam("lat", query.lat)
  appendParam("lng", query.lng)
  appendParam("radius_km", query.radius_km)
  appendParam("q", query.q)
  appendParam("sort", query.sort)
  appendParam("page", query.page)
  appendParam("limit", query.limit)

  const response = await apiClient.get<
    ApiSuccessResponse<Page<PublicRestaurantSearchItem>>
  >("/public/restaurants", {
    params,
  })
  return unwrapResponseData(response)
}

export async function getPublicRestaurantBySlug(
  slug: string
): Promise<PublicRestaurantDetail> {
  const response = await apiClient.get<
    ApiSuccessResponse<PublicRestaurantDetail>
  >(`/public/restaurants/${slug}`)
  return unwrapResponseData(response)
}
