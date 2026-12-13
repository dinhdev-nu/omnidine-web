import { useCallback, useEffect, useRef, useState } from "react"
import {
  needsImageRefresh,
  uploadMenuItemImage,
} from "@/features/media/media.api"
import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import { useCooldown } from "@/hooks/useCooldown"
import { usePageToast } from "@/hooks/usePageToast"
import { useResource } from "@/hooks/useResource"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"
import {
  archiveMenuItem,
  createMenuCategory,
  createMenuItem,
  deleteMenuCategory,
  getMenuItem,
  listMenuCategories,
  listMenuItems,
  toggleMenuItemAvailability,
  updateMenuCategory,
  updateMenuItem,
} from "../menu.api"
import type {
  MenuCategory,
  MenuCategoryInput,
  MenuItem,
  MenuItemInput,
} from "../menu.types"
import { menuPatch } from "../menu-patch"

export interface MenuProps {
  restaurantId: string
  slug: string
  canManage: boolean
  onMenuChanged: () => void
}

type MenuChange =
  | { kind: "availability"; item: MenuItem }
  | { kind: "item"; original?: MenuItem; input: MenuItemInput }
  | { kind: "category"; original?: MenuCategory; input: MenuCategoryInput }
  | { kind: "archive"; item: MenuItem }
  | { kind: "remove" | "visibility"; category: MenuCategory }

type SaveMenu = (change: MenuChange) => Promise<boolean>

type Filter = "all" | "available" | "unavailable" | "archived"
interface MenuQuery {
  q: string
  category: string
  status: Filter
  page: number
  limit: number
}
const defaultQuery: MenuQuery = {
  q: "",
  category: "all",
  status: "all",
  page: 1,
  limit: 50,
}

function explainError(error: AppError) {
  if (error.reason === "CATEGORY_NOT_EMPTY")
    return "Danh mục vẫn còn món. Hãy chuyển hoặc lưu trữ các món trước khi xóa."
  if (error.reason === "ITEM_ARCHIVED") return "Món này đã được lưu trữ."
  if (error.status === 404)
    return "Món hoặc danh mục không còn trong thực đơn. Hãy kiểm tra lại danh sách."
  if (error.status === 403) return "Bạn không còn quyền thay đổi thực đơn này."
  if (error.status === 429) return "Bạn đã gửi quá nhiều yêu cầu."
  if (error.status === 400)
    return "Thông tin chưa hợp lệ. Hãy kiểm tra lại các trường đã nhập."
  return "Không thể lưu thay đổi. Hãy kiểm tra lại thực đơn."
}

export function useMenu(
  { restaurantId, slug, canManage, onMenuChanged }: MenuProps,
  editingId?: string
) {
  const [query, setQuery] = useState(defaultQuery)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const [message, setMessage] = useState("")
  const toast = usePageToast()
  const { seconds, onRateLimit } = useCooldown()
  const { q, category, status, page, limit } = query
  const categories = useResource(
    useCallback(
      async (signal: AbortSignal) => {
        await waitForRestaurantChanges(signal, slug)
        return listMenuCategories(restaurantId, signal)
      },
      [restaurantId, slug]
    ),
    true,
    "session",
    { rateKey: `categories/${restaurantId}` }
  )
  const items = useResource(
    useCallback(
      async (signal: AbortSignal) => {
        await waitForRestaurantChanges(signal, slug)
        return listMenuItems(
          restaurantId,
          {
            q: q || undefined,
            category_id: category === "all" ? undefined : category,
            is_available:
              status === "available"
                ? true
                : status === "unavailable"
                  ? false
                  : undefined,
            archived: canManage && status === "archived" ? "only" : undefined,
            page,
            limit,
          },
          signal
        )
      },
      [restaurantId, slug, q, category, status, canManage, page, limit]
    ),
    true,
    "session",
    { rateKey: `items/${restaurantId}` }
  )

  // An upload can return a concurrent edit that moves the dish off this page.
  // Keep the draft attached to its ID and fall back to the detail API only then.
  const listed =
    editingId && items.data?.data.find((entry) => entry.id === editingId)
  const offPage = items.data && !listed ? editingId : undefined
  const loadItem = useCallback(
    async (signal: AbortSignal) => {
      if (!offPage) throw new Error("Thiếu mã món ăn.")
      await waitForRestaurantChanges(signal, slug)
      return getMenuItem(restaurantId, offPage, signal)
    },
    [offPage, restaurantId, slug]
  )
  const detail = useResource(offPage ? loadItem : null, true, "session", {
    rateKey: "item/" + restaurantId + "/" + offPage,
  })

  async function refreshImage() {
    onMenuChanged()
    if (items.isCurrent())
      await Promise.all([
        items.refresh(),
        detail.refresh(),
        categories.refresh(),
      ])
  }

  function filter(changes: Partial<MenuQuery>) {
    setQuery({ ...query, page: 1, ...changes })
  }

  // A deleted category or the last item on a page can disappear during a refresh.
  const lastPage = Math.max(1, items.data?.pagination.total_pages ?? page)
  if (
    category !== "all" &&
    categories.data &&
    !categories.data.some((c) => c.id === category)
  )
    filter({ category: "all" })
  else if (page > lastPage) filter({ page: lastPage })

  const error = categories.error ?? items.error ?? detail.error
  useEffect(() => {
    if (error?.status === 403 || error?.status === 404) onMenuChanged()
  }, [error?.status, onMenuChanged])

  const loading = categories.loading || items.loading || detail.loading
  const retryIn = Math.max(categories.retryIn, items.retryIn, detail.retryIn)
  const blocked = saving || loading || !!error || seconds > 0 || retryIn > 0

  async function write(
    target: "item" | "category" | "image",
    send: () => Promise<unknown>,
    success: string
  ) {
    if (blocked || busy.current || !categories.isCurrent()) return false
    busy.current = true
    setSaving(true)
    setMessage("")
    let close = true
    try {
      let reloadBoth = false
      try {
        await trackRestaurantChange(send(), slug)
        if (categories.isCurrent()) toast.success(success)
      } catch (cause) {
        const failure = toAppError(cause)
        if (categories.isCurrent()) onRateLimit(failure)
        if (failure.status === 429) return false
        if (target === "image") {
          if (needsImageRefresh(failure)) await refreshImage()
          throw failure
        }
        const uncertain = isOutcomeUnknown(failure)
        if (categories.isCurrent()) {
          if (uncertain)
            toast.warning(
              "Chưa xác nhận được kết quả. Kiểm tra danh sách trước khi thử lại."
            )
          else {
            const reason = explainError(failure)
            setMessage(reason)
            if (failure.status === 404 || failure.reason === "ITEM_ARCHIVED")
              toast.error(reason)
          }
        }
        if (failure.status === 400) return false
        reloadBoth = true
        close =
          uncertain ||
          failure.status === 404 ||
          failure.reason === "ITEM_ARCHIVED"
      }
      // Even after leaving management, the parent POS may still be in use.
      onMenuChanged()
      if (target !== "image" && categories.isCurrent()) {
        await Promise.all([
          (reloadBoth || target === "category") && categories.refresh(),
          (reloadBoth || target === "item") && items.refresh(),
        ])
      }
      return close
    } finally {
      busy.current = false
      if (categories.isCurrent()) setSaving(false)
    }
  }

  async function uploadImage(item: MenuItem, file: File) {
    const page = items.data
    if (
      !canManage ||
      !page ||
      item.deleted_at ||
      item.restaurant_id !== restaurantId ||
      !items.isCurrent()
    )
      return false
    let moved = false
    let categoryChanged = false
    const uploaded = await write(
      "image",
      async () => {
        const saved = await uploadMenuItemImage(restaurantId, item.id, file)
        categoryChanged = saved.category_id !== item.category_id
        moved =
          categoryChanged ||
          saved.sort_order !== item.sort_order ||
          (status !== "all" && saved.is_available !== item.is_available) ||
          (!!q && saved.name !== item.name)
        if (offPage) detail.replace(saved)
        else if (!moved)
          items.replace({
            ...page,
            data: page.data.map((entry) =>
              entry.id === saved.id ? saved : entry
            ),
          })
      },
      "Đã cập nhật ảnh món ăn."
    )
    // Wait for trackRestaurantChange to settle before reading the affected page.
    if (uploaded && moved && items.isCurrent()) {
      await Promise.all([
        items.refresh(),
        categoryChanged && categories.refresh(),
      ])
    }
    return uploaded
  }

  const save: SaveMenu = async (change) => {
    if (change.kind === "availability") {
      const { item } = change
      return write(
        "item",
        () =>
          toggleMenuItemAvailability(restaurantId, item.id, !item.is_available),
        item.is_available ? "Đã tạm ngưng món." : "Đã kích hoạt món."
      )
    }
    if (!canManage) return false
    switch (change.kind) {
      case "category": {
        const { original, input } = change
        if (!original)
          return write(
            "category",
            () => createMenuCategory(restaurantId, input),
            "Đã thêm danh mục."
          )
        const patch = menuPatch(original, input)
        return (
          !Object.keys(patch).length ||
          write(
            "category",
            () => updateMenuCategory(restaurantId, original.id, patch),
            "Đã cập nhật danh mục."
          )
        )
      }
      case "item": {
        const { original, input } = change
        if (!original)
          return write(
            "item",
            () => createMenuItem(restaurantId, input),
            "Đã thêm món."
          )
        const patch = menuPatch(original, input)
        return (
          !Object.keys(patch).length ||
          write(
            "item",
            () => updateMenuItem(restaurantId, original.id, patch),
            "Đã cập nhật món."
          )
        )
      }
      case "archive":
        return write(
          "item",
          () => archiveMenuItem(restaurantId, change.item.id),
          "Đã lưu trữ món."
        )
      case "visibility": {
        const { id, is_active } = change.category
        return write(
          "category",
          () => updateMenuCategory(restaurantId, id, { is_active: !is_active }),
          is_active ? "Đã ẩn danh mục." : "Đã hiện danh mục."
        )
      }
      case "remove":
        return write(
          "category",
          () => deleteMenuCategory(restaurantId, change.category.id),
          "Đã xóa danh mục."
        )
    }
  }

  return {
    canManage,
    query,
    filter,
    save,
    uploadImage,
    refreshImage,
    editingItem: listed || detail.data || undefined,
    saving,
    loading,
    blocked,
    error,
    message: seconds ? "Vui lòng thử lại sau " + seconds + " giây." : message,
    clearMessage: () => setMessage(""),
    items: items.data?.data ?? [],
    categories: categories.data ?? [],
    pagination: items.data?.pagination,
    retryIn,
    retry() {
      if (categories.error || items.error?.status === 404)
        void categories.refresh()
      if (items.error) void items.refresh()
      if (detail.error) void detail.refresh()
    },
  }
}

export type MenuController = ReturnType<typeof useMenu>
