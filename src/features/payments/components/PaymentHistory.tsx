import { useCallback } from "react"
import { ChevronRight, RefreshCw } from "lucide-react"
import { Link, Navigate, useSearchParams } from "react-router-dom"

import { Pagination } from "@/components/Pagination"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import { Button } from "@/components/ui/button"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import { waitForRestaurantChanges } from "@/features/restaurants/restaurant.api"
import { sessionRateKey } from "@/hooks/read-limit"
import { useResource } from "@/hooks/useResource"
import { formatMoney } from "@/lib/format"
import { parseDate, parsePage } from "@/lib/query"
import { posPaymentPath } from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"

import { methods, methodLabel, paymentTime } from "../payment-format"
import type { Payment } from "../payment.types"
import { listPayments } from "../payment.api"

export function PaymentHistory({
  restaurantId,
  slug,
  dashboard = false,
}: {
  restaurantId: string
  slug: string
  dashboard?: boolean
}) {
  const userId = useSessionStore((s) => s.user?.id)
  const [params, setParams] = useSearchParams()
  const page = parsePage(params.get("page"))
  const date = parseDate(params.get("date"))
  const method = methods.find(
    ({ value }) => value === params.get("method")
  )?.value
  const load = useCallback(
    async (signal: AbortSignal) => {
      await waitForRestaurantChanges(signal, slug)
      return listPayments(
        restaurantId,
        { page, limit: 20, date, method },
        signal
      )
    },
    [restaurantId, slug, page, date, method]
  )
  const resource = useResource(load, false, "session", {
    rateKey: sessionRateKey(userId, "payments/" + restaurantId),
  })
  const { data, error, retryIn, loading } = resource
  const last = Math.max(1, data?.pagination.total_pages ?? 1)

  const base = dashboard ? { view: "payments" } : undefined
  const filters = new URLSearchParams(base)
  if (date) filters.set("date", date)
  if (method) filters.set("method", method)
  function update(key: string, value: string) {
    const next = new URLSearchParams(filters)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }
  function pageParams(value: number) {
    const next = new URLSearchParams(filters)
    if (value > 1) next.set("page", String(value))
    return next
  }
  const linkTo = (value: number) => "?" + pageParams(value)
  if (data && page > last) return <Navigate to={linkTo(last)} replace />
  const history = pageParams(page)
  if (!dashboard) history.set("from", "history")
  function receiptLink(id: string, orderId: string) {
    if (!dashboard) return posPaymentPath(slug, orderId) + "?" + history
    const query = new URLSearchParams(history)
    query.set("paymentId", id)
    return "?" + query
  }

  return (
    <section
      className={
        dashboard
          ? "min-w-0 space-y-4"
          : "mx-auto max-w-7xl min-w-0 space-y-4 p-3 sm:p-5"
      }
      aria-label="Giao dịch"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold sm:text-2xl">
          Lịch sử thanh toán
        </h2>
        <Button
          type="button"
          variant="outline"
          disabled={loading || !!retryIn}
          onClick={() => void resource.refresh()}
          aria-label="Làm mới giao dịch"
        >
          <RefreshCw
            className={loading ? "animate-spin motion-reduce:animate-none" : ""}
          />
          <span className="hidden sm:inline">Làm mới</span>
        </Button>
      </div>
      <fieldset
        disabled={!!retryIn}
        className="grid min-w-0 items-end gap-3 rounded-lg border bg-card p-3 sm:grid-cols-[1fr_1fr_auto] sm:p-4"
      >
        <legend className="sr-only">Bộ lọc giao dịch</legend>
        <NativeSelect
          className="[--border:var(--muted-foreground)]"
          label="Phương thức"
          name="method"
          value={method ?? ""}
          onChange={(e) => update("method", e.target.value)}
          options={[{ value: "", label: "Tất cả" }, ...methods]}
        />
        <TextField
          className="[--border:var(--muted-foreground)]"
          label="Ngày thu"
          name="date"
          type="date"
          value={date ?? ""}
          onChange={(e) => update("date", e.target.value)}
        />
        <Button
          type="button"
          variant="ghost"
          disabled={!date && !method}
          onClick={() => setParams(base ?? {})}
        >
          Xóa bộ lọc
        </Button>
      </fieldset>
      {(!data || error) && (
        <ResourceStateMessage resource={resource} label="giao dịch" />
      )}
      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>{data.pagination.total} giao dịch</p>
            <Pagination
              page={page}
              last={last}
              disabled={!!retryIn}
              linkTo={linkTo}
              label="giao dịch"
            />
          </div>
          {data.data.length ? (
            <PaymentList payments={data.data} receiptLink={receiptLink} />
          ) : (
            <p
              role="status"
              className="rounded-lg border border-dashed p-8 text-center text-sm"
            >
              Không tìm thấy giao dịch.
            </p>
          )}
        </>
      )}
    </section>
  )
}

function PaymentList({
  payments,
  receiptLink,
}: {
  payments: Payment[]
  receiptLink: (id: string, orderId: string) => string
}) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card text-sm">
      <table className="block w-full text-left wrap-anywhere lg:table">
        <caption className="sr-only">Danh sách giao dịch</caption>
        <thead className="hidden border-b bg-muted/50 lg:table-header-group">
          <tr>
            {[
              "Biên nhận",
              "Ngày thu",
              "Phương thức",
              "Người thu",
              "Số tiền",
            ].map((label) => (
              <th key={label} scope="col" className="p-3 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block divide-y lg:table-row-group">
          {payments.map(
            ({
              id,
              order_id,
              receipt,
              payment_number,
              method,
              processed_at,
              amount,
            }) => (
              <tr
                key={id}
                className="relative grid min-w-0 grid-cols-2 items-center gap-x-3 gap-y-2 p-3 focus-within:bg-muted/40 hover:bg-muted/40 lg:table-row lg:[&>td]:p-3"
              >
                <td>
                  <Link
                    to={receiptLink(id, order_id)}
                    aria-label={"Xem biên nhận " + payment_number}
                    className="font-medium text-primary after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {payment_number}
                  </Link>
                  <p className="text-xs">Đơn #{receipt.order_number}</p>
                </td>
                <td className="text-right text-xs tabular-nums lg:text-left lg:text-sm">
                  <time dateTime={processed_at}>
                    {paymentTime.format(new Date(processed_at))}
                  </time>
                </td>
                <td>{methodLabel(method)}</td>
                <td className="text-right lg:text-left">
                  <span className="sr-only">Người thu </span>
                  {receipt.processed_by.full_name}
                </td>
                <td className="col-span-2">
                  <div className="flex items-center justify-between gap-2 font-semibold tabular-nums">
                    {formatMoney(amount)}
                    <ChevronRight aria-hidden="true" size={16} />
                  </div>
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>
  )
}
