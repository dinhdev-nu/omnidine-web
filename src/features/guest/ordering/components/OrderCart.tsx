import Icon from "@/components/AppIcon"
import Button from "@/components/ui/ordering-button"

import { CartItems } from "@/features/menu/CartItems"
import type { CartLine, LineChange } from "@/features/menu/cart-selection"

interface OrderCartProps {
  cartItems: CartLine[]
  updateLine: (lineId: number, change: LineChange) => void
  onRemoveItem: (lineId: number) => void
  onClearCart: () => void
  tableNumber?: string
  totalItems: number
  guidance: string | null
}

const OrderCart = ({
  cartItems,
  updateLine,
  onRemoveItem,
  onClearCart,
  tableNumber,
  totalItems,
  guidance,
}: OrderCartProps) => {
  if (cartItems.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center text-center">
        <Icon
          name="ShoppingCart"
          size={48}
          className="mb-4 text-muted-foreground"
        />
        <h3 className="mb-2 text-lg font-medium text-muted-foreground">
          Giỏ hàng trống
        </h3>
        <p className="text-sm text-muted-foreground">
          {guidance ?? "Chọn món trong thực đơn để đặt tại bàn."}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h3 className="text-lg font-semibold text-foreground">
            Món đã chọn ({totalItems})
          </h3>
          <Button
            variant="ghost"
            size="sm"
            iconName="Trash2"
            onClick={onClearCart}
            className="text-red-700"
          >
            Xóa tất cả
          </Button>
        </div>

        {tableNumber && (
          <p className="text-sm wrap-anywhere text-muted-foreground">
            Ăn tại bàn {tableNumber} · QR
          </p>
        )}
      </div>

      <CartItems
        lines={cartItems}
        remove={onRemoveItem}
        updateLine={updateLine}
      />
    </div>
  )
}

export default OrderCart
