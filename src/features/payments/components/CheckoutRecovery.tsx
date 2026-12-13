import { useState } from "react"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format"
import type { Checkout } from "../hooks/useCheckout"
import { methodLabel } from "../payment-format"

export function CheckoutRecovery({ checkout }: { checkout: Checkout }) {
  const { pending, submitting, retryIn, checkIn, error, blocked } = checkout
  const [verified, setVerified] = useState(false)
  if (!pending) return null
  const { payload, review } = pending
  const disabled = submitting || blocked
  return (
    <section className="mx-auto max-w-xl space-y-3 rounded-lg border bg-card p-4 text-sm wrap-anywhere">
      <h2 className="text-lg font-semibold" role="status">
        {submitting ? "Đang xác minh giao dịch…" : "Đối soát thanh toán"}
      </h2>
      {payload && (
        <p>
          {methodLabel(payload.method)} · {formatMoney(payload.expected_total)}{" "}
          ·{" "}
          {payload.method === "cash"
            ? "Khách đưa " + formatMoney(payload.cash_tendered)
            : "Mã " + payload.reference_number}
        </p>
      )}
      {!submitting && (
        <p>
          {review === "conflict"
            ? "Yêu cầu đã lưu không khớp với giao dịch. Hãy đối chiếu trước khi tiếp tục."
            : review || !payload
              ? "Không thể gửi lại từ bản lưu này. Hãy kiểm tra giao dịch với người thu."
              : "Chưa rõ kết quả. Không thu thêm tiền. Kiểm tra giao dịch hoặc gửi lại đúng yêu cầu đã lưu."}
        </p>
      )}
      {error && error.status !== 429 && error.reason !== "RESULT_UNKNOWN" && (
        <p role="alert">{error.message}</p>
      )}
      {checkIn > 0 && <p>Kiểm tra lại sau {checkIn} giây.</p>}
      {retryIn > 0 && payload && !review && <p>Gửi lại sau {retryIn} giây.</p>}
      {pending.requestId && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={disabled || !!checkIn}
            onClick={() => void checkout.check()}
          >
            Kiểm tra giao dịch
          </Button>
          {payload && !review && (
            <Button
              type="button"
              variant="outline"
              disabled={disabled || !!retryIn}
              onClick={() => void checkout.retry()}
            >
              Gửi lại yêu cầu
            </Button>
          )}
        </div>
      )}
      {checkout.canEndReview && (
        <div className="space-y-2 border-t pt-3">
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="size-5 shrink-0 accent-primary"
            />
            Tôi đã đối chiếu đơn và tiền thực nhận với người thu.
          </label>
          <Button
            type="button"
            variant="outline"
            disabled={!verified || disabled}
            onClick={checkout.acknowledge}
          >
            Kết thúc đối soát
          </Button>
        </div>
      )}
    </section>
  )
}
