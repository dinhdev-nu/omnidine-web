import { useMemo, useRef } from "react"
import { Link, Navigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, Plus, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/Pagination"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import type { MenuCatalogData } from "@/features/menu/menu.types"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { parseObjectId } from "@/lib/query"
import { posPaymentPath, posPath, posOrdersPath } from "@/routes/paths"
import { OrderDetail } from "./components/OrderDetail"
import { OrderFilters, type TableOption } from "./components/OrderFilters"
import { OrderList, OrderHeading } from "./components/OrderList"
import { useOrderActions } from "./hooks/useOrderActions"
import { useOrders } from "./hooks/useOrders"
import { isPendingPage, parseFilters } from "./order-query"
import type { OrderFeed } from "./order.types"

interface Props extends MenuCatalogData {
  restaurant: Restaurant
  role: "owner" | "staff"
  tables: TableOption[]
  canCreate: boolean
  canCheckout: boolean
  queue: OrderFeed
  refreshPos: () => void
  refreshing: boolean
}

function SelectedOrder({
  orderId,
  back,
  restaurant,
  role,
  items,
  categories,
  refreshing,
  refreshPos,
  queue,
  canCheckout,
}: Props & { orderId: string; back: string }) {
  const { detail, saving, apply, blocked, review, message, acknowledge } =
    useOrderActions(restaurant.id, restaurant.slug, orderId, (reloadPos) => {
      void queue.refresh()
      if (reloadPos) refreshPos()
    })
  const backLink = useRef<HTMLAnchorElement>(null)
  const order = detail.data
  return (
    <>
      <Button asChild variant="outline">
        <Link ref={backLink} to={back}>
          <ArrowLeft />
          Danh sách đơn hàng
        </Link>
      </Button>
      {(!order || detail.error) && (
        <ResourceStateMessage label="đơn hàng" resource={detail} />
      )}
      {message && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm"
        >
          <p className="min-w-0 flex-1 basis-60">{message}</p>
          <Button
            type="button"
            variant="outline"
            disabled={
              saving || !!(review && (detail.loading || detail.error || !order))
            }
            onClick={acknowledge}
          >
            {review ? "Đã đối chiếu" : "Đóng"}
          </Button>
        </div>
      )}
      {order && (
        <>
          <OrderHeading order={order} />
          <OrderDetail
            order={order}
            role={role}
            items={items}
            categories={categories}
            suspended={restaurant.platform_status === "suspended"}
            saving={saving}
            blocked={blocked || refreshing}
            message={message}
            paymentPath={
              canCheckout &&
              (detail.canCheckout ||
                (order.status === "completed" &&
                  order.payment_status === "paid" &&
                  order.payment_id))
                ? posPaymentPath(restaurant.slug, orderId)
                : undefined
            }
            fallbackFocusRef={backLink}
            onChange={apply}
          />
        </>
      )}
    </>
  )
}

function Orders({ restaurant, tables, queue, canCreate }: Props) {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseFilters(params), [params])
  const page = query.page ?? 1
  const pendingOnly = isPendingPage(query)
  const list = useOrders(
    pendingOnly ? undefined : restaurant.id,
    restaurant.slug,
    query
  )
  const resource = pendingOnly ? queue : list
  const { data, error, loading, retryIn } = resource
  const last = Math.max(1, data?.pagination.total_pages ?? 1)
  const path = posOrdersPath(restaurant.slug)
  function linkTo(key: string, value: string) {
    const next = new URLSearchParams(params)
    next.set(key, value)
    return path + "?" + next
  }
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    next.delete("page")
    if (key === "order_type" && value === "takeaway") next.delete("table_id")
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }
  if (data && page > last)
    return <Navigate to={linkTo("page", String(last))} replace />
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold sm:text-2xl">Đơn hàng</h2>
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
          {canCreate && (
            <Button asChild>
              <Link to={posPath(restaurant.slug)}>
                <Plus />
                Tạo đơn mới
              </Link>
            </Button>
          )}
        </div>
      </div>
      <OrderFilters
        query={query}
        tables={tables}
        disabled={!!retryIn}
        update={update}
        reset={() => setParams({})}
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
              linkTo={(n) => linkTo("page", String(n))}
            />
          </div>
          {data.data.length ? (
            <OrderList
              orders={data.data}
              linkTo={(id) => linkTo("orderId", id)}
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

export default function OrderSection(props: Props) {
  const [params] = useSearchParams()
  const id = parseObjectId(params.get("orderId"))
  const listParams = new URLSearchParams(params)
  listParams.delete("orderId")
  const back =
    posOrdersPath(props.restaurant.slug) +
    (listParams.size ? "?" + listParams : "")
  if (params.has("orderId") && !id) return <Navigate to={back} replace />
  return (
    <section
      className="mx-auto max-w-7xl min-w-0 space-y-4 p-3 sm:p-5"
      aria-label="Quản lý đơn hàng"
    >
      {id ? (
        <SelectedOrder key={id} orderId={id} back={back} {...props} />
      ) : (
        <Orders {...props} />
      )}
    </section>
  )
}
