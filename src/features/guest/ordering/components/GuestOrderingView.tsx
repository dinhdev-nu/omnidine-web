import { useEffect, useRef } from "react"

import Icon from "@/components/AppIcon"
import { ClearCartDialog } from "@/components/ui/clear-cart-dialog"
import { GuestOrderingLayout } from "@/layouts/guest/GuestOrderingLayout"
import Button from "@/components/ui/ordering-button"
import { MenuCatalog } from "@/features/menu/MenuCatalog"

import Header from "./Header"
import OrderCart from "./OrderCart"

import type { GuestOrderingController } from "../hooks/useGuestOrderingController"

interface GuestOrderingViewProps {
  controller: GuestOrderingController
}

function GuestOrderingHeader({ controller }: GuestOrderingViewProps) {
  const { isOperational, menuData, resolvedSlug } = controller
  return (
    <Header
      isOperational={isOperational}
      notifications={[]}
      restaurantName={menuData?.restaurant?.name || "Nhà hàng"}
      restaurantLogo={menuData?.restaurant?.logo_url || null}
      restaurantSlug={resolvedSlug}
    />
  )
}

function GuestOrderingMenuPanel({ controller }: GuestOrderingViewProps) {
  const {
    menuData,
    showMobileCart,
    isTableFixed,
    dispatchOrdering,
    activeCategory,
    searchQuery,
    handleAddToCart,
  } = controller
  if (!menuData) return null
  return (
    <div
      className={[
        "min-h-0 min-w-0 flex-1",
        isTableFixed ? "lg:pl-8 xl:pl-12" : "mx-auto w-full max-w-7xl",
        showMobileCart ? "hidden lg:flex" : "flex",
      ].join(" ")}
    >
      <MenuCatalog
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
    customerName,
    customerContact,
    orderNotes,
    isCreatingOrder,
    isOperational,
    handleCreateOrder,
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
      className={`bg-surface w-full border-l border-border lg:w-96 ${showMobileCart ? "flex" : "hidden lg:flex"} flex-col overflow-hidden`}
    >
      <div className="flex flex-shrink-0 items-center justify-between border-b border-border p-4">
        <h2 className="text-lg font-semibold text-foreground">Đơn hàng</h2>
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

      <div className="flex-1 overflow-y-auto p-4">
        <OrderCart
          cartItems={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onUpdateNote={handleUpdateNote}
          onClearCart={handleOpenClearCartDialog}
          tableNumber={tableNumber}
          customerName={customerName}
          onCustomerNameChange={(value) =>
            dispatchOrdering({ type: "setCustomerNameOverride", value })
          }
          customerContact={customerContact}
          onCustomerContactChange={(value) =>
            dispatchOrdering({
              type: "setCustomerContactOverride",
              value,
            })
          }
          orderNotes={orderNotes}
          onOrderNotesChange={(value) =>
            dispatchOrdering({ type: "setOrderNotes", value })
          }
        />
      </div>

      {cartItems.length > 0 && (
        <div className="bg-surface flex flex-shrink-0 flex-col gap-2 border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Button
            variant="default"
            size="default"
            fullWidth
            iconName={isCreatingOrder ? "Loader2" : "FileText"}
            iconPosition="left"
            onClick={handleCreateOrder}
            disabled={isCreatingOrder || !isOperational}
            className={`hover-scale touch-target ${isCreatingOrder ? "animate-pulse motion-reduce:animate-none" : ""}`}
          >
            {isCreatingOrder ? "Đang tạo đơn..." : "Tạo đơn hàng"}
          </Button>
        </div>
      )}
    </div>
  )
}

function GuestOrderingMobileCartButton({ controller }: GuestOrderingViewProps) {
  const { dispatchOrdering, totalItems, cartItems, showMobileCart } = controller

  if (showMobileCart) return null

  return (
    <div className="fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[1000] lg:hidden">
      <Button
        id="mobile-cart-trigger"
        variant="default"
        size="lg"
        aria-label={`Mở giỏ hàng, ${totalItems} món`}
        onClick={() => dispatchOrdering({ type: "openMobileCart" })}
        className="shadow-modal hover-scale relative rounded-full"
      >
        <Icon name="ShoppingCart" size={24} className="mr-2" />
        <span>Giỏ hàng ({totalItems})</span>
        {cartItems.length > 0 && (
          <span className="bg-error text-error-foreground absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full text-xs">
            {totalItems}
          </span>
        )}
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

export function GuestOrderingView({ controller }: GuestOrderingViewProps) {
  return (
    <>
      <GuestOrderingLayout
        header={<GuestOrderingHeader controller={controller} />}
        menuPanel={<GuestOrderingMenuPanel controller={controller} />}
        cartPanel={
          controller.isTableFixed && (
            <GuestOrderingCartPanel controller={controller} />
          )
        }
        mobileCartButton={
          controller.isTableFixed && (
            <GuestOrderingMobileCartButton controller={controller} />
          )
        }
      />

      {controller.isTableFixed && (
        <GuestOrderingClearCartDialog controller={controller} />
      )}
    </>
  )
}
