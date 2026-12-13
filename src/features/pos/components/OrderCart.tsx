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
import { useDesktop } from "@/hooks/useDesktop"
import { formatMoney } from "@/lib/format"
import type { Cart } from "../hooks/useCart"
import { CreationStatus } from "./CreationStatus"
import { CartForm } from "./CartForm"

export function OrderCart({ cart }: { cart: Cart }) {
  const desktop = useDesktop()
  const { count, preview, creation } = cart
  const showStatus = creation.pending || creation.submitting || creation.result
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
      {showStatus ? (
        <CreationStatus cart={cart} />
      ) : count || cart.draft.missing ? (
        <CartForm cart={cart} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto p-4 text-center">
          <Icon
            name="ShoppingCart"
            size={48}
            aria-hidden="true"
            className="mb-2 text-muted-foreground"
          />
          <h3 className="text-lg font-medium">Giỏ hàng trống</h3>
          <p className="max-w-xs text-sm text-pretty text-muted-foreground">
            {cart.data.receiving.can_order
              ? "Thêm món từ thực đơn để bắt đầu đơn hàng."
              : "Nhà hàng hiện chưa nhận đơn mới."}
          </p>
          {creation.error && (
            <p role="alert" className="text-sm text-red-700">
              {creation.error.message}
            </p>
          )}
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

  const reviewLabel = creation.result
    ? "Xem đơn vừa tạo"
    : "Kiểm tra đơn đang chờ"
  return (
    <Dialog>
      <div className="shrink-0 border-t border-border bg-card px-3 py-1.5">
        <DialogTrigger asChild>
          <Button
            fullWidth
            iconName="ShoppingCart"
            className="h-auto min-h-11 flex-wrap gap-y-1 py-2"
            aria-label={
              showStatus ? reviewLabel : "Mở giỏ hàng, " + count + " món"
            }
          >
            {showStatus ? reviewLabel : "Giỏ hàng (" + count + " món)"}
            {!showStatus && preview && (
              <span className="ml-auto max-w-full wrap-anywhere tabular-nums">
                {formatMoney(preview.total)}
              </span>
            )}
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent
        showCloseButton={false}
        overlayClassName="z-[1250] bg-black/45 backdrop-blur-sm"
        className="pos fixed top-0 left-0 z-[1251] flex h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-card p-0 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] ring-0 sm:max-w-none"
      >
        {panel}
      </DialogContent>
    </Dialog>
  )
}
