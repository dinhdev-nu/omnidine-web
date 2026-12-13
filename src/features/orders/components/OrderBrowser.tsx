import { useMemo } from "react"
import { Link, Navigate, useSearchParams } from "react-router-dom"
import { Plus, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/Pagination"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import { posOrderPath, posPath, posOrdersPath } from "@/routes/paths"
import { useOrders } from "../hooks/useOrders"
import { isPendingPage, orderHistoryPath, parseFilters } from "../order-query"
import type { OrderFeed } from "../order.types"
import { OrderFilters, type TableOption } from "./OrderFilters"
import { OrderList } from "./OrderList"

interface Props {
  restaurantId: string
  slug: string
  pos?: { tables: TableOption[]; queue: OrderFeed; canCreate: boolean }
}

export function OrderBrowser({ restaurantId, slug, pos }: Props) {
  const mode = pos ? "pos" : "history"
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseFilters(params, mode), [params, mode])
  const page = query.page ?? 1
  const pendingOnly = !!pos && isPendingPage(query)
  const list = useOrders(
    pendingOnly ? undefined : restaurantId,
    slug,
    query,
    mode
  )
  const resource = pendingOnly ? pos.queue : list
  const { data, error, loading, retryIn } = resource
  const last = Math.max(1, data?.pagination.total_pages ?? 1)
  function pageLink(page: number) {
    if (!pos) return orderHistoryPath({ ...query, page })
    const next = new URLSearchParams(params)
    next.set("page", String(page))
    return posOrdersPath(slug, next)
  }
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    next.delete("page")
    if (key === "order_type" && value === "takeaway") next.delete("table_id")
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(pos ? next : orderHistoryPath(parseFilters(next, "history")))
  }
  if (data && page > last) return <Navigate to={pageLink(last)} replace />
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold sm:text-2xl">
          {pos ? "Đơn hàng" : "Lịch sử đơn hàng"}
        </h2>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={loading || !!retryIn}
            onClick={() => void resource.refresh()}
            aria-label="Làm mới đơn hàng"
          >
            <RefreshCw
              className={
                loading ? "animate-spin motion-reduce:animate-none" : ""
              }
            />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
          {pos?.canCreate && (
            <Button asChild>
              <Link to={posPath(slug)}>
                <Plus />
                Tạo đơn mới
              </Link>
            </Button>
          )}
        </div>
      </div>
      <OrderFilters
        query={query}
        tables={pos?.tables}
        disabled={!!retryIn}
        update={update}
        reset={() => setParams(pos ? {} : { view: "orders" })}
      />
      {(!data || error) && (
        <ResourceStateMessage label="đơn hàng" resource={resource} />
      )}
      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>{data.pagination.total} đơn hàng</p>
            <Pagination
              label="đơn hàng"
              page={page}
              last={last}
              disabled={!!retryIn}
              linkTo={pageLink}
            />
          </div>
          {data.data.length ? (
            <OrderList
              orders={data.data}
              linkTo={(id) =>
                pos
                  ? posOrderPath(slug, id, params)
                  : orderHistoryPath(query, id)
              }
            />
          ) : (
            <p
              role="status"
              className="rounded-lg border border-dashed p-8 text-center text-sm"
            >
              {pendingOnly
                ? "Không có đơn QR chờ xác nhận."
                : "Không tìm thấy đơn hàng."}
            </p>
          )}
        </>
      )}
    </>
  )
}
