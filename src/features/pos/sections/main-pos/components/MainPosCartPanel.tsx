import Icon from "@/components/AppIcon"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import Button from "@/components/ui/ordering-button"
import { useRequiredPosData } from "@/features/pos/contexts/usePosContext"
import { useDesktop } from "@/hooks/useDesktop"
import { formatMoney } from "@/lib/format"
import { previewCart } from "../cart-totals"
import OrderCart, { type OrderCartProps } from "./OrderCart"

interface MainPosCartPanelProps extends OrderCartProps {
  hasUnavailable: boolean
  canOrder: boolean
  isCreatingOrder: boolean
  onCreateOrder: () => void
}

export function MainPosCartPanel({
  hasUnavailable,
  canOrder,
  isCreatingOrder,
  onCreateOrder,
  ...cart
}: MainPosCartPanelProps) {
  const desktop = useDesktop()
  const { restaurant } = useRequiredPosData()
  const items = cart.state.cartItems
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const preview = hasUnavailable
    ? null
    : previewCart(items, restaurant.tax_rate, restaurant.service_charge_rate)

  const panel = (
    <>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-3 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1 sm:px-4 lg:py-4">
        {desktop ? (
          <h2 className="text-lg font-semibold text-foreground">Đơn hàng</h2>
        ) : (
          <>
            <DialogTitle>Đơn hàng</DialogTitle>
            <DialogDescription className="sr-only">
              Xem và cập nhật giỏ hàng hiện tại.
            </DialogDescription>
            <DialogClose asChild>
              <Button variant="ghost" size="icon" aria-label="Đóng giỏ hàng">
                <Icon name="X" size={20} aria-hidden="true" />
              </Button>
            </DialogClose>
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
        <OrderCart {...cart} itemCount={itemCount} preview={preview} />
      </div>
      {itemCount > 0 && (
        <div className="shrink-0 space-y-2 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:p-4">
          {hasUnavailable ? (
            <p role="alert" className="text-sm text-red-700">
              Xóa món đã ngừng bán để tiếp tục.
            </p>
          ) : preview ? (
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 text-lg font-semibold">
              <span>Tổng cộng</span>
              <span className="text-primary tabular-nums">
                {formatMoney(preview.total)}
              </span>
            </div>
          ) : (
            <p role="alert">Tổng tiền vượt giới hạn. Hãy giảm số lượng món.</p>
          )}
          <Button
            fullWidth
            iconName={isCreatingOrder ? "Loader2" : "FileText"}
            onClick={onCreateOrder}
            disabled={!preview || isCreatingOrder || !canOrder}
            aria-busy={isCreatingOrder}
          >
            {isCreatingOrder ? "Đang tạo đơn…" : "Tạo đơn hàng"}
          </Button>
        </div>
      )}
    </>
  )

  if (desktop)
    return (
      <aside
        aria-label="Giỏ hàng"
        className="flex min-h-0 w-96 shrink-0 flex-col border-l border-border bg-card"
      >
        {panel}
      </aside>
    )
  return (
    <Dialog>
      <div className="shrink-0 border-t border-border bg-card px-3 py-1.5">
        <DialogTrigger asChild>
          <Button
            fullWidth
            iconName="ShoppingCart"
            aria-label={`Mở giỏ hàng, ${itemCount} món`}
          >
            Giỏ hàng ({itemCount} món)
            {itemCount > 0 && preview && (
              <span className="ml-auto tabular-nums">
                {formatMoney(preview.total)}
              </span>
            )}
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent
        showCloseButton={false}
        overlayClassName="z-[1300] bg-black/45 backdrop-blur-sm"
        className="pos fixed top-0 left-0 z-[1301] flex h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-card p-0 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] ring-0 sm:max-w-none"
      >
        {panel}
      </DialogContent>
    </Dialog>
  )
}
