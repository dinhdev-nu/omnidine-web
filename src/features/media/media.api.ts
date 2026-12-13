import type { MenuItem } from "@/features/menu/menu.types"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, AppError } from "@/services/core/types"

async function upload<T>(path: string, file: File) {
  const form = new FormData()
  form.append("file", file)
  // Override the shared JSON default. The browser supplies the multipart boundary.
  // Allow time for a 5 MiB transfer and the provider's response.
  return unwrapResponseData(
    await apiClient.postForm<ApiSuccessResponse<T>>(path, form, {
      timeout: 60_000,
    })
  )
}

export async function uploadRestaurantImage(restaurantId: string, file: File) {
  const restaurant = await upload<Restaurant>(
    `/restaurants/${restaurantId}/image`,
    file
  )
  if (restaurant?.id !== restaurantId || !restaurant.logo_url)
    throw new Error("Không xác nhận được ảnh nhà hàng.")
  return restaurant
}

export async function uploadMenuItemImage(
  restaurantId: string,
  itemId: string,
  file: File
) {
  const item = await upload<MenuItem>(
    `/restaurants/${restaurantId}/menu/items/${itemId}/image`,
    file
  )
  if (
    item?.id !== itemId ||
    item.restaurant_id !== restaurantId ||
    !item.image_url
  )
    throw new Error("Không xác nhận được ảnh món ăn.")
  return item
}

// Read again after a conflict, loss of access or an uncertain commit. A
// rejected payload or disabled provider leaves the stored image untouched.
export function needsImageRefresh({ status, reason }: AppError) {
  return reason !== "DEPENDENCY_UNAVAILABLE" && status !== 400 && status !== 413
}
