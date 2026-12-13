import { parseDate, parseObjectId, parsePage } from "@/lib/query"
import type { ListOrdersQuery, OrderStatus } from "./order.types"

export const statusLabels = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
} satisfies Record<OrderStatus, string>

export function isPendingPage(query: ListOrdersQuery) {
  return (
    query.status === "pending" &&
    (query.page ?? 1) === 1 &&
    !query.date &&
    !query.table_id &&
    !query.order_type
  )
}

export function parseFilters(params: URLSearchParams): ListOrdersQuery {
  const status = params.get("status")
  const orderType = params.get("order_type")
  return {
    page: parsePage(params.get("page")),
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
      orderType === "takeaway"
        ? undefined
        : parseObjectId(params.get("table_id")),
    date: parseDate(params.get("date")),
  }
}
