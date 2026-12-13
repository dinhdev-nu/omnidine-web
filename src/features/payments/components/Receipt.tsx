import { formatMoney } from "@/lib/format"
import { methodLabel, paymentTime } from "../payment-format"
import type { ReceiptSnapshot } from "../payment.types"
import { BillDetails } from "./OrderSummary"

function focusReceipt(node: HTMLElement | null) {
  node?.focus()
}

export function Receipt({
  receipt,
  focusOnMount = true,
}: {
  receipt: ReceiptSnapshot
  focusOnMount?: boolean
}) {
  const { restaurant, processed_at, cash_tendered, reference_number } = receipt
  const cash = receipt.method === "cash"
  return (
    <article
      aria-label="Biên nhận thanh toán"
      tabIndex={-1}
      ref={focusOnMount ? focusReceipt : undefined}
      className="min-w-0 scroll-mt-24 rounded-lg border bg-card text-sm wrap-anywhere focus:outline-none"
    >
      <header className="space-y-1 border-b border-dashed p-3 text-center">
        <p className="text-base font-semibold">{restaurant.name}</p>
        <p>
          {restaurant.address}, {restaurant.city}
        </p>
        {restaurant.phone && <p>{restaurant.phone}</p>}
      </header>
      <div className="space-y-1 p-3">
        <h2 className="text-lg font-semibold">Biên nhận thanh toán</h2>
        <p>{receipt.payment_number}</p>
        <time dateTime={processed_at}>
          {paymentTime.format(new Date(processed_at))}
        </time>
        <p>Người thu · {receipt.processed_by.full_name}</p>
      </div>
      <BillDetails bill={receipt} />
      <dl className="space-y-2 border-t border-dashed p-3 tabular-nums">
        <div className="flex flex-wrap justify-between gap-x-3">
          <dt>Phương thức</dt>
          <dd>{methodLabel(receipt.method)}</dd>
        </div>
        {cash && cash_tendered !== null && (
          <>
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt>Tiền khách đưa</dt>
              <dd>{formatMoney(cash_tendered)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt>Tiền thừa</dt>
              <dd>{formatMoney(receipt.change_amount)}</dd>
            </div>
          </>
        )}
        {!cash && reference_number && (
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt>Mã tham chiếu</dt>
            <dd>{reference_number}</dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-x-3 font-semibold">
          <dt>Đã thu</dt>
          <dd>{formatMoney(receipt.amount)}</dd>
        </div>
      </dl>
    </article>
  )
}
