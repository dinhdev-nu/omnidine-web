import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { formatMoney } from "@/lib/format"
import { posOrderPath } from "@/routes/paths"
import type { Cart } from "../hooks/useCart"

export function CreationStatus({ cart }: { cart: Cart }) {
  const { creation, data } = cart
  const { pending, result, submitting, error, retryIn } = creation
  if (result) {
    return (
      <div className="min-h-0 space-y-4 overflow-y-auto p-4">
        <div role="status" className="space-y-2">
          <p className="text-lg font-semibold wrap-anywhere">
            {result.order_number}
          </p>
          <p>
            {result.order_type === "takeaway"
              ? "Mang về"
              : "Bàn " + result.table_snapshot?.table_number}
          </p>
          <p>
            {result.status === "completed"
              ? "Đã thanh toán"
              : result.status === "cancelled"
                ? "Đã hủy"
                : "Đã tạo đơn hàng"}
          </p>
          <p className="font-semibold text-primary tabular-nums">
            {formatMoney(result.total_amount)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to={posOrderPath(data.restaurant.slug, result.id)}>
              Xem đơn hàng
            </Link>
          </Button>
          <Button variant="outline" onClick={creation.reset}>
            Đơn mới
          </Button>
        </div>
      </div>
    )
  }
  if (submitting)
    return (
      <output className="flex items-center gap-2 p-4">
        <Spinner />
        Đang xử lý đơn hàng…
      </output>
    )

  if (!pending) return null
  const { payload } = pending
  const table =
    payload?.table_id &&
    data.tables.find((item) => item.id === payload.table_id)
  const names = new Map(data.items.map((item) => [item.id, item.name]))
  return (
    <div className="min-h-0 space-y-4 overflow-y-auto p-4 text-sm">
      <div role="alert" className="space-y-1">
        <h3 className="text-base font-semibold">Chưa xác nhận được đơn hàng</h3>
        {error && <p className="text-red-700">{error.message}</p>}
        <p>
          {payload
            ? "Kiểm tra đơn đã tạo hoặc thử lại đúng yêu cầu trước."
            : "Kiểm tra kết quả lần gửi trước khi tạo đơn mới."}
        </p>
      </div>
      {payload && (
        <div className="space-y-2 rounded-lg border p-3">
          <p className="font-medium">
            {table
              ? "Bàn " + table.table_number
              : payload.order_type === "takeaway"
                ? "Mang về"
                : "Tại chỗ"}
          </p>
          <ul className="space-y-2">
            {payload.items.map((item) => (
              <li key={item.menu_item_id} className="wrap-anywhere">
                <p>
                  {item.quantity} ×{" "}
                  {names.get(item.menu_item_id) ??
                    "Món không còn trong thực đơn"}
                </p>
                {item.notes && (
                  <p className="text-muted-foreground">{item.notes}</p>
                )}
              </li>
            ))}
          </ul>
          {payload.notes && (
            <p className="wrap-anywhere whitespace-pre-line">{payload.notes}</p>
          )}
        </div>
      )}
      {retryIn > 0 && <p role="status">Thử lại sau {retryIn}s</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!!retryIn} onClick={cart.check}>
          Kiểm tra đơn
        </Button>
        {payload && (
          <Button variant="outline" disabled={!!retryIn} onClick={cart.retry}>
            Thử lại
          </Button>
        )}
      </div>
    </div>
  )
}
