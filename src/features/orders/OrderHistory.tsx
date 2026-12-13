import { ArrowLeft } from "lucide-react"
import { Link, Navigate, useSearchParams } from "react-router-dom"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import { Button } from "@/components/ui/button"
import { parseObjectId } from "@/lib/query"
import { OrderBrowser } from "./components/OrderBrowser"
import { OrderHeading } from "./components/OrderList"
import { OrderSummary } from "./components/OrderSummary"
import { useOrderDetail } from "./hooks/useOrderDetail"
import { hasReceipt } from "./order-policy"
import { orderHistoryPath, parseFilters } from "./order-query"

interface Props {
  restaurantId: string
  slug: string
  receiptLink: (paymentId: string) => string
}

export function OrderHistory({ restaurantId, slug, receiptLink }: Props) {
  const [params] = useSearchParams()
  const orderId = parseObjectId(params.get("orderId"))
  const detail = useOrderDetail(restaurantId, slug, orderId, "history")
  const order = detail.data
  const back = orderHistoryPath(parseFilters(params, "history"))
  if (params.has("orderId") && !orderId) return <Navigate replace to={back} />
  return (
    <section className="min-w-0 space-y-4" aria-label="Lịch sử đơn hàng">
      {orderId ? (
        <>
          <Button asChild variant="outline">
            <Link to={back}>
              <ArrowLeft />
              Danh sách đơn hàng
            </Link>
          </Button>
          {(!order || detail.error) && (
            <ResourceStateMessage resource={detail} label="đơn hàng" />
          )}
          {order && (
            <>
              <OrderHeading order={order} />
              <OrderSummary
                order={order}
                paymentPath={
                  hasReceipt(order) ? receiptLink(order.payment_id) : undefined
                }
              />
            </>
          )}
        </>
      ) : (
        <OrderBrowser restaurantId={restaurantId} slug={slug} />
      )}
    </section>
  )
}
