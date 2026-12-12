import { useEffect, useRef } from "react"

import Icon from "@/components/AppIcon"
import { ClearCartDialog } from "@/components/ui/clear-cart-dialog"
import { GuestOrderingLayout } from "@/layouts/guest/GuestOrderingLayout"
import Button from "@/components/ui/ordering-button"
import { MenuCatalog } from "@/features/menu/MenuCatalog"
import { cn } from "@/lib/utils"

import { PublicLoadState } from "../../PublicLoadState"
import Header from "./Header"
import OrderCart from "./OrderCart"

import {
  useGuestOrderingController,
  type GuestOrderingController,
  type GuestOrderingProps,
} from "../hooks/useGuestOrderingController"

interface GuestOrderingViewProps {
  controller: GuestOrderingController
}

export function GuestOrderingView(props: GuestOrderingProps) {
  const controller = useGuestOrderingController(props)
  const {
    menuData,
    showMobileCart,
    isTableFixed,
    dispatchOrdering,
    activeCategory,
    searchQuery,
    handleAddToCart,
  } = controller
  if (!menuData)
    return (
      <PublicLoadState
        label={
          isTableFixed && !controller.tableNumber ? "mã QR bàn" : "thực đơn"
        }
        resource={controller.resource}
      />
    )

  const menuPanel = (
    <div
      className={cn(
        "min-h-0 min-w-0 flex-1",
        isTableFixed ? "lg:pl-8 xl:pl-12" : "mx-auto w-full max-w-7xl",
        showMobileCart ? "hidden lg:flex" : "flex"
      )}
    >
      <MenuCatalog
        variant="guest"
        catalog={menuData}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onSearchQueryChange={(value) =>
          dispatchOrdering({ type: "setSearchQuery", value })
        }
        onActiveCategoryChange={(value) =>
          dispatchOrdering({ type: "setActiveCategory", value })
        }
        onAddToCart={isTableFixed ? handleAddToCart : undefined}
        disabled={!controller.isOperational}
      />
    </div>
  )
  return (
    <>
      <GuestOrderingLayout
        header={
          <Header
            restaurant={menuData.restaurant}
            ordering={controller.ordering}
            tableNumber={controller.tableNumber}
          />
        }
        menuPanel={menuPanel}
        cartPanel={
          isTableFixed && <GuestOrderingCartPanel controller={controller} />
        }
        mobileCartButton={
          isTableFixed && (
            <GuestOrderingMobileCartButton controller={controller} />
          )
        }
      />
      {isTableFixed && <GuestOrderingClearCartDialog controller={controller} />}
    </>
  )
}

function GuestOrderingCartPanel({ controller }: GuestOrderingViewProps) {
  const {
    showMobileCart,
    dispatchOrdering,
    cartItems,
    handleUpdateQuantity,
    handleRemoveItem,
    handleUpdateNote,
    handleOpenClearCartDialog,
    tableNumber,
    isOperational,
  } = controller
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const wasMobileCartOpenRef = useRef(false)

  useEffect(() => {
    if (showMobileCart) {
      closeButtonRef.current?.focus()
    } else if (wasMobileCartOpenRef.current) {
      document.getElementById("mobile-cart-trigger")?.focus()
    }

    wasMobileCartOpenRef.current = showMobileCart
  }, [showMobileCart])

  return (
    <div
      className={`min-h-0 w-full flex-1 border-l border-border bg-card lg:w-96 lg:flex-none ${showMobileCart ? "flex" : "hidden lg:flex"} flex-col overflow-hidden`}
    >
      <div className="flex flex-shrink-0 items-center justify-between border-b border-border p-4">
        <h2 className="text-lg font-semibold text-foreground">Giỏ hàng</h2>
        <Button
          ref={closeButtonRef}
          variant="ghost"
          size="icon"
          aria-label="Đóng giỏ hàng"
          onClick={() => dispatchOrdering({ type: "closeMobileCart" })}
          className="lg:hidden"
        >
          <Icon name="X" size={20} />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <OrderCart
          cartItems={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onUpdateNote={handleUpdateNote}
          onClearCart={handleOpenClearCartDialog}
          tableNumber={tableNumber}
          canAdd={isOperational}
          availableIds={controller.availableIds}
        />
      </div>

      {cartItems.length > 0 && (
        <p
          role="status"
          className="shrink-0 border-t border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-sm text-foreground"
        >
          Các món đã chọn chưa được gửi. Vui lòng gọi nhân viên để đặt món.
        </p>
      )}
    </div>
  )
}

function GuestOrderingMobileCartButton({ controller }: GuestOrderingViewProps) {
  const { dispatchOrdering, totalItems, showMobileCart } = controller

  if (showMobileCart) return null

  return (
    <div className="shrink-0 border-t border-border bg-card px-3 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
      <Button
        id="mobile-cart-trigger"
        variant="default"
        size="lg"
        aria-label={`Mở giỏ hàng, ${totalItems} món`}
        onClick={() => dispatchOrdering({ type: "openMobileCart" })}
        fullWidth
        iconName="ShoppingCart"
      >
        <span aria-live="polite">Giỏ hàng ({totalItems})</span>
      </Button>
    </div>
  )
}

function GuestOrderingClearCartDialog({ controller }: GuestOrderingViewProps) {
  const {
    showClearCartDialog,
    handleCloseClearCartDialog,
    handleConfirmClearCart,
  } = controller
  return (
    <ClearCartDialog
      isOpen={showClearCartDialog}
      onClose={handleCloseClearCartDialog}
      onConfirm={handleConfirmClearCart}
    />
  )
}
