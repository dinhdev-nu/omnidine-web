import { useEffect, useRef } from "react"

import Icon from "@/components/AppIcon"
import { ClearCartDialog } from "@/components/ui/clear-cart-dialog"
import Button from "@/components/ui/ordering-button"
import { Textarea } from "@/components/ui/textarea"
import { MenuCatalog } from "@/features/menu/MenuCatalog"
import { GuestOrderingLayout } from "@/layouts/guest/GuestOrderingLayout"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"

import { PublicLoadState } from "../../PublicLoadState"
import {
  useGuestOrderingController,
  type GuestOrderingController,
  type GuestOrderingProps,
} from "../hooks/useGuestOrderingController"
import Header from "./Header"
import OrderCart from "./OrderCart"
import { QrOrderStatus } from "./QrOrderStatus"

interface GuestOrderingViewProps {
  controller: GuestOrderingController
}

export function GuestOrderingView(props: GuestOrderingProps) {
  const controller = useGuestOrderingController(props)
  const {
    menuData,
    showMobileCart,
    isTableFixed,
    showClearCartDialog,
    setClearCartDialog,
  } = controller

  if (controller.showOrder)
    return (
      <QrOrderStatus
        order={controller.order}
        retry={controller.retry}
        endReview={controller.endReview}
      />
    )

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
        activeCategory={controller.activeCategory}
        searchQuery={controller.searchQuery}
        onSearchQueryChange={controller.setSearchQuery}
        onActiveCategoryChange={controller.setActiveCategory}
        onAddToCart={isTableFixed ? controller.handleAddToCart : undefined}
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
          isTableFixed &&
          !showMobileCart && (
            <GuestOrderingMobileCartButton controller={controller} />
          )
        }
      />
      {isTableFixed && (
        <ClearCartDialog
          isOpen={showClearCartDialog}
          onClose={() => setClearCartDialog(false)}
          onConfirm={controller.handleConfirmClearCart}
        />
      )}
    </>
  )
}

function GuestOrderingCartPanel({ controller }: GuestOrderingViewProps) {
  const { showMobileCart, cartItems, totalItems, preview, order, guidance } =
    controller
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

  const problem =
    guidance ??
    (controller.unavailable
      ? "Xóa món đã ngừng bán để tiếp tục."
      : !preview
        ? "Tổng tiền vượt giới hạn. Hãy giảm số lượng món."
        : order.error?.message)
  return (
    <form
      aria-label="Giỏ hàng"
      onSubmit={(event) => {
        event.preventDefault()
        void controller.submit()
      }}
      className={cn(
        "order-cart min-h-0 w-full flex-1 flex-col overflow-hidden border-l border-border bg-card lg:flex lg:w-96 lg:flex-none",
        showMobileCart ? "flex" : "hidden"
      )}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2 lg:py-4">
        <h2 className="text-lg font-semibold text-foreground">Giỏ hàng</h2>
        <Button
          ref={closeButtonRef}
          variant="ghost"
          size="icon"
          aria-label="Đóng giỏ hàng"
          onClick={() => controller.setMobileCart(false)}
          className="lg:hidden"
        >
          <Icon name="X" size={20} />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <OrderCart
          cartItems={cartItems}
          updateLine={controller.updateLine}
          onRemoveItem={controller.handleRemoveItem}
          onClearCart={() => controller.setClearCartDialog(true)}
          tableNumber={controller.tableNumber}
          totalItems={totalItems}
          guidance={guidance}
        />
        {totalItems > 0 && (
          <div className="space-y-2">
            <label htmlFor="qr-notes" className="text-sm font-medium">
              Ghi chú đơn hàng
            </label>
            <Textarea
              id="qr-notes"
              className="max-h-32 border-muted-foreground bg-background"
              rows={2}
              maxLength={2000}
              value={controller.notes}
              onChange={(event) => controller.handleNotes(event.target.value)}
            />
            {preview && (preview.tax > 0 || preview.service > 0) && (
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt>Tiền món</dt>
                  <dd>{formatMoney(preview.subtotal)}</dd>
                </div>
                {preview.tax > 0 && (
                  <div className="flex justify-between">
                    <dt>VAT</dt>
                    <dd>{formatMoney(preview.tax)}</dd>
                  </div>
                )}
                {preview.service > 0 && (
                  <div className="flex justify-between">
                    <dt>Phí phục vụ</dt>
                    <dd>{formatMoney(preview.service)}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        )}
      </div>

      {totalItems > 0 && (
        <div className="shrink-0 space-y-2 border-t border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-sm [@media(max-height:500px)]:py-2">
          {problem ? (
            <p role="alert" className="text-red-700">
              {problem}
            </p>
          ) : (
            <p role="status" className="text-foreground">
              Các món đã chọn chưa được gửi.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {preview && (
              <div className="tabular-nums">
                <p className="text-xs">Tổng dự kiến</p>
                <p className="text-base font-semibold">
                  {formatMoney(preview.total)}
                </p>
              </div>
            )}
            <Button type="submit" size="lg" disabled={!controller.canSubmit}>
              {order.retryIn ? `Thử lại sau ${order.retryIn}s` : "Đặt món"}
            </Button>
          </div>
        </div>
      )}
    </form>
  )
}

function GuestOrderingMobileCartButton({ controller }: GuestOrderingViewProps) {
  const { totalItems, guidance } = controller
  return (
    <div className="shrink-0 border-t border-border bg-card px-3 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
      {guidance && !totalItems ? (
        <p role="status" className="p-2 text-center text-sm">
          {guidance}
        </p>
      ) : (
        <Button
          id="mobile-cart-trigger"
          variant="default"
          size="lg"
          aria-label={`Mở giỏ hàng, ${totalItems} món`}
          onClick={() => controller.setMobileCart(true)}
          fullWidth
          iconName="ShoppingCart"
        >
          <span aria-live="polite">Giỏ hàng ({totalItems})</span>
        </Button>
      )}
    </div>
  )
}
