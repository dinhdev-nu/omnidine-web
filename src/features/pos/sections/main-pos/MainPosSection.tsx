import { useCallback, useMemo, useReducer, useRef } from "react"
import { useRequiredPosData } from "@/features/pos/contexts/usePosContext"
import { ClearCartDialog } from "@/components/ui/clear-cart-dialog"
import { MainPosCartPanel } from "./components/MainPosCartPanel"
import { MobileCartFab } from "./components/MobileCartFab"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { MenuCatalog } from "@/features/menu/MenuCatalog"
import { posPath } from "@/routes/paths"
import { useOrderCreation } from "./hooks/useOrderCreation"
import { createInitialMainPosState, mainPosReducer } from "./main-pos.state"
import type { PosOrderSource, PosOrderType } from "./main-pos.state"

function MainPosSection() {
  const data = useRequiredPosData()
  const { restaurant, tables, receiving, capabilities } = data
  const restaurantId = restaurant.id
  const [state, dispatch] = useReducer(
    mainPosReducer,
    undefined,
    createInitialMainPosState
  )
  const mobileCartTriggerRef = useRef<HTMLButtonElement>(null)

  const handleUpdateQuantity = useCallback((id: string, quantity: number) => {
    dispatch({ type: "updateQuantity", id, quantity })
  }, [])

  const handleRemoveItem = useCallback((id: string) => {
    dispatch({ type: "removeItem", id })
  }, [])

  const handleUpdateNote = useCallback((id: string, note: string) => {
    dispatch({ type: "updateNote", id, note })
  }, [])

  const onTableChange = useCallback((value: string) => {
    dispatch({ type: "setSelectedTable", tableId: value || null })
  }, [])

  const onOrderTypeChange = useCallback((value: string) => {
    dispatch({
      type: "setOrderType",
      orderType: (value || "dine_in") as PosOrderType,
    })
  }, [])

  const onOrderSourceChange = useCallback((value: string) => {
    dispatch({
      type: "setOrderSource",
      orderSource: (value || "pos") as PosOrderSource,
    })
  }, [])

  const tableOptions = useMemo(
    () =>
      tables
        .filter((table) => table.is_active && table.status === "available")
        .map((table) => ({
          value: table.id,
          label: `${table.table_number}${table.name?.trim() ? " - " + table.name.trim() : ""} (${table.capacity})`,
        })),
    [tables]
  )
  const {
    isCreatingOrder,
    orderNumber: hookOrderNumber,
    createOrder,
  } = useOrderCreation({
    restaurantId,
    onOrderCreated: () => {
      dispatch({ type: "orderCreated" })
    },
  })

  const onCreateOrder = () => {
    if (!receiving.can_order) return
    createOrder({
      selectedOrderType: state.selectedOrderType,
      selectedOrderSource: state.selectedOrderSource,
      selectedTable: state.selectedTable,
      customerName: state.customerName,
      customerPhone: state.customerPhone,
      orderNotes: state.orderNotes,
      cartItems: state.cartItems,
    })
  }

  const totalItems = state.cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  )

  return (
    <>
      <div className="relative flex h-full min-h-0 flex-col lg:flex-row">
        <MenuCatalog
          catalog={data}
          disabled={!receiving.can_order}
          emptyAction={
            capabilities.includes("manage_menu") && (
              <Button asChild variant="outline">
                <Link to={posPath(restaurant.slug) + "/menu"}>
                  Quản lý thực đơn
                </Link>
              </Button>
            )
          }
          searchQuery={state.searchQuery}
          activeCategory={state.activeCategory}
          onSearchQueryChange={(value) =>
            dispatch({ type: "setSearchQuery", value })
          }
          onActiveCategoryChange={(value) =>
            dispatch({ type: "setActiveCategory", value })
          }
          onAddToCart={({ id, name, base_price }) =>
            dispatch({
              type: "addToCart",
              item: { id, name, price: base_price },
            })
          }
        />

        <MainPosCartPanel
          state={state}
          tableOptions={tableOptions}
          canOrder={receiving.can_order}
          orderNumber={hookOrderNumber}
          isCreatingOrder={isCreatingOrder}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onUpdateNote={handleUpdateNote}
          onRequestClearCart={() =>
            dispatch({ type: "setShowClearCartDialog", value: true })
          }
          onTableChange={onTableChange}
          onOrderTypeChange={onOrderTypeChange}
          onOrderSourceChange={onOrderSourceChange}
          onCustomerNameChange={(value) =>
            dispatch({ type: "setCustomerName", value })
          }
          onCustomerPhoneChange={(value) =>
            dispatch({ type: "setCustomerPhone", value })
          }
          onOrderNotesChange={(value) =>
            dispatch({ type: "setOrderNotes", value })
          }
          onCreateOrder={onCreateOrder}
          onHideMobileCart={() =>
            dispatch({ type: "setShowMobileCart", value: false })
          }
          mobileCartTriggerRef={mobileCartTriggerRef}
        />
      </div>

      <MobileCartFab
        cartItems={state.cartItems}
        totalItems={totalItems}
        onOpen={() => dispatch({ type: "setShowMobileCart", value: true })}
        triggerRef={mobileCartTriggerRef}
      />

      <ClearCartDialog
        isOpen={state.showClearCartDialog}
        onClose={() =>
          dispatch({ type: "setShowClearCartDialog", value: false })
        }
        onConfirm={() => {
          dispatch({ type: "clearCart" })
          dispatch({ type: "setShowClearCartDialog", value: false })
        }}
      />
    </>
  )
}

export default MainPosSection
