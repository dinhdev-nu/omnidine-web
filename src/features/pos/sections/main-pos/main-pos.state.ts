import {
  addSelection,
  type CartSelection,
} from "@/features/menu/cart-selection"
import type { CatalogItem } from "@/features/menu/menu.types"

export type PosOrderType = "" | "dine_in" | "takeaway" | "delivery"

export type PosOrderSource = "pos" | "phone"

export type PosOption = {
  value: string
  label: string
}

export type MainPosState = {
  cartItems: CartSelection[]
  selectedTable: string | null
  selectedOrderType: PosOrderType
  selectedOrderSource: PosOrderSource
  customerName: string
  customerPhone: string
  orderNotes: string
  searchQuery: string
  activeCategory: string
  showClearCartDialog: boolean
}

export type MainPosAction =
  | { type: "addToCart"; item: CatalogItem }
  | { type: "updateQuantity"; id: string; quantity: number }
  | { type: "removeItem"; id: string }
  | { type: "updateNote"; id: string; note: string }
  | { type: "clearCart" }
  | { type: "setSelectedTable"; tableId: string | null }
  | { type: "setOrderType"; orderType: PosOrderType }
  | { type: "setOrderSource"; orderSource: PosOrderSource }
  | { type: "setCustomerName"; value: string }
  | { type: "setCustomerPhone"; value: string }
  | { type: "setOrderNotes"; value: string }
  | { type: "setSearchQuery"; value: string }
  | { type: "setActiveCategory"; value: string }
  | { type: "setShowClearCartDialog"; value: boolean }
  | { type: "orderCreated" }

export const createInitialMainPosState = (): MainPosState => ({
  cartItems: [],
  selectedTable: null,
  selectedOrderType: "",
  selectedOrderSource: "pos",
  customerName: "",
  customerPhone: "",
  orderNotes: "",
  searchQuery: "",
  activeCategory: "all",
  showClearCartDialog: false,
})

export function mainPosReducer(
  state: MainPosState,
  action: MainPosAction
): MainPosState {
  switch (action.type) {
    case "addToCart":
      return { ...state, cartItems: addSelection(state.cartItems, action.item) }
    case "updateQuantity":
      return {
        ...state,
        cartItems: state.cartItems.map((item) =>
          item.id === action.id
            ? { ...item, quantity: Math.max(1, action.quantity) }
            : item
        ),
      }
    case "removeItem":
      return {
        ...state,
        cartItems: state.cartItems.filter((item) => item.id !== action.id),
      }
    case "updateNote":
      return {
        ...state,
        cartItems: state.cartItems.map((item) =>
          item.id === action.id ? { ...item, note: action.note } : item
        ),
      }
    case "clearCart":
      return { ...state, cartItems: [] }
    case "setSelectedTable":
      return { ...state, selectedTable: action.tableId }
    case "setOrderType": {
      const nextOrderType = action.orderType || "dine_in"
      return {
        ...state,
        selectedOrderType: nextOrderType,
        selectedTable: nextOrderType === "dine_in" ? state.selectedTable : null,
      }
    }
    case "setOrderSource":
      return { ...state, selectedOrderSource: action.orderSource }
    case "setCustomerName":
      return { ...state, customerName: action.value }
    case "setCustomerPhone":
      return { ...state, customerPhone: action.value }
    case "setOrderNotes":
      return { ...state, orderNotes: action.value }
    case "setSearchQuery":
      return { ...state, searchQuery: action.value }
    case "setActiveCategory":
      return { ...state, activeCategory: action.value }
    case "setShowClearCartDialog":
      return { ...state, showClearCartDialog: action.value }
    case "orderCreated":
      return {
        ...state,
        cartItems: [],
        customerName: "",
        customerPhone: "",
        orderNotes: "",
        selectedTable:
          state.selectedOrderType === "dine_in" ? null : state.selectedTable,
      }
    default:
      return state
  }
}
