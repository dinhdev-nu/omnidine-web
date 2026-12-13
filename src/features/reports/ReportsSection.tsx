import { useCallback } from "react"
import { Link, Navigate, useSearchParams } from "react-router-dom"
import { ArrowRight, RefreshCw } from "lucide-react"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import { Button } from "@/components/ui/button"
import { TextField } from "@/components/ui/form-field"
import { waitForRestaurantChanges } from "@/features/restaurants/restaurant.api"
import { sessionRateKey } from "@/hooks/read-limit"
import { useResource } from "@/hooks/useResource"
import { formatMoney } from "@/lib/format"
import { parseDate } from "@/lib/query"
import { useSessionStore } from "@/stores/session-store"
import {
  businessTimezone,
  getDailyReport,
  type DailyReport,
} from "./report.api"

const businessDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: businessTimezone,
})

function Summary({ report }: { report: DailyReport }) {
  const {
    total_collected: total,
    cash_collected: cash,
    bank_collected: bank,
  } = report
  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <div className="grid min-w-0 grid-cols-1 gap-4 text-sm tabular-nums sm:grid-cols-3">
        <div className="sm:col-span-3">
          <dl>
            <dt className="font-medium">Thực thu</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">
              {formatMoney(total)}
            </dd>
          </dl>
          {total > 0 && (
            <div
              className="mt-4 h-2 overflow-hidden rounded-full bg-primary"
              aria-hidden="true"
            >
              <div
                className="h-full bg-accent"
                style={{ width: (cash / total) * 100 + "%" }}
              />
            </div>
          )}
        </div>
        {[
          ["Tiền mặt", formatMoney(cash), "bg-accent"],
          ["Chuyển khoản", formatMoney(bank), "bg-primary"],
        ].map(([label, value, color]) => (
          <dl key={label}>
            <dt className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={"size-2.5 rounded-full " + color}
              />
              {label}
            </dt>
            <dd className="mt-1 text-lg font-semibold wrap-anywhere">
              {value}
            </dd>
          </dl>
        ))}
        <div className="flex items-center sm:justify-end">
          <Button asChild variant="outline">
            <Link to={"?view=payments&date=" + report.date}>
              Xem giao dịch <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
      <dl className="grid gap-3 border-t pt-4 text-sm tabular-nums sm:grid-cols-3">
        {[
          ["Đơn đã thu", report.paid_order_count],
          ["Giảm giá", formatMoney(report.discount_total)],
          ["Đơn đã hủy", report.cancelled_order_count],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex min-w-0 flex-wrap justify-between gap-1 sm:block"
          >
            <dt>{label}</dt>
            <dd className="font-semibold wrap-anywhere sm:mt-1 sm:text-lg">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function ReportsSection({
  restaurantId,
  slug,
}: {
  restaurantId: string
  slug: string
}) {
  const userId = useSessionStore((s) => s.user?.id)
  const [params, setParams] = useSearchParams()
  const selected = parseDate(params.get("date"))
  const date = selected ?? businessDate.format(new Date())
  const load = useCallback(
    async (signal: AbortSignal) => {
      await waitForRestaurantChanges(signal, slug)
      return getDailyReport(restaurantId, date, signal)
    },
    [restaurantId, slug, date]
  )
  const resource = useResource(load, false, "session", {
    rateKey: sessionRateKey(userId, "reports/" + restaurantId),
  })
  const { data, error, loading, retryIn } = resource
  if (!selected) return <Navigate to={"?view=reports&date=" + date} replace />
  return (
    <section className="space-y-4" aria-labelledby="report-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="report-title" className="text-xl font-semibold sm:text-2xl">
            Báo cáo ngày
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Theo giờ Việt Nam (UTC+7)
          </p>
        </div>
        <div className="flex min-w-0 items-end gap-2">
          <TextField
            className="[--border:var(--muted-foreground)]"
            name="date"
            label="Ngày báo cáo"
            type="date"
            required
            value={date}
            disabled={!!retryIn}
            onChange={(e) => {
              const next = parseDate(e.target.value)
              if (next) setParams({ view: "reports", date: next })
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={loading || !!retryIn}
            onClick={() => void resource.refresh()}
            aria-label="Làm mới báo cáo"
          >
            <RefreshCw
              className={
                loading ? "animate-spin motion-reduce:animate-none" : ""
              }
            />
          </Button>
        </div>
      </div>
      {(!data || error) && (
        <ResourceStateMessage resource={resource} label="báo cáo ngày" />
      )}
      {data && <Summary report={data} />}
      <p className="text-sm text-muted-foreground">
        Thực thu và giảm giá tính theo thời điểm thanh toán. Đơn hủy tính theo
        thời điểm hủy.
      </p>
    </section>
  )
}
