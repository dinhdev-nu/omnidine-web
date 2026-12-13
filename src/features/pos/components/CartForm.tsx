import { useState } from "react"
import { ClearCartDialog } from "@/components/ui/clear-cart-dialog"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { Textarea } from "@/components/ui/textarea"
import { CartItems } from "@/features/menu/CartItems"
import { formatMoney, formatRate } from "@/lib/format"
import type { Cart } from "../hooks/useCart"

export function CartForm({ cart }: { cart: Cart }) {
  const [confirmClear, setConfirmClear] = useState(false)
  const { draft, options, edit, count, preview, creation } = cart

  return (
    <>
      <form
        className="order-cart flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault()
          void cart.submit()
        }}
      >
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-4">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <p className="font-semibold">{count} món đã chọn</p>
            <Button
              variant="ghost"
              size="sm"
              iconName="Trash2"
              onClick={() => setConfirmClear(true)}
            >
              Xóa tất cả
            </Button>
          </div>

          <NativeSelect
            name="pos-order-type"
            label="Loại đơn"
            required
            placeholder="Chọn loại đơn"
            value={draft.type}
            onChange={(event) => {
              const type = event.target.value
              if (type === "dine_in" || type === "takeaway")
                edit({ type, tableId: "" })
            }}
          >
            <option value="dine_in">Tại chỗ</option>
            <option value="takeaway">Mang về</option>
          </NativeSelect>
          {draft.type === "dine_in" && (
            <NativeSelect
              name="pos-order-table"
              label="Chọn bàn"
              required
              options={options}
              value={draft.tableId ?? ""}
              onChange={(event) => edit({ tableId: event.target.value })}
              placeholder="Chọn bàn"
              description={!options.length ? "Không có bàn trống." : undefined}
              error={
                draft.tableId === null
                  ? "Bàn đã chọn không còn trống. Hãy chọn bàn khác."
                  : undefined
              }
              wrapperClassName="[&_[role=alert]]:text-red-700"
            />
          )}
          {!!draft.missing && (
            <div className="rounded-lg border p-3 text-sm">
              <p role="alert">{draft.missing} món không còn trong thực đơn.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => edit({ missing: 0 })}
              >
                Bỏ món không còn bán
              </Button>
            </div>
          )}
          <CartItems
            lines={cart.lines}
            updateLine={cart.updateLine}
            remove={cart.remove}
          />

          <TextField
            label="Tên khách hàng"
            name="pos-customer-name"
            autoComplete="off"
            maxLength={120}
            placeholder="Nhập tên khách…"
            value={draft.name}
            onChange={(event) => edit({ name: event.target.value })}
          />
          <TextField
            label="Số điện thoại"
            name="pos-customer-phone"
            type="tel"
            autoComplete="off"
            maxLength={30}
            placeholder="Nhập số điện thoại…"
            value={draft.phone}
            onChange={(event) => edit({ phone: event.target.value })}
          />
          <div className="space-y-2">
            <label htmlFor="pos-order-notes" className="text-sm font-medium">
              Ghi chú đơn hàng
            </label>
            <Textarea
              id="pos-order-notes"
              name="pos-order-notes"
              maxLength={2000}
              autoComplete="off"
              placeholder="Nhập ghi chú đơn hàng…"
              value={draft.notes}
              onChange={(event) => edit({ notes: event.target.value })}
              className="max-h-36 border-border bg-background text-sm"
            />
          </div>
          {preview && (
            <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-t border-border pt-4 text-sm wrap-anywhere tabular-nums [&_dd]:text-right [&_dt]:text-muted-foreground">
              <dt>Tạm tính</dt>
              <dd>{formatMoney(preview.subtotal)}</dd>
              <dt>VAT ({formatRate(preview.taxRate)}%)</dt>
              <dd>{formatMoney(preview.tax)}</dd>
              <dt>Phí phục vụ ({formatRate(preview.serviceRate)}%)</dt>
              <dd>{formatMoney(preview.service)}</dd>
            </dl>
          )}
        </div>
        <div className="max-h-[55dvh] shrink-0 space-y-2 overflow-y-auto border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:p-4">
          {creation.error && (
            <p role="alert" className="text-sm text-red-700">
              {creation.error.message}
            </p>
          )}
          {preview ? (
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 text-lg font-semibold">
              <span>Tổng cộng</span>
              <span className="text-primary tabular-nums">
                {formatMoney(preview.total)}
              </span>
            </div>
          ) : (
            <p role="alert" className="text-sm text-red-700">
              {cart.hasUnavailable || draft.missing
                ? "Xóa món đã ngừng bán để tiếp tục."
                : "Tổng tiền vượt giới hạn. Hãy giảm số lượng món."}
            </p>
          )}
          <Button
            fullWidth
            type="submit"
            iconName="FileText"
            disabled={!cart.canSubmit}
          >
            {creation.retryIn
              ? "Thử lại sau " + creation.retryIn + "s"
              : "Tạo đơn hàng"}
          </Button>
        </div>
      </form>
      <ClearCartDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={cart.clear}
      />
    </>
  )
}
