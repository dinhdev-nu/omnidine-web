import { useEffect, useRef } from "react"
import { CircleCheck, RotateCw } from "lucide-react"
import Button from "@/components/ui/ordering-button"
import { Spinner } from "@/components/ui/spinner"
import { formatMoney } from "@/lib/format"
import type { GuestOrderingController } from "../hooks/useGuestOrderingController"

export function QrOrderStatus({
  order: { result, submitting, retryIn, error },
  retry,
}: Pick<GuestOrderingController, "order" | "retry">) {
  const heading = useRef<HTMLHeadingElement>(null)
  const title = result
    ? "Đã gửi đơn"
    : submitting
      ? "Đang gửi đơn…"
      : "Chưa xác nhận được đơn"

  useEffect(() => {
    heading.current?.focus()
  }, [title])

  return (
    <main className="pos grid min-h-dvh place-items-center p-4">
      <section className="w-full max-w-md min-w-0 space-y-4 rounded-lg border bg-card p-5 text-sm sm:p-6">
        <div className="flex items-center gap-3">
          {result ? (
            <CircleCheck
              aria-hidden="true"
              className="size-6 shrink-0 text-primary"
            />
          ) : submitting ? (
            <Spinner className="size-5 shrink-0" />
          ) : (
            <RotateCw
              aria-hidden="true"
              className="size-5 shrink-0 text-foreground"
            />
          )}
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-xl font-semibold outline-none"
          >
            {title}
          </h1>
        </div>
        {result ? (
          <>
            <dl className="space-y-2 border-y py-4">
              <div className="flex flex-wrap justify-between gap-2">
                <dt>Mã đơn</dt>
                <dd className="font-semibold wrap-anywhere">
                  {result.order_number}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt>Vị trí</dt>
                <dd className="font-medium wrap-anywhere">
                  Bàn {result.table.table_number}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt>Tổng tiền lúc gửi</dt>
                <dd className="font-semibold text-primary tabular-nums">
                  {formatMoney(result.total_amount)}
                </dd>
              </div>
            </dl>
            <p>
              Nhân viên sẽ xác nhận yêu cầu của bạn. Nếu cần gọi thêm món, vui
              lòng liên hệ nhân viên.
            </p>
          </>
        ) : !submitting ? (
          <>
            <p>
              Nhà hàng có thể đã nhận đơn. Hãy thử lại với đúng yêu cầu trước đó
              để tránh đặt trùng.
            </p>
            {error && (
              <p role="alert" className="text-red-700">
                {error.message}
              </p>
            )}
            <Button fullWidth onClick={retry} disabled={!!retryIn}>
              {retryIn ? `Thử lại sau ${retryIn}s` : "Thử lại"}
            </Button>
          </>
        ) : null}
      </section>
    </main>
  )
}
