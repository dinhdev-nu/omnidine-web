import { useCallback, useEffect, useMemo, useReducer } from "react"
import { toast } from "sonner"

import { useFetch } from "@/hooks/useFetch"
import { getPublicMenu } from "../public-menu.api"
import { createPublicOrder } from "@/services/orders"
import { getPublicTableByQrCode } from "@/services/tables"
import { useSessionStore } from "@/stores/session-store"
import type { CreatePublicOrderPayload } from "@/types/domain/order"
import type { CatalogItem } from "@/features/menu/menu.types"
import type { CartItem } from "../types"

interface GuestOrderingState {
  activeCategory: string
  cartItems: CartItem[]
  showMobileCart: boolean
  showClearCartDialog: boolean
  isCreatingOrder: boolean
  searchQuery: string
  customerNameOverride: string | null
  customerContactOverride: string | null
  orderNotes: string
}

type GuestOrderingAction =
  | { type: "setActiveCategory"; value: string }
  | { type: "setSearchQuery"; value: string }
  | { type: "setCustomerNameOverride"; value: string | null }
  | { type: "setCustomerContactOverride"; value: string | null }
  | { type: "setOrderNotes"; value: string }
  | { type: "openMobileCart" }
  | { type: "closeMobileCart" }
  | { type: "openClearCartDialog" }
  | { type: "closeClearCartDialog" }
  | { type: "addCartItem"; item: CatalogItem }
  | { type: "updateCartQuantity"; itemId: string; quantity: number }
  | { type: "removeCartItem"; itemId: string }
  | { type: "updateCartNote"; itemId: string; note: string }
  | { type: "clearCart" }
  | { type: "createOrderStarted" }
  | { type: "createOrderSucceeded" }
  | { type: "createOrderFinished" }

const initialGuestOrderingState: GuestOrderingState = {
  activeCategory: "all",
  cartItems: [],
  showMobileCart: false,
  showClearCartDialog: false,
  isCreatingOrder: false,
  searchQuery: "",
  customerNameOverride: null,
  customerContactOverride: null,
  orderNotes: "",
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
    case "setCustomerNameOverride":
      return { ...state, customerNameOverride: action.value }
    case "setCustomerContactOverride":
      return { ...state, customerContactOverride: action.value }
    case "setOrderNotes":
      return { ...state, orderNotes: action.value }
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
    case "createOrderStarted":
      return { ...state, isCreatingOrder: true }
    case "createOrderSucceeded":
      return {
        ...state,
        cartItems: [],
        showMobileCart: false,
        isCreatingOrder: false,
      }
    case "createOrderFinished":
      return { ...state, isCreatingOrder: false }
    default:
      return state
  }
}

const NO_ARGS: [] = []

function usePublicRead<T>(read: (key: string) => Promise<T>, key?: string) {
  // Share the same GET across StrictMode effect restarts, only for this mounted route.
  const load = useMemo(() => {
    let pending: Promise<T> | undefined
    return () => (pending ??= read(key ?? ""))
  }, [read, key])
  return useFetch(load, NO_ARGS, { enabled: !!key })
}

export interface GuestOrderingProps {
  tableQrCode?: string
  restaurantSlug?: string
}

export function useGuestOrderingController({
  tableQrCode,
  restaurantSlug: propRestaurantSlug,
}: GuestOrderingProps) {
  const user = useSessionStore((state) =>
    state.status === "authenticated" ? state.user : null
  )
  const {
    data: tableData,
    error: tableError,
    isLoading: isTableLoading,
  } = usePublicRead(getPublicTableByQrCode, tableQrCode)

  const isTableFixed = !!tableQrCode
  const resolvedSlug = tableData?.restaurant?.slug || propRestaurantSlug
  const initialTable = tableData?.table_id || null
  const {
    data: menuData,
    error: menuError,
    isLoading: isMenuLoading,
  } = usePublicRead(getPublicMenu, resolvedSlug)

  const restaurantId = menuData?.restaurant?.id ?? null

  const isOperational = menuData?.restaurant.ordering.can_order ?? false
  const [orderingState, dispatchOrdering] = useReducer(
    guestOrderingReducer,
    initialGuestOrderingState
  )
  const {
    activeCategory,
    cartItems,
    showMobileCart,
    showClearCartDialog,
    isCreatingOrder,
    searchQuery,
    customerNameOverride,
    customerContactOverride,
    orderNotes,
  } = orderingState

  const defaultCustomerName = user?.full_name || ""
  const defaultCustomerContact = user?.phone || ""
  const customerName = customerNameOverride ?? defaultCustomerName
  const customerContact = customerContactOverride ?? defaultCustomerContact

  const categories = menuData?.categories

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
    if (!item.is_available) {
      toast.error(`${item.name} hiện đã hết hàng`)
      return
    }

    const existingItem = cartItems.find((cartItem) => cartItem.id === item.id)
    if (existingItem) {
      toast.success(`${item.name} x${existingItem.quantity + 1}`)
    } else {
      toast.success(`Đã thêm ${item.name} vào giỏ`)
    }

    dispatchOrdering({ type: "addCartItem", item })
  }

  const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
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

  const handleCreateOrder = async () => {
    if (!isOperational) {
      toast.error("Không thể đặt hàng khi nhà hàng đã đóng cửa.")
      return
    }

    if (cartItems.length === 0) {
      toast.error("Vui lòng thêm món vào giỏ hàng để tạo đơn.")
      return
    }

    if (!isTableFixed || !initialTable) return
    if (!restaurantId) {
      toast.error("Không thể xác định nhà hàng để tạo đơn.")
      return
    }

    const resolvedCustomerName = customerName.trim()
    const resolvedCustomerContact = customerContact.trim()
    const resolvedNotes = orderNotes.trim()

    const payload: CreatePublicOrderPayload = {
      restaurant_id: restaurantId,
      order_type: "dine_in",
      table_id: initialTable,
      source: "qr",
      customer_name: resolvedCustomerName || user?.full_name || null,
      customer_phone: resolvedCustomerContact || user?.phone || null,
      notes: resolvedNotes || null,
      items: cartItems.map((item) => ({
        menu_item_id: item.id,
        quantity: item.quantity,
        notes: item.note ?? null,
      })),
    }

    try {
      dispatchOrdering({ type: "createOrderStarted" })
      const response = await createPublicOrder(payload)

      toast.success(response.message || "Tạo đơn hàng thành công")
      dispatchOrdering({ type: "createOrderSucceeded" })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Không thể tạo đơn hàng."
      )
      dispatchOrdering({ type: "createOrderFinished" })
    }
  }

  const totalItems = useMemo(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems]
  )

  return {
    tableError,
    menuError,
    isLoading:
      isTableLoading ||
      isMenuLoading ||
      Boolean(resolvedSlug && !menuData && !menuError),
    isOperational,
    menuData,
    resolvedSlug,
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
    tableNumber: tableData?.table_number,
    customerName,
    customerContact,
    orderNotes,
    isTableFixed,
    isCreatingOrder,
    handleCreateOrder,
    totalItems,
    showClearCartDialog,
    handleCloseClearCartDialog,
    handleConfirmClearCart,
  }
}

export type GuestOrderingController = ReturnType<
  typeof useGuestOrderingController
>
