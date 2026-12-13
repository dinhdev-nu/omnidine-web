import type { ListOrdersQuery, OrderStatus } from "./order.types"

export const statusLabels = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
} satisfies Record<OrderStatus, string>

const validId = /^[0-9a-f]{24}$/i
export function validOrderId(id: string) {
  return validId.test(id)
}

export function parseFilters(params: URLSearchParams): ListOrdersQuery {
  const status = params.get("status")
  const orderType = params.get("order_type")
  const table = params.get("table_id")
  const date = params.get("date")
  const page = Number(params.get("page"))
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    limit: 20,
    status:
      status === "pending" ||
      status === "confirmed" ||
      status === "completed" ||
      status === "cancelled"
        ? status
        : undefined,
    order_type:
      orderType === "takeaway" || orderType === "dine_in"
        ? orderType
        : undefined,
    table_id:
      table && validId.test(table) && orderType !== "takeaway"
        ? table
        : undefined,
    date:
      date &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().startsWith(date)
        ? date
        : undefined,
  }
}
