import { formatMoney, formatRate } from "@/lib/format"
import type { OrderTotals as Totals, OrderStatus } from "../order.types"

export function OrderTotals({
  order,
}: {
  order: Totals & { status?: OrderStatus }
}) {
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
