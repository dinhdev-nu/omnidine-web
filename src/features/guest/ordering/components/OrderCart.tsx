import Icon from "@/components/AppIcon"
import { formatMoney } from "@/lib/format"
import Button from "@/components/ui/ordering-button"
import { TextField } from "@/components/ui/form-field"

import type { CartItem } from "../types"

interface OrderCartProps {
  cartItems: CartItem[]
  onUpdateQuantity: (itemId: string, quantity: number) => void
  onRemoveItem: (itemId: string) => void
  onUpdateNote: (itemId: string, note: string) => void
  onClearCart: () => void
  tableNumber?: string
  availableIds: ReadonlySet<string>
  canAdd: boolean
}

const OrderCart = ({
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onUpdateNote,
  onClearCart,
  tableNumber,
  availableIds,
  canAdd,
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
          Chọn món trong thực đơn rồi gọi nhân viên để đặt món.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">
            Món đã chọn ({cartItems.length})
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

      <div className="flex flex-col gap-3">
        {cartItems.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-border bg-muted/30 p-3"
          >
            {!availableIds.has(item.id) && (
              <p className="text-sm text-red-700">Món này đã ngừng bán.</p>
            )}
            <div className="mb-2 flex flex-col gap-2">
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-medium text-foreground">
                  {item.name}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {formatMoney(item.price)} x {item.quantity}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Giảm số lượng ${item.name}`}
                  onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                  disabled={item.quantity <= 1}
                  className="touch-target h-9 w-9 sm:h-8 sm:w-8"
                >
                  <Icon name="Minus" size={16} className="sm:h-3.5 sm:w-3.5" />
                </Button>
                <span className="w-10 text-center text-sm font-medium sm:w-8">
                  {item.quantity}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!canAdd || !availableIds.has(item.id)}
                  aria-label={`Tăng số lượng ${item.name}`}
                  onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                  className="touch-target h-9 w-9 sm:h-8 sm:w-8"
                >
                  <Icon name="Plus" size={16} className="sm:h-3.5 sm:w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                  onClick={() => onRemoveItem(item.id)}
                  className="touch-target ml-1 h-9 w-9 text-destructive hover:text-destructive sm:h-8 sm:w-8"
                >
                  <Icon name="X" size={16} className="sm:h-3.5 sm:w-3.5" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <TextField
                type="text"
                name={`item-note-${item.id}`}
                aria-label={`Ghi chú cho ${item.name}`}
                placeholder="Ghi chú cho món này..."
                value={item.note ?? ""}
                onChange={(event) => onUpdateNote(item.id, event.target.value)}
                className="text-xs"
              />
              <span className="text-right font-semibold text-primary">
                {formatMoney(item.price * item.quantity)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default OrderCart
