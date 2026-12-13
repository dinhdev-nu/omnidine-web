import { useId, useState, type FormEvent, type RefObject } from "react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import Button from "@/components/ui/ordering-button"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import { Textarea } from "@/components/ui/textarea"
import type { CatalogItem, MenuCatalogData } from "@/features/menu/menu.types"
import { formatMoney, formatRate } from "@/lib/format"
import type { Order, OrderChange, OrderItem } from "../order.types"
import {
  readOrderChange,
  type FormError,
  type OrderAction,
} from "./order-action"

export interface OrderControls extends MenuCatalogData {
  order: Order
  role: "owner" | "staff"
  suspended: boolean
  blocked: boolean
  saving: boolean
  message: string
  fallbackFocusRef: RefObject<HTMLElement | null>
  onChange: (change: OrderChange) => Promise<boolean>
}

export interface DialogState {
  action: OrderAction
  lineLabel?: string
  orderId: string
  version: number
  role: OrderControls["role"]
  trigger: HTMLButtonElement
}

interface Props extends OrderControls {
  dialog: DialogState
  onClose: () => void
}

function QuantityAndNotes({
  item,
  max = 99,
  error,
}: {
  item?: OrderItem
  max?: number
  error?: string
}) {
  return (
    <div className="grid min-w-0 items-start gap-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
      <TextField
        type="number"
        name="quantity"
        label="Số lượng"
        error={error}
        inputMode="numeric"
        min={1}
        max={max}
        step={1}
        defaultValue={item?.quantity ?? 1}
        required
      />
      <label className="min-w-0 space-y-2 font-medium">
        Ghi chú món
        <Textarea
          className="mt-2 max-h-36 border-border bg-background font-normal"
          name="notes"
          maxLength={2000}
          defaultValue={item?.notes ?? ""}
        />
      </label>
    </div>
  )
}

function AdditionalItems({
  items,
  categories,
  limit,
}: MenuCatalogData & { limit: number }) {
  const [rows, setRows] = useState<{ id: number; item?: CatalogItem }[]>([
    { id: 0 },
  ])
  const available = new Map(
    items.filter((item) => item.is_available).map((item) => [item.id, item])
  )
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]))
  const options = [...available.values()].map((item) => (
    <option key={item.id} value={item.id}>
      {item.name} · {formatMoney(item.base_price)} ·{" "}
      {categoryNames.get(item.category_id)}
    </option>
  ))
  return (
    <>
      {rows.map(({ id, item }, index) => {
        const latest = item && available.get(item.id)
        // Never let a native select silently substitute a dish after a menu refresh.
        const changed =
          item &&
          (latest?.base_price !== item.base_price || latest?.name !== item.name)
        return (
          <div className="min-w-0 space-y-3" key={id}>
            <div className="flex min-w-0 items-end gap-2">
              <NativeSelect
                name="menu_item_id"
                label={rows.length > 1 ? "Món " + (index + 1) : "Món"}
                required
                value={changed ? "" : (item?.id ?? "")}
                placeholder="Chọn món"
                wrapperClassName="min-w-0 flex-1"
                error={
                  changed ? "Món đã thay đổi. Vui lòng chọn lại." : undefined
                }
                onChange={(event) => {
                  const selected = available.get(event.target.value)
                  setRows(
                    rows.map((row) =>
                      row.id === id ? { id, item: selected } : row
                    )
                  )
                }}
              >
                {options}
              </NativeSelect>
              {rows.length > 1 && (
                <Button
                  variant="outline"
                  iconName="X"
                  aria-label={"Bỏ dòng " + (index + 1)}
                  onClick={() => setRows(rows.filter((row) => row.id !== id))}
                />
              )}
            </div>
            <QuantityAndNotes />
          </div>
        )
      })}
      {rows.length < limit && (
        <Button
          variant="outline"
          iconName="Plus"
          size="sm"
          onClick={() =>
            setRows([...rows, { id: rows[rows.length - 1].id + 1 }])
          }
        >
          Thêm dòng
        </Button>
      )}
    </>
  )
}

function DiscountFields({ order, error }: { order: Order; error?: string }) {
  const [type, setType] = useState<string>(
    order.discount_type === "none" ? "fixed" : order.discount_type
  )
  const percent = type === "percent"
  return (
    <>
      <NativeSelect
        name="discount_type"
        label="Loại giảm giá"
        value={type}
        onChange={(e) => setType(e.target.value)}
      >
        <option value="fixed">Số tiền</option>
        <option value="percent">Phần trăm</option>
        {order.discount_type !== "none" && (
          <option value="none">Bỏ giảm giá</option>
        )}
      </NativeSelect>
      {type !== "none" && (
        <TextField
          key={type}
          label={percent ? "Mức giảm (%)" : "Mức giảm (VNĐ)"}
          name="discount_value"
          error={error}
          inputMode={percent ? "decimal" : "numeric"}
          required
          defaultValue={
            order.discount_type === type
              ? percent
                ? formatRate(order.discount_value)
                : order.discount_value
              : ""
          }
          description={
            percent
              ? "Nhập 10 để giảm 10%. Tối đa 4 chữ số thập phân."
              : "Tạm tính " + formatMoney(order.subtotal)
          }
        />
      )}
    </>
  )
}

export function OrderActionDialog({
  dialog,
  order,
  items,
  categories,
  suspended,
  role,
  blocked,
  saving,
  message,
  fallbackFocusRef,
  onChange,
  onClose,
}: Props) {
  const { action, trigger } = dialog
  const { kind } = action
  const [issue, setIssue] = useState<FormError>()
  const reasonError = useId()
  const stale =
    dialog.orderId !== order.id ||
    dialog.version !== order.version ||
    dialog.role !== role
  const destructive = kind === "cancel" || kind === "cancelItem"
  const [title, submitLabel] = {
    cancel: [
      order.status === "pending" ? "Từ chối đơn" : "Hủy đơn",
      "Xác nhận",
    ],
    cancelItem: ["Hủy món", "Xác nhận"],
    edit: ["Sửa món", "Lưu thay đổi"],
    add: ["Thêm món", "Thêm vào đơn"],
    discount: ["Giảm giá", "Áp dụng"],
  }[kind]
  const limited =
    action.kind === "edit" &&
    (suspended ||
      !items.some(
        (item) => item.id === action.item.menu_item_id && item.is_available
      ))
  const warning =
    stale && !saving
      ? "Đơn đã thay đổi. Đóng hộp thoại và kiểm tra lại trước khi tiếp tục."
      : kind === "add" && suspended
        ? "Nhà hàng đang bị tạm ngưng."
        : ""
  const disabled = blocked || saving || !!warning

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    const form = event.currentTarget
    const change = readOrderChange(action, new FormData(form), order.subtotal)
    if ("field" in change) {
      setIssue(change)
      form.querySelector<HTMLElement>('[name="' + change.field + '"]')?.focus()
      return
    }
    if (await onChange(change)) onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose()
      }}
    >
      <DialogContent
        className="pos min-w-0 grid-cols-1 rounded-lg bg-card sm:max-w-lg"
        overlayClassName="bg-black/50"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          const target =
            trigger.isConnected && !trigger.disabled
              ? trigger
              : fallbackFocusRef.current
          if (target) {
            event.preventDefault()
            target.focus()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere text-foreground">
            {order.order_number}
            {"item" in action &&
              " · " +
                (dialog.lineLabel ?? action.item.item_name) +
                " × " +
                action.item.quantity}
            {action.kind === "cancelItem" && action.item.notes && (
              <span className="mt-1 block whitespace-pre-wrap">
                Ghi chú · {action.item.notes}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          className="min-w-0 space-y-4 [&_[role=alert]]:text-red-700"
          onChange={() => setIssue(undefined)}
        >
          <fieldset
            className="grid min-w-0 grid-cols-1 gap-4"
            disabled={saving || stale}
          >
            {action.kind === "edit" && (
              <>
                {limited && (
                  <p>Chỉ có thể giảm số lượng hoặc sửa ghi chú của món này.</p>
                )}
                <QuantityAndNotes
                  item={action.item}
                  error={
                    issue?.field === "quantity" ? issue.message : undefined
                  }
                  max={limited ? action.item.quantity : 99}
                />
              </>
            )}
            {kind === "add" && (
              <AdditionalItems
                items={items}
                categories={categories}
                limit={Math.min(100, 1000 - order.items.length)}
              />
            )}
            {kind === "discount" && (
              <DiscountFields
                order={order}
                error={
                  issue?.field === "discount_value" ? issue.message : undefined
                }
              />
            )}
            {(destructive || kind === "discount") && (
              <label className="font-medium">
                Lý do{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
                <Textarea
                  className="mt-2 max-h-36 border-border bg-background font-normal"
                  name="reason"
                  aria-invalid={issue?.field === "reason"}
                  aria-describedby={
                    issue?.field === "reason" ? reasonError : undefined
                  }
                  maxLength={500}
                  required
                />
              </label>
            )}
          </fieldset>
          {issue?.field === "reason" && (
            <p role="alert" id={reasonError}>
              {issue.message}
            </p>
          )}
          {(warning || message) && <p role="alert">{warning || message}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={saving}>
                Đóng
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant={destructive ? "error" : "default"}
              disabled={disabled}
            >
              {saving ? "Đang lưu…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
