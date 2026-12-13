import type { ReactNode } from "react"
import { Calculator, ShoppingBag } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format"
import { OrderTotals } from "./OrderTotals"
import type { Order, OrderItem, OrderItemStatus } from "../order.types"

const itemStates = {
  pending: "Chờ chế biến",
  preparing: "Đang chế biến",
  ready: "Đã làm xong",
  served: "Đã phục vụ",
  cancelled: "Đã hủy",
} satisfies Record<OrderItemStatus, string>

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
        <p className="text-red-700 dark:text-red-400">
          Lý do hủy món · {item.cancel_reason}
        </p>
      )}
    </>
  )
}

interface Props {
  order: Order
  addItem?: ReactNode
  renderItemActions?: (item: OrderItem, label: string) => ReactNode
  discount?: ReactNode
  paymentPath?: string
  children?: ReactNode
}

export function OrderSummary({
  order,
  addItem,
  renderItemActions,
  discount,
  paymentPath,
  children,
}: Props) {
  const nameCounts = new Map<string, number>()
  for (const { item_name } of order.items)
    nameCounts.set(item_name, (nameCounts.get(item_name) ?? 0) + 1)
  return (
    <section className="@container min-w-0 text-sm wrap-anywhere">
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
                <p className="text-red-700 dark:text-red-400">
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
              {addItem}
            </div>
            <div className="divide-y">
              {order.items.map((item, index) => {
                const label =
                  nameCounts.get(item.item_name) === 1
                    ? item.item_name
                    : item.item_name + " · dòng " + (index + 1)
                return (
                  <article
                    aria-label={label}
                    key={item.id}
                    className="space-y-2 p-3"
                  >
                    <ItemInfo
                      item={item}
                      label={label}
                      takeaway={order.order_type === "takeaway"}
                      pending={order.status === "pending"}
                    />
                    {renderItemActions?.(item, label)}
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
            <OrderTotals order={order} />
            {order.discount_reason && (
              <p className="px-3 pb-3 text-sm">
                {order.discount_type === "none"
                  ? "Lý do bỏ giảm giá"
                  : "Lý do giảm giá"}{" "}
                · {order.discount_reason}
              </p>
            )}
            {discount}
          </div>
          {paymentPath && (
            <Button asChild className="min-h-11 w-full">
              <Link to={paymentPath}>
                {order.payment_status === "paid"
                  ? "Xem biên nhận"
                  : "Thanh toán"}
              </Link>
            </Button>
          )}
          {children}
        </div>
      </div>
    </section>
  )
}
