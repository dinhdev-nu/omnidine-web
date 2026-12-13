import { Link } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import { statusLabels } from "../order-query"
import type { Order } from "../order.types"

const badges = {
  pending: "bg-amber-100 text-amber-900",
  confirmed: "bg-blue-100 text-blue-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-muted text-foreground",
}
const time = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

function origin(order: Order) {
  const table = order.table_snapshot
  const place = table ? "Bàn " + table.table_number : "Mang về"
  return place + " · " + (order.source === "qr" ? "QR" : "POS")
}

function Status({ order }: { order: Order }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap",
        badges[order.status]
      )}
    >
      {statusLabels[order.status]}
    </span>
  )
}

export function OrderHeading({ order }: { order: Order }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h2 className="text-lg font-semibold wrap-anywhere sm:text-2xl">
          Đơn #{order.order_number}
        </h2>
        <p className="text-sm wrap-anywhere">
          {origin(order)} ·{" "}
          <time dateTime={order.created_at}>
            {time.format(new Date(order.created_at))}
          </time>
        </p>
      </div>
      <Status order={order} />
    </div>
  )
}

export function OrderList({
  orders,
  linkTo,
}: {
  orders: Order[]
  linkTo: (id: string) => string
}) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card text-sm">
      <table className="block w-full text-left lg:table">
        <caption className="sr-only">Danh sách đơn hàng</caption>
        <thead className="hidden border-b bg-muted/50 lg:table-header-group">
          <tr>
            {[
              "Số đơn",
              "Ngày tạo",
              "Hình thức",
              "Khách hàng",
              "Tổng tiền",
              "Trạng thái",
            ].map((label) => (
              <th key={label} scope="col" className="p-3 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block divide-y lg:table-row-group">
          {orders.map((order) => (
            <tr
              key={order.id}
              className="relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3 focus-within:bg-muted/40 hover:bg-muted/40 lg:table-row lg:[&>td]:p-3"
            >
              <td className="min-w-0">
                <Link
                  to={linkTo(order.id)}
                  aria-label={"Xem đơn " + order.order_number}
                  className="font-medium wrap-anywhere text-primary after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  #{order.order_number}
                </Link>
              </td>
              <td className="text-right text-xs tabular-nums lg:text-left lg:text-sm">
                <time dateTime={order.created_at}>
                  {time.format(new Date(order.created_at))}
                </time>
              </td>
              <td className="wrap-anywhere">{origin(order)}</td>
              <td className="max-w-40 text-right wrap-anywhere lg:text-left">
                {order.customer_name || (
                  <span className="text-muted-foreground">Khách lẻ</span>
                )}
              </td>
              <td className="font-semibold wrap-anywhere tabular-nums">
                {formatMoney(order.total_amount)}
              </td>
              <td>
                <div className="flex items-center justify-end gap-2 lg:justify-between">
                  <Status order={order} />
                  <ChevronRight aria-hidden="true" size={16} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
