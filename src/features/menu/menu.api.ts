import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import type {
  MenuCategory,
  MenuCategoryInput,
  MenuItem,
  MenuItemInput,
  ListMenuItemsQuery,
} from "./menu.types"

export async function listMenuCategories(
  restaurantId: string,
  signal: AbortSignal
) {
  const categories: MenuCategory[] = []
  // Both the filter and item form need the complete list, including hidden categories.
  for (let page = 1; ; page++) {
    const response = await apiClient.get<
      ApiSuccessResponse<Page<MenuCategory>>
    >(`/restaurants/${restaurantId}/menu/categories`, {
      params: { page, limit: 100 },
      signal,
    })
    const { data, pagination } = unwrapResponseData(response)
    categories.push(...data)
    if (page >= pagination.total_pages) return categories
  }
}

export async function createMenuCategory(
  restaurantId: string,
  payload: MenuCategoryInput
) {
  const response = await apiClient.post<ApiSuccessResponse<MenuCategory>>(
    `/restaurants/${restaurantId}/menu/categories`,
    payload
  )
  return unwrapResponseData(response)
}

export async function updateMenuCategory(
  restaurantId: string,
  categoryId: string,
  payload: Partial<MenuCategoryInput>
) {
  const response = await apiClient.patch<ApiSuccessResponse<MenuCategory>>(
    `/restaurants/${restaurantId}/menu/categories/${categoryId}`,
    payload
  )
  return unwrapResponseData(response)
}

export async function deleteMenuCategory(
  restaurantId: string,
  categoryId: string
) {
  const response = await apiClient.delete<
    ApiSuccessResponse<{ message: string }>
  >(`/restaurants/${restaurantId}/menu/categories/${categoryId}`)
  return unwrapResponseData(response)
}

export async function listMenuItems(
  restaurantId: string,
  params: ListMenuItemsQuery,
  signal: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<Page<MenuItem>>>(
    `/restaurants/${restaurantId}/menu/items`,
    { params, signal }
  )
  return unwrapResponseData(response)
}

export async function getMenuItem(
  restaurantId: string,
  itemId: string,
  signal: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<MenuItem>>(
    `/restaurants/${restaurantId}/menu/items/${itemId}`,
    { signal }
  )
  const item = unwrapResponseData(response)
  if (item.id !== itemId || item.restaurant_id !== restaurantId)
    throw new Error("Món ăn không khớp với thực đơn.")
  return item
}

export async function createMenuItem(
  restaurantId: string,
  payload: MenuItemInput
) {
  const response = await apiClient.post<ApiSuccessResponse<MenuItem>>(
    `/restaurants/${restaurantId}/menu/items`,
    payload
  )
  return unwrapResponseData(response)
}

export async function updateMenuItem(
  restaurantId: string,
  itemId: string,
  payload: Partial<MenuItemInput>
) {
  const response = await apiClient.patch<ApiSuccessResponse<MenuItem>>(
    `/restaurants/${restaurantId}/menu/items/${itemId}`,
    payload
  )
  return unwrapResponseData(response)
}

export async function toggleMenuItemAvailability(
  restaurantId: string,
  itemId: string,
  isAvailable: boolean
) {
  const response = await apiClient.patch<ApiSuccessResponse<MenuItem>>(
    `/restaurants/${restaurantId}/menu/items/${itemId}/availability`,
    { is_available: isAvailable }
  )
  return unwrapResponseData(response)
}

export async function archiveMenuItem(restaurantId: string, itemId: string) {
  const response = await apiClient.delete<ApiSuccessResponse<MenuItem>>(
    `/restaurants/${restaurantId}/menu/items/${itemId}`
  )
  return unwrapResponseData(response)
}
