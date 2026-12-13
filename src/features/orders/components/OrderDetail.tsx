import { useState, type MouseEvent } from "react"
import { Calculator, ShoppingBag } from "lucide-react"
import Button from "@/components/ui/ordering-button"
import { formatMoney, formatRate } from "@/lib/format"
import type { Order, OrderItem, OrderItemStatus } from "../order.types"
import {
  OrderActionDialog,
  type DialogState,
  type OrderControls,
} from "./OrderActionDialog"
import type { OrderAction } from "./order-action"

interface Props extends OrderControls {
  canCheckout: boolean
}

const itemStates = {
  pending: "Chờ chế biến",
  preparing: "Đang chế biến",
  ready: "Đã làm xong",
  served: "Đã phục vụ",
  cancelled: "Đã hủy",
} satisfies Record<OrderItemStatus, string>

function nextStep(status: OrderItemStatus, takeaway: boolean) {
  switch (status) {
    case "pending":
      return { status: "preparing", label: "Bắt đầu chế biến" } as const
    case "preparing":
      return { status: "ready", label: "Hoàn tất chế biến" } as const
    case "ready":
      return {
        status: "served",
        label: takeaway ? "Đã giao khách" : "Đã phục vụ",
      } as const
  }
}

function Totals({ order }: { order: Order }) {
  const discount =
    order.discount_type === "percent"
      ? "Giảm giá (" + formatRate(order.discount_value) + "%)"
      : "Giảm giá"
  const rows = [
    ["Tạm tính", order.subtotal],
    [discount, -order.discount_amount],
    ["Thuế (" + formatRate(order.tax_rate) + "%)", order.tax_amount],
    [
      "Phí dịch vụ (" + formatRate(order.service_charge_rate) + "%)",
      order.service_charge_amount,
    ],
  ] as const
  return (
    <dl className="space-y-2 p-3 tabular-nums">
      {rows.map(([label, amount]) => (
        <div className="flex flex-wrap justify-between gap-x-3" key={label}>
          <dt>{label}</dt>
          <dd>{formatMoney(amount || 0)}</dd>
        </div>
      ))}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t pt-2 font-semibold">
        <dt>
          {order.status === "cancelled" ? "Tổng trước khi hủy" : "Tổng cộng"}
        </dt>
        <dd className="text-lg text-primary">
          {formatMoney(order.total_amount)}
        </dd>
      </div>
    </dl>
  )
}

function ItemInfo({
  item,
  label,
  takeaway,
  pending,
}: {
  item: OrderItem
  label: string
  takeaway: boolean
  pending: boolean
}) {
  const cancelled = item.status === "cancelled"
  const status =
    item.status === "served" && takeaway
      ? "Đã giao khách"
      : item.status === "pending" && pending
        ? "Chờ xác nhận"
        : itemStates[item.status]
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h4 className="font-medium">{label}</h4>
        <span
          className={cancelled ? "line-through" : "font-semibold tabular-nums"}
        >
          {formatMoney(item.total_price)}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="tabular-nums">
          {item.quantity} × {formatMoney(item.unit_price)}
        </span>
        <span className="rounded-md bg-muted px-2 py-1">{status}</span>
      </div>
      {item.notes && <p className="whitespace-pre-wrap">{item.notes}</p>}
      {item.cancel_reason && (
        <p className="text-red-700">Lý do hủy món · {item.cancel_reason}</p>
      )}
    </>
  )
}

export function OrderDetail({ canCheckout, ...controls }: Props) {
  const { order, role, items, suspended, saving, blocked, onChange } = controls
  const [dialog, setDialog] = useState<DialogState>()
  const owner = role === "owner"
  const pending =
    order.payment_status === "unpaid" &&
    order.status === "pending" &&
    order.source === "qr"
  const confirmed =
    order.payment_status === "unpaid" && order.status === "confirmed"
  const takeaway = order.order_type === "takeaway"
  const nameCounts = new Map<string, number>()
  for (const { item_name } of order.items)
    nameCounts.set(item_name, (nameCounts.get(item_name) ?? 0) + 1)
  const active = order.items.filter((item) => item.status !== "cancelled")
  const served = active.some((item) => item.status === "served")
  const readyToPay =
    canCheckout &&
    confirmed &&
    order.total_amount > 0 &&
    active.length > 0 &&
    active.every((item) => item.status === "served")
  const canAdd =
    confirmed &&
    !suspended &&
    order.items.length < 1000 &&
    items.some((item) => item.is_available)
  const locked = saving || blocked
  function open(action: OrderAction, lineLabel?: string) {
    return (event: MouseEvent<HTMLButtonElement>) =>
      setDialog({
        action,
        lineLabel,
        orderId: order.id,
        version: order.version,
        role,
        trigger: event.currentTarget,
      })
  }
  return (
    <section className="@container min-w-0 space-y-3 text-sm wrap-anywhere">
      {pending && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="outline"
            className="text-red-700"
            disabled={locked}
            onClick={open({ kind: "cancel" })}
          >
            Từ chối đơn
          </Button>
          <Button
            iconName="Check"
            disabled={locked}
            onClick={() => void onChange({ kind: "confirm" })}
          >
            Xác nhận đơn
          </Button>
        </div>
      )}
      <div className="grid items-start gap-3 @3xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-3">
          {(order.customer_name ||
            order.customer_phone ||
            order.notes ||
            order.cancel_reason) && (
            <div className="space-y-1 rounded-lg border bg-card p-3">
              {(order.customer_name || order.customer_phone) && (
                <p className="font-medium">
                  {[order.customer_name, order.customer_phone]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {order.notes && (
                <p className="whitespace-pre-wrap">
                  Ghi chú đơn · {order.notes}
                </p>
              )}
              {order.cancel_reason && (
                <p className="text-red-700">
                  Lý do hủy đơn · {order.cancel_reason}
                </p>
              )}
            </div>
          )}
          <div className="overflow-hidden rounded-lg border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-3 py-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <ShoppingBag size={16} aria-hidden="true" />
                {order.status === "cancelled"
                  ? "Món trước khi hủy"
                  : "Món ăn"}{" "}
                ({order.items.length})
              </h3>
              {canAdd && (
                <Button
                  variant="outline"
                  size="sm"
                  iconName="Plus"
                  disabled={locked}
                  onClick={open({ kind: "add" })}
                >
                  Thêm món
                </Button>
              )}
            </div>
            <div className="divide-y">
              {order.items.map((item, index) => {
                const label =
                  nameCounts.get(item.item_name) === 1
                    ? item.item_name
                    : item.item_name + " · dòng " + (index + 1)
                const step = confirmed && nextStep(item.status, takeaway)
                const editable =
                  (pending || confirmed) && item.status === "pending"
                const canCancel =
                  (pending || confirmed) &&
                  active.length > 1 &&
                  (editable ||
                    (owner &&
                      (item.status === "preparing" || item.status === "ready")))
                return (
                  <article
                    aria-label={label}
                    key={item.id}
                    className="space-y-2 p-3"
                  >
                    <ItemInfo
                      item={item}
                      label={label}
                      takeaway={takeaway}
                      pending={pending}
                    />
                    {(step || editable || canCancel) && (
                      <div className="flex flex-wrap gap-2">
                        {step && (
                          <Button
                            size="sm"
                            disabled={locked}
                            aria-label={step.label + " " + label}
                            onClick={() =>
                              void onChange({
                                kind: "progress",
                                itemId: item.id,
                                status: step.status,
                              })
                            }
                          >
                            {step.label}
                          </Button>
                        )}
                        {editable && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={locked}
                            aria-label={"Sửa món " + label}
                            onClick={open({ kind: "edit", item }, label)}
                          >
                            Sửa món
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-700"
                            disabled={locked}
                            aria-label={"Hủy món " + label}
                            onClick={open({ kind: "cancelItem", item }, label)}
                          >
                            Hủy món
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="overflow-hidden rounded-lg border bg-card">
            <h3 className="flex items-center gap-2 border-b bg-muted/50 px-3 py-2 font-semibold">
              <Calculator size={16} aria-hidden="true" />
              Tổng kết
            </h3>
            <Totals order={order} />
            {order.discount_reason && (
              <p className="px-3 pb-3 text-sm">
                {order.discount_type === "none"
                  ? "Lý do bỏ giảm giá"
                  : "Lý do giảm giá"}{" "}
                · {order.discount_reason}
              </p>
            )}
            {confirmed && owner && (
              <div className="px-3 pb-3">
                <Button
                  variant="outline"
                  fullWidth
                  disabled={locked}
                  onClick={open({ kind: "discount" })}
                >
                  Giảm giá
                </Button>
              </div>
            )}
          </div>
          {readyToPay && (
            <p
              role="status"
              className="rounded-lg border bg-card p-3 text-center font-medium"
            >
              Sẵn sàng thanh toán
            </p>
          )}
          {confirmed && owner && !served && (
            <Button
              variant="outline"
              fullWidth
              className="text-red-700"
              disabled={locked}
              onClick={open({ kind: "cancel" })}
            >
              Hủy đơn
            </Button>
          )}
        </div>
      </div>
      {dialog && (
        <OrderActionDialog
          {...controls}
          dialog={dialog}
          onClose={() => setDialog(undefined)}
        />
      )}
    </section>
  )
}
