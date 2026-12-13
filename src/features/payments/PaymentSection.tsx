import { useCallback, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ArrowLeft, Plus } from "lucide-react"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import { Button } from "@/components/ui/button"
import type { Order } from "@/features/orders/order.types"
import { useResource } from "@/hooks/useResource"
import { posOrderPath, posPaymentsPath, posPath } from "@/routes/paths"
import { CheckoutRecovery } from "./components/CheckoutRecovery"
import { CheckoutForm } from "./components/CheckoutForm"
import { OrderSummary } from "./components/OrderSummary"
import { PaymentHistory } from "./components/PaymentHistory"
import { Receipt } from "./components/Receipt"
import {
  useCheckout,
  type Checkout,
  type CheckoutProps,
} from "./hooks/useCheckout"
import { getPayment, matchesPaidOrder } from "./payment.api"

function focusWarning(node: HTMLParagraphElement | null) {
  node?.focus({ preventScroll: true })
  node?.scrollIntoView({ block: "start" })
}

function SavedReceipt({ order, warning }: { order: Order; warning: boolean }) {
  const { restaurant_id, payment_id } = order
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!payment_id) throw new Error("Thiếu giao dịch.")
      return getPayment(restaurant_id, payment_id, signal)
    },
    [restaurant_id, payment_id]
  )
  const resource = useResource(payment_id ? load : null, false, "session", {
    rateKey: "payment/" + restaurant_id + "/" + payment_id,
  })
  if (!payment_id)
    return (
      <p role="alert">
        Đơn đã thanh toán nhưng thiếu mã giao dịch. Hãy liên hệ quản lý.
      </p>
    )
  if (resource.data && !matchesPaidOrder(order, resource.data))
    return (
      <p role="alert">Biên nhận không khớp với đơn. Hãy liên hệ quản lý.</p>
    )
  return resource.data ? (
    <Receipt receipt={resource.data.receipt} focusOnMount={!warning} />
  ) : (
    <ResourceStateMessage resource={resource} label="biên nhận" />
  )
}

function CheckoutEditor({
  order,
  checkout,
  eligible,
}: {
  order: Order
  checkout: Checkout
  eligible: boolean
}) {
  const [version, setVersion] = useState(order.version)
  const { review, blocked, submitting, retryIn, submit, error } = checkout
  if (!eligible)
    return (
      <p role="status" className="rounded-lg border bg-card p-4 text-sm">
        {order.status === "cancelled"
          ? "Đơn đã hủy."
          : order.status !== "confirmed"
            ? "Đơn chưa thể thanh toán."
            : order.total_amount <= 0
              ? "Tổng tiền phải lớn hơn 0."
              : "Hãy phục vụ hoặc giao đủ món trước khi thu tiền."}
      </p>
    )
  if (version !== order.version || review)
    return (
      <div className="space-y-3 rounded-lg border bg-card p-4 text-sm">
        <p role="alert">
          {error?.message ??
            "Đơn đã thay đổi. Hãy kiểm tra lại món và tổng tiền trước khi thu."}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={blocked}
          onClick={() => {
            setVersion(order.version)
            checkout.acknowledge()
          }}
        >
          Đã kiểm tra đơn
        </Button>
      </div>
    )
  return (
    <div className="min-w-0 space-y-3">
      {error && (
        <p
          role="alert"
          ref={focusWarning}
          tabIndex={-1}
          className="scroll-mt-3 text-sm text-red-700 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {error.message}
        </p>
      )}
      <CheckoutForm
        total={order.total_amount}
        disabled={blocked}
        submitting={submitting}
        retryIn={retryIn}
        onSubmit={submit}
      />
    </div>
  )
}

function CheckoutView(props: CheckoutProps) {
  const { detail, slug, orderId } = props
  const [params] = useSearchParams()
  const checkout = useCheckout(props)
  const order = detail.data
  const fromHistory = params.get("from") === "history"
  const filters = new URLSearchParams(params)
  filters.delete("from")
  const back = fromHistory
    ? posPaymentsPath(slug) + (filters.size ? "?" + filters : "")
    : posOrderPath(slug, orderId, params)
  const paid = order?.payment_status === "paid"
  const receipt = order && checkout.result?.payment.receipt
  const pending = checkout.pending
  const warnPaid = checkout.review || !!pending?.review
  return (
    <section
      aria-label="Thanh toán đơn hàng"
      className="@container mx-auto max-w-5xl min-w-0 space-y-4 p-3 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="outline">
          <Link to={back}>
            <ArrowLeft />
            {fromHistory ? "Lịch sử thanh toán" : "Quay lại đơn hàng"}
          </Link>
        </Button>
        {(receipt || (paid && !pending)) && !fromHistory && (
          <Button asChild variant="outline">
            <Link to={posPath(slug)}>
              <Plus />
              Bán hàng
            </Link>
          </Button>
        )}
      </div>
      {(!order || detail.error) && !receipt && (
        <ResourceStateMessage resource={detail} label="đơn hàng" />
      )}
      {order && pending && <CheckoutRecovery checkout={checkout} />}
      {receipt && (
        <div className="mx-auto max-w-xl">
          <Receipt receipt={receipt} />
        </div>
      )}
      {paid && !receipt && (!pending || pending.review) && (
        <div className="mx-auto max-w-xl space-y-3">
          {warnPaid && (
            <p
              role="alert"
              tabIndex={-1}
              ref={focusWarning}
              className="scroll-mt-3 rounded-lg border border-primary bg-card p-3 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Đơn đã có giao dịch. Không thu thêm tiền.
            </p>
          )}
          <SavedReceipt order={order} warning={warnPaid} />
        </div>
      )}
      {order && !paid && !pending && !receipt && (
        <div className="grid items-start gap-4 @3xl:grid-cols-2">
          <OrderSummary order={order} />
          <CheckoutEditor
            order={order}
            eligible={detail.canCheckout}
            checkout={checkout}
          />
        </div>
      )}
    </section>
  )
}

type Props = Omit<CheckoutProps, "orderId"> & { orderId?: string }
export default function PaymentSection({ orderId, ...props }: Props) {
  return orderId ? (
    <CheckoutView orderId={orderId} {...props} />
  ) : (
    <PaymentHistory restaurantId={props.restaurantId} slug={props.slug} />
  )
}
