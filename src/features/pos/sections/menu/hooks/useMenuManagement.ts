import { useCallback, useState } from "react"
import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { usePageToast } from "@/hooks/usePageToast"
import { useResource } from "@/hooks/useResource"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import {
  archiveMenuItem,
  deleteMenuCategory,
  listMenuItems,
  listMenuCategories,
  updateMenuCategory,
  toggleMenuItemAvailability,
} from "@/features/menu/menu.api"

type Availability = "all" | "available" | "unavailable"
type ItemAction = "toggle-availability" | "delete"
type CategoryAction = "toggle-active" | "delete"
export type SaveMenu = (
  write: () => Promise<unknown>,
  message: string
) => Promise<boolean>

export function useMenuManagement(
  { id: restaurantId, slug }: Pick<Restaurant, "id" | "slug">,
  onMenuChanged: () => void
) {
  const toast = usePageToast()
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterAvailability, setFilterAvailability] =
    useState<Availability>("all")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [pending, setPending] = useState<string | null>(null)

  const loadCategories = useCallback(
    async (signal: AbortSignal) => {
      await waitForRestaurantChanges(signal, slug)
      return listMenuCategories(restaurantId, signal)
    },
    [restaurantId, slug]
  )
  const loadItems = useCallback(
    async (signal: AbortSignal) => {
      await waitForRestaurantChanges(signal, slug)
      return listMenuItems(
        restaurantId,
        {
          page,
          limit,
          category_id: filterCategory === "all" ? undefined : filterCategory,
          is_available:
            filterAvailability === "all"
              ? undefined
              : filterAvailability === "available",
        },
        signal
      )
    },
    [restaurantId, slug, page, limit, filterCategory, filterAvailability]
  )
  const categoryList = useResource(loadCategories)
  const itemList = useResource(loadItems)
  const categories = categoryList.data ?? []
  const items = itemList.data?.data ?? []
  const pagination = itemList.data?.pagination ?? {
    page,
    limit,
    total: 0,
    total_pages: 1,
  }
  const available = items.filter((item) => item.is_available).length

  const save = async (
    target: "category" | "item",
    write: () => Promise<unknown>,
    message: string,
    action = "save"
  ) => {
    if (pending || !categoryList.isCurrent()) return false
    setPending(`${target}:${action}`)
    let refresh = true
    try {
      await trackRestaurantChange(write(), slug)
      if (categoryList.isCurrent()) toast.success(message)
    } catch (cause) {
      const error = toAppError(cause)
      if (!isOutcomeUnknown(error)) {
        refresh = error.reason === "ITEM_ARCHIVED" || error.status === 404
        if (categoryList.isCurrent()) {
          toast.error(
            error.reason === "CATEGORY_NOT_EMPTY"
              ? "Danh mục vẫn còn món. Hãy chuyển hoặc lưu trữ các món trước khi xóa."
              : error.reason === "ITEM_ARCHIVED"
                ? "Món này đã được lưu trữ."
                : error.message
          )
        }
        return refresh
      }
      if (categoryList.isCurrent()) {
        toast.warning(
          "Chưa xác nhận được kết quả. Kiểm tra lại danh sách trước khi thử lại."
        )
      }
    } finally {
      if (refresh) {
        // POS may still be open in the same restaurant after leaving this screen.
        onMenuChanged()
        if (target === "category") await categoryList.refresh()
        else await itemList.refresh()
      }
      setPending(null)
    }
    return true
  }

  return {
    isSaving: pending !== null,
    isLoadingData:
      (!categoryList.data && categoryList.loading) ||
      (!itemList.data && itemList.loading),
    loadError: (categoryList.error ?? itemList.error)?.message,
    retryIn: Math.max(categoryList.retryIn, itemList.retryIn),
    retry() {
      if (categoryList.error) void categoryList.refresh()
      if (itemList.error) void itemList.refresh()
    },
    categories,
    items,
    page,
    setPage,
    pagination,
    filterCategory,
    filterAvailability,
    handleCategoryChange(id: string) {
      setFilterCategory(id)
      setPage(1)
    },
    handleAvailabilityChange(status: Availability) {
      setFilterAvailability(status)
      setPage(1)
    },
    setLimit,
    menuStats: {
      total: pagination.total,
      available,
      unavailable: items.length - available,
    },
    categoryMap: Object.fromEntries(
      categories.map((cat) => [cat.id, cat.name])
    ),
    saveCategory: (write: () => Promise<unknown>, message: string) =>
      save("category", write, message),
    saveItem: (write: () => Promise<unknown>, message: string) =>
      save("item", write, message),
    isSubmittingCategory: pending === "category:save",
    isSubmittingMenu: pending === "item:save",
    isItemActionPending: (id: string, action: ItemAction) =>
      pending === `item:${action}:${id}`,
    isCategoryActionPending: (id: string, action: CategoryAction) =>
      pending === `category:${action}:${id}`,
    handleToggleAvailability: (id: string, available: boolean) =>
      save(
        "item",
        () => toggleMenuItemAvailability(restaurantId, id, !available),
        available ? "Đã tạm ngưng món" : "Đã kích hoạt món",
        `toggle-availability:${id}`
      ),
    handleDeleteItem: (id: string) =>
      save(
        "item",
        () => archiveMenuItem(restaurantId, id),
        "Đã lưu trữ món",
        `delete:${id}`
      ),
    handleToggleCategoryActive: (id: string, active: boolean) =>
      save(
        "category",
        () => updateMenuCategory(restaurantId, id, { is_active: !active }),
        active ? "Đã ẩn danh mục" : "Đã kích hoạt danh mục",
        `toggle-active:${id}`
      ),
    async handleDeleteCategory(id: string) {
      const ok = await save(
        "category",
        () => deleteMenuCategory(restaurantId, id),
        "Đã xóa danh mục",
        `delete:${id}`
      )
      if (ok && filterCategory === id) {
        setFilterCategory("all")
        setPage(1)
      }
      return ok
    },
  }
}
