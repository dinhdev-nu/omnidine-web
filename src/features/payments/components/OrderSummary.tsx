import { OrderTotals } from "@/features/orders/components/OrderTotals"
import type { Order } from "@/features/orders/order.types"
import { formatMoney } from "@/lib/format"
import type { ReceiptSnapshot } from "../payment.types"

export function BillDetails({ bill }: { bill: Order | ReceiptSnapshot }) {
  const table = "table_snapshot" in bill ? bill.table_snapshot : bill.table
  return (
    <>
      <p className="border-b px-3 pb-3 font-medium">
        Đơn #{bill.order_number} ·{" "}
        {table
          ? ["Bàn " + table.table_number, table.name]
              .filter(Boolean)
              .join(" · ")
          : "Mang về"}
      </p>
      <ul
        aria-label="Món tính tiền"
        className="max-h-72 divide-y overflow-y-auto border-b focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        tabIndex={0}
      >
        {bill.items.map((item) => {
          if ("status" in item && item.status === "cancelled") return null
          return (
            <li
              key={"order_item_id" in item ? item.order_item_id : item.id}
              className="space-y-1 p-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-medium">
                <span>{item.item_name}</span>
                <span className="tabular-nums">
                  {formatMoney(item.total_price)}
                </span>
              </div>
              <p className="text-xs tabular-nums">
                {item.quantity} × {formatMoney(item.unit_price)}
              </p>
              {item.notes && (
                <p className="text-xs whitespace-pre-wrap">
                  Ghi chú · {item.notes}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <OrderTotals order={bill} />
    </>
  )
}

export function OrderSummary({ order }: { order: Order }) {
  return (
    <section className="min-w-0 rounded-lg border bg-card text-sm wrap-anywhere">
      <h2 className="p-3 text-lg font-semibold">Chi tiết đơn hàng</h2>
      <BillDetails bill={order} />
    </section>
  )
}
