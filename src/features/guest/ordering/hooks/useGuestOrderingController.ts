import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import {
  addSelection,
  canSetQuantity,
  resolveSelection,
  restoreSelection,
  selectionLimit,
  toNewOrderItems,
  updateSelection,
  type CartSelection,
  type LineChange,
} from "@/features/menu/cart-selection"
import { previewCart } from "@/features/menu/cart-totals"
import type { CatalogItem } from "@/features/menu/menu.types"
import { useResource } from "@/hooks/useResource"
import { getPublicMenu, getPublicTable } from "../../guest.api"
import { useQrOrder } from "../../hooks/useQrOrder"

export interface GuestOrderingProps {
  tableQrCode?: string
  restaurantSlug?: string
}

export function useGuestOrderingController({
  tableQrCode = "",
  restaurantSlug = "",
}: GuestOrderingProps) {
  const isTableFixed = !!tableQrCode
  const order = useQrOrder(tableQrCode)
  // An unresolved POST can still be replayed after QR rotation or a table claim.
  // Re-read the table and the menu only when returning to the editable draft.
  const showOrder =
    isTableFixed && !!(order.pending || order.submitting || order.result)
  const scan = showOrder ? "" : tableQrCode
  const loadTable = useCallback(
    (signal: AbortSignal) => getPublicTable(scan, signal),
    [scan]
  )
  const table = useResource(scan ? loadTable : null, false, "public")
  const tableData = table.data
  const slug = tableData?.restaurant.slug ?? restaurantSlug
  const loadMenu = useCallback(
    (signal: AbortSignal) => getPublicMenu(slug, signal),
    [slug]
  )
  const menu = useResource(slug ? loadMenu : null, false, "public")
  const menuData = menu.data
  const ordering =
    tableData?.ordering.can_order === false
      ? tableData.ordering
      : menuData?.restaurant.ordering
  const loading = table.loading || menu.loading
  const isOperational =
    !!tableData?.ordering.can_order && !!ordering?.can_order && !loading

  const [activeCategory, setActiveCategory] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selection, setSelection] = useState<CartSelection[]>([])
  // A replay can be definitively rejected after reload. Recover the user's
  // intent against the newly read catalog without inventing an old price.
  const [recovered, setRecovered] = useState(() => order.pending?.payload)
  const [notes, setNotes] = useState(recovered?.notes ?? "")
  const [showMobileCart, setMobileCart] = useState(!!recovered)
  if (recovered && menuData && !showOrder) {
    setSelection(restoreSelection(menuData.items, recovered.items))
    setRecovered(undefined)
  }
  const [showClearCartDialog, setClearCartDialog] = useState(false)
  const cartItems = useMemo(
    () => resolveSelection(selection, menuData?.items ?? [], isOperational),
    [selection, menuData?.items, isOperational]
  )
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const unavailable = cartItems.some((item) => !item.available)
  const preview =
    menuData && totalItems && !unavailable
      ? previewCart(
          cartItems,
          menuData.restaurant.tax_rate,
          menuData.restaurant.service_charge_rate
        )
      : null
  const guidance =
    ordering?.reason === "table_busy"
      ? "Bàn đã có đơn. Vui lòng gọi nhân viên nếu cần thêm món."
      : ordering && !ordering.can_order
        ? "Hiện chưa thể đặt món. Vui lòng liên hệ nhân viên."
        : null
  const canSubmit = isOperational && !!preview && !order.retryIn

  const categories = menuData?.categories
  useEffect(() => {
    if (showOrder || showClearCartDialog) return
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        (event.target instanceof Element &&
          event.target.closest('[role="dialog"],[role="alertdialog"]'))
      )
        return
      if (isTableFixed && event.key === "Escape") {
        setMobileCart(false)
      } else if (isTableFixed && event.key === "F4" && selection.length) {
        event.preventDefault()
        setClearCartDialog(true)
      } else if (
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey &&
        /^[1-5]$/.test(event.key)
      ) {
        if (
          event.target instanceof Element &&
          event.target.closest("input, textarea, select, [contenteditable]")
        )
          return
        const category = categories?.[Number(event.key) - 1]
        if (category) setActiveCategory(category.id)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    categories,
    isTableFixed,
    selection.length,
    showClearCartDialog,
    showOrder,
  ])

  function handleAddToCart(item: CatalogItem) {
    if (!isOperational || !item.is_available) return
    const limit = selectionLimit(selection)
    if (limit) {
      toast.error(limit)
      return
    }
    order.reset()
    setSelection((previous) => addSelection(previous, item))
  }

  function updateLine(lineId: number, patch: LineChange) {
    if (
      "quantity" in patch &&
      !canSetQuantity(cartItems, lineId, patch.quantity)
    )
      return
    order.reset()
    setSelection((previous) => updateSelection(previous, lineId, patch))
  }

  function handleRemoveItem(lineId: number) {
    order.reset()
    setSelection((previous) =>
      previous.filter((item) => item.lineId !== lineId)
    )
    if (selection.length === 1) setNotes("")
  }

  function clearSelection() {
    setSelection([])
    setNotes("")
    setClearCartDialog(false)
  }

  async function submit() {
    if (!canSubmit) return
    const text = notes.trim()
    if (
      await order.submit({
        items: toNewOrderItems(cartItems),
        ...(text && { notes: text }),
      })
    )
      clearSelection()
  }

  const resource = isTableFixed && !tableData ? table : menu
  return {
    resource: {
      error: resource.error,
      retryIn: resource.retryIn,
      loading,
      async refresh() {
        if (isTableFixed && tableData) {
          const current = await table.refresh()
          if (current?.restaurant.slug !== slug) return
        }
        return resource.refresh()
      },
    },
    isOperational,
    menuData,
    tableNumber: tableData?.table.table_number,
    ordering,
    isTableFixed,
    showMobileCart,
    setMobileCart,
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
    handleAddToCart,
    cartItems,
    updateLine,
    handleRemoveItem,
    notes,
    handleNotes(value: string) {
      order.reset()
      setNotes(value)
    },
    totalItems,
    showClearCartDialog,
    setClearCartDialog,
    handleConfirmClearCart() {
      order.reset()
      clearSelection()
      toast.success("Đã xóa toàn bộ món trong giỏ hàng")
    },
    order,
    showOrder,
    canSubmit,
    preview,
    unavailable,
    guidance,
    submit,
    endReview() {
      if (order.endReview()) {
        clearSelection()
        setRecovered(undefined)
        setMobileCart(false)
      }
    },
    async retry() {
      if (await order.retry()) clearSelection()
    },
  }
}

export type GuestOrderingController = ReturnType<
  typeof useGuestOrderingController
>
