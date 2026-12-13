import { ArrowLeft } from "lucide-react"
import { Link, Navigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { OrderHistory } from "@/features/orders/OrderHistory"
import { PaymentHistory } from "@/features/payments/components/PaymentHistory"
import { SavedReceipt } from "@/features/payments/components/SavedReceipt"
import { ReportsSection } from "@/features/reports/ReportsSection"
import { parseObjectId } from "@/lib/query"

interface Props {
  view: "orders" | "payments" | "reports"
  restaurantId: string
  slug: string
}

export default function DashboardHistory({ view, restaurantId, slug }: Props) {
  const [params] = useSearchParams()
  if (view === "reports")
    return <ReportsSection restaurantId={restaurantId} slug={slug} />
  const fromOrder = view === "orders"
  if (params.has("paymentId")) {
    const paymentId = parseObjectId(params.get("paymentId"))
    const orderId = fromOrder ? parseObjectId(params.get("orderId")) : undefined
    const back = new URLSearchParams(params)
    back.delete("paymentId")
    if (!paymentId || (fromOrder && !orderId))
      return <Navigate to={"?" + back} replace />
    return (
      <div className="space-y-4">
        <Button asChild variant="outline">
          <Link to={"?" + back}>
            <ArrowLeft />
            {fromOrder ? "Quay lại đơn hàng" : "Lịch sử thanh toán"}
          </Link>
        </Button>
        <div className="mx-auto max-w-xl">
          <SavedReceipt
            restaurantId={restaurantId}
            paymentId={paymentId}
            orderId={orderId}
          />
        </div>
      </div>
    )
  }
  if (fromOrder)
    return (
      <OrderHistory
        restaurantId={restaurantId}
        slug={slug}
        receiptLink={(paymentId) => {
          const next = new URLSearchParams(params)
          next.set("paymentId", paymentId)
          return "?" + next
        }}
      />
    )
  return <PaymentHistory restaurantId={restaurantId} slug={slug} dashboard />
}
