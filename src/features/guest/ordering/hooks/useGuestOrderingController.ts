import { useCallback, useEffect, useMemo, useReducer } from "react"
import { toast } from "sonner"

import { useResource } from "@/hooks/useResource"
import { getPublicMenu, getPublicTable } from "../../guest.api"
import type { CatalogItem } from "@/features/menu/menu.types"
import type { CartItem } from "../types"

interface GuestOrderingState {
  activeCategory: string
  cartItems: CartItem[]
  showMobileCart: boolean
  showClearCartDialog: boolean
  searchQuery: string
}

type GuestOrderingAction =
  | { type: "setActiveCategory"; value: string }
  | { type: "setSearchQuery"; value: string }
  | { type: "openMobileCart" }
  | { type: "closeMobileCart" }
  | { type: "openClearCartDialog" }
  | { type: "closeClearCartDialog" }
  | { type: "addCartItem"; item: CatalogItem }
  | { type: "updateCartQuantity"; itemId: string; quantity: number }
  | { type: "removeCartItem"; itemId: string }
  | { type: "updateCartNote"; itemId: string; note: string }
  | { type: "clearCart" }

const initialGuestOrderingState: GuestOrderingState = {
  activeCategory: "all",
  cartItems: [],
  showMobileCart: false,
  showClearCartDialog: false,
  searchQuery: "",
}

function guestOrderingReducer(
  state: GuestOrderingState,
  action: GuestOrderingAction
): GuestOrderingState {
  switch (action.type) {
    case "setActiveCategory":
      return { ...state, activeCategory: action.value }
    case "setSearchQuery":
      return { ...state, searchQuery: action.value }
    case "openMobileCart":
      return { ...state, showMobileCart: true }
    case "closeMobileCart":
      return { ...state, showMobileCart: false }
    case "openClearCartDialog":
      return { ...state, showClearCartDialog: true }
    case "closeClearCartDialog":
      return { ...state, showClearCartDialog: false }
    case "addCartItem": {
      const existingItem = state.cartItems.find(
        (cartItem) => cartItem.id === action.item.id
      )

      if (existingItem) {
        return {
          ...state,
          cartItems: state.cartItems.map((cartItem) =>
            cartItem.id === action.item.id
              ? { ...cartItem, quantity: cartItem.quantity + 1 }
              : cartItem
          ),
        }
      }

      return {
        ...state,
        cartItems: [
          ...state.cartItems,
          {
            id: action.item.id,
            name: action.item.name,
            price: action.item.base_price,
            quantity: 1,
            note: "",
          },
        ],
      }
    }
    case "updateCartQuantity":
      if (action.quantity <= 0) {
        return {
          ...state,
          cartItems: state.cartItems.filter(
            (item) => item.id !== action.itemId
          ),
        }
      }

      return {
        ...state,
        cartItems: state.cartItems.map((item) =>
          item.id === action.itemId
            ? { ...item, quantity: action.quantity }
            : item
        ),
      }
    case "removeCartItem":
      return {
        ...state,
        cartItems: state.cartItems.filter((item) => item.id !== action.itemId),
      }
    case "updateCartNote":
      return {
        ...state,
        cartItems: state.cartItems.map((item) =>
          item.id === action.itemId ? { ...item, note: action.note } : item
        ),
      }
    case "clearCart":
      return { ...state, cartItems: [] }
    default:
      return state
  }
}

export interface GuestOrderingProps {
  tableQrCode?: string
  restaurantSlug?: string
}

export function useGuestOrderingController({
  tableQrCode = "",
  restaurantSlug = "",
}: GuestOrderingProps) {
  const isTableFixed = !!tableQrCode
  const loadTable = useCallback(
    (signal: AbortSignal) => getPublicTable(tableQrCode, signal),
    [tableQrCode]
  )
  const table = useResource(isTableFixed ? loadTable : null, false, "public")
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
  const isOperational = !!ordering?.can_order && !table.loading && !menu.loading
  const [orderingState, dispatchOrdering] = useReducer(
    guestOrderingReducer,
    initialGuestOrderingState
  )
  const {
    activeCategory,
    cartItems,
    showMobileCart,
    showClearCartDialog,
    searchQuery,
  } = orderingState

  const categories = menuData?.categories
  const availableIds = useMemo(
    () =>
      new Set(
        isTableFixed
          ? menuData?.items
              .filter((item) => item.is_available)
              .map((item) => item.id)
          : []
      ),
    [menuData, isTableFixed]
  )

  useEffect(() => {
    if (!isTableFixed) return
    const handleClearCartShortcut = (event: KeyboardEvent) => {
      if (event.key === "F4") {
        event.preventDefault()
        if (cartItems.length > 0) {
          dispatchOrdering({ type: "openClearCartDialog" })
        }
      }
    }

    window.addEventListener("keydown", handleClearCartShortcut)
    return () => window.removeEventListener("keydown", handleClearCartShortcut)
  }, [cartItems.length, isTableFixed])

  useEffect(() => {
    if (!isTableFixed) return
    const handleMobileCartShortcut = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return

      const eventTarget = event.target
      if (
        showClearCartDialog ||
        (eventTarget instanceof Element &&
          eventTarget.closest('[role="dialog"]'))
      ) {
        return
      }

      dispatchOrdering({ type: "closeMobileCart" })
    }

    window.addEventListener("keydown", handleMobileCartShortcut)
    return () => window.removeEventListener("keydown", handleMobileCartShortcut)
  }, [showClearCartDialog, isTableFixed])

  useEffect(() => {
    const handleCategoryShortcut = (event: KeyboardEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("input, textarea, select, [contenteditable]")
      )
        return
      if (
        event.key >= "1" &&
        event.key <= "5" &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        const categoryIndex = Number(event.key) - 1
        if (categories?.[categoryIndex]) {
          dispatchOrdering({
            type: "setActiveCategory",
            value: categories[categoryIndex].id,
          })
        }
      }
    }

    window.addEventListener("keydown", handleCategoryShortcut)
    return () => window.removeEventListener("keydown", handleCategoryShortcut)
  }, [categories])

  const handleAddToCart = (item: CatalogItem) => {
    if (!isOperational) return
    if (!item.is_available) {
      toast.error(`${item.name} hiện đã hết hàng`)
      return
    }

    dispatchOrdering({ type: "addCartItem", item })
  }

  const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
    if (
      (!isOperational || !availableIds.has(itemId)) &&
      newQuantity >
        (cartItems.find((item) => item.id === itemId)?.quantity ?? 0)
    )
      return
    dispatchOrdering({
      type: "updateCartQuantity",
      itemId,
      quantity: newQuantity,
    })
  }

  const handleRemoveItem = (itemId: string) => {
    dispatchOrdering({ type: "removeCartItem", itemId })
  }

  const handleUpdateNote = (itemId: string, note: string) => {
    dispatchOrdering({ type: "updateCartNote", itemId, note })
  }

  const handleClearCart = useCallback(() => {
    dispatchOrdering({ type: "clearCart" })
    toast.success("Đã xóa toàn bộ món trong giỏ hàng")
  }, [])

  const handleOpenClearCartDialog = useCallback(() => {
    dispatchOrdering({ type: "openClearCartDialog" })
  }, [])

  const handleCloseClearCartDialog = useCallback(() => {
    dispatchOrdering({ type: "closeClearCartDialog" })
  }, [])

  const handleConfirmClearCart = useCallback(() => {
    handleClearCart()
    dispatchOrdering({ type: "closeClearCartDialog" })
  }, [handleClearCart])

  const totalItems = useMemo(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems]
  )

  return {
    resource: isTableFixed && !tableData ? table : menu,
    isOperational,
    availableIds,
    menuData,
    showMobileCart,
    searchQuery,
    dispatchOrdering,
    activeCategory,
    handleAddToCart,
    cartItems,
    handleUpdateQuantity,
    handleRemoveItem,
    handleUpdateNote,
    handleOpenClearCartDialog,
    tableNumber: tableData?.table.table_number,
    ordering,
    isTableFixed,
    totalItems,
    showClearCartDialog,
    handleCloseClearCartDialog,
    handleConfirmClearCart,
  }
}

export type GuestOrderingController = ReturnType<
  typeof useGuestOrderingController
>
