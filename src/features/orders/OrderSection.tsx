import { useRef } from "react"
import { Link, Navigate, useSearchParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import type { MenuCatalogData } from "@/features/menu/menu.types"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { parseObjectId } from "@/lib/query"
import { posPaymentPath, posOrdersPath } from "@/routes/paths"
import { OrderBrowser } from "./components/OrderBrowser"
import { OrderDetail } from "./components/OrderDetail"
import type { TableOption } from "./components/OrderFilters"
import { OrderHeading } from "./components/OrderList"
import { useOrderActions } from "./hooks/useOrderActions"
import { hasReceipt } from "./order-policy"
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
  params,
  restaurant,
  role,
  items,
  categories,
  refreshing,
  refreshPos,
  queue,
  canCheckout,
}: Props & { orderId: string; params: URLSearchParams }) {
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
        <Link ref={backLink} to={posOrdersPath(restaurant.slug, params)}>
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
              canCheckout && (detail.canCheckout || hasReceipt(order))
                ? posPaymentPath(restaurant.slug, orderId, params)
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

export default function OrderSection(props: Props) {
  const [params] = useSearchParams()
  const id = parseObjectId(params.get("orderId"))
  if (params.has("orderId") && !id)
    return (
      <Navigate to={posOrdersPath(props.restaurant.slug, params)} replace />
    )
  return (
    <section
      className="mx-auto max-w-7xl min-w-0 space-y-4 p-3 sm:p-5"
      aria-label="Quản lý đơn hàng"
    >
      {id ? (
        <SelectedOrder key={id} orderId={id} params={params} {...props} />
      ) : (
        <OrderBrowser
          restaurantId={props.restaurant.id}
          slug={props.restaurant.slug}
          pos={props}
        />
      )}
    </section>
  )
}
