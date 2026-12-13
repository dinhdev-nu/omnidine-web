import Icon from "@/components/AppIcon"
import { TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { formatMoney } from "@/lib/format"
import type { CartLine, LineChange } from "./cart-selection"

function SelectionPrice({ item }: { item: CartLine }) {
  if (!item.available)
    return (
      <p role="status" className="text-sm text-red-700">
        Món này đã ngừng bán.
      </p>
    )

  return (
    <>
      <p className="text-xs text-foreground tabular-nums">
        {formatMoney(item.price)} × {item.quantity}
      </p>
      {item.previousPrice !== undefined && (
        <p role="status" className="text-xs text-primary">
          Giá đã đổi từ {formatMoney(item.previousPrice)}
        </p>
      )}
    </>
  )
}

interface Props {
  lines: CartLine[]
  updateLine: (id: string, change: LineChange) => void
  remove: (id: string) => void
}

export function CartItems({ lines, updateLine, remove }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {lines.map((item) => (
        <article
          key={item.id}
          className="min-w-0 rounded-lg border border-border bg-muted/30 p-3"
        >
          <div className="flex flex-col gap-2 min-[390px]:flex-row min-[390px]:items-start min-[390px]:justify-between">
            <div className="min-w-0">
              <h3 className="text-sm font-medium wrap-anywhere text-foreground">
                {item.name}
              </h3>
              <SelectionPrice item={item} />
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label={`Giảm số lượng ${item.name}`}
                onClick={() =>
                  updateLine(item.id, { quantity: item.quantity - 1 })
                }
                disabled={item.quantity <= 1}
              >
                <Icon name="Minus" size={16} aria-hidden="true" />
              </Button>
              <span className="min-w-10 text-center text-sm font-medium tabular-nums">
                {item.quantity}
              </span>
              <Button
                variant="outline"
                size="icon"
                disabled={!item.canIncrease}
                aria-label={`Tăng số lượng ${item.name}`}
                onClick={() =>
                  updateLine(item.id, { quantity: item.quantity + 1 })
                }
              >
                <Icon name="Plus" size={16} aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                onClick={() => remove(item.id)}
                className="text-foreground hover:text-destructive"
              >
                <Icon name="X" size={16} aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <TextField
              type="text"
              wrapperClassName="min-w-0 flex-1"
              name={`item-note-${item.id}`}
              aria-label={`Ghi chú cho ${item.name}`}
              autoComplete="off"
              maxLength={2000}
              placeholder="Ghi chú cho món này…"
              value={item.note ?? ""}
              onChange={(event) =>
                updateLine(item.id, { note: event.target.value })
              }
              className="text-xs"
            />
            {item.available && (
              <span className="shrink-0 text-right font-semibold text-primary tabular-nums sm:text-left">
                {formatMoney(item.price * item.quantity)}
              </span>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}
