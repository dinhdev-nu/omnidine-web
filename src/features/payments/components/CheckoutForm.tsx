import { useId, useState, type FormEvent } from "react"

import { TextField } from "@/components/ui/form-field"
import OrderingButton from "@/components/ui/ordering-button"
import { Textarea } from "@/components/ui/textarea"
import { formatMoney } from "@/lib/format"

import { methods } from "../payment-format"
import { exceedsPaymentLimit } from "../payment-input"
import type { CheckoutDraft, PaymentMethod } from "../payment.types"

type CheckoutFormProps = {
  total: number
  disabled: boolean
  submitting: boolean
  retryIn: number
  onSubmit: (draft: CheckoutDraft) => Promise<void>
}

function cashOptions(total: number) {
  const rounded = [50000, 100000, 200000, 500000].map(
    (step) => Math.ceil(total / step) * step
  )
  return [...new Set([total, ...rounded])].filter(Number.isSafeInteger)
}

export function CheckoutForm({
  total,
  disabled,
  submitting,
  retryIn,
  onSubmit,
}: CheckoutFormProps) {
  const [method, setMethod] = useState<PaymentMethod>("cash")
  const [cash, setCash] = useState("")
  const [reference, setReference] = useState("")
  const [confirmed, setConfirmed] = useState(false)
  const [rawNotes, setRawNotes] = useState("")
  const notesId = useId()
  const notes = rawNotes.trim()
  const notesTooLong = exceedsPaymentLimit("notes", notes)
  const referenceNumber = reference.trim()
  const referenceError = !referenceNumber
    ? "Nhập mã giao dịch."
    : exceedsPaymentLimit("reference_number", referenceNumber)
      ? "Mã giao dịch tối đa 120 ký tự."
      : undefined
  const amount = /^\d+$/.test(cash) ? Number(cash) : NaN
  const cashError =
    !Number.isSafeInteger(amount) || amount <= 0
      ? "Nhập số tiền nguyên bằng đồng, chỉ gồm chữ số."
      : amount < total
        ? "Số tiền khách đưa chưa đủ."
        : undefined
  const valid = method === "cash" ? !cashError : !referenceError && confirmed
  const blocked =
    disabled || submitting || retryIn > 0 || !valid || notesTooLong

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked) return
    const draft: CheckoutDraft =
      method === "cash"
        ? { method, cash_tendered: amount }
        : {
            method,
            reference_number: referenceNumber,
            confirmed_received: true,
          }
    await onSubmit(notes ? { ...draft, notes } : draft)
    setConfirmed(false)
  }

  return (
    <form
      className="min-w-0 space-y-4 rounded-lg border bg-card p-4 text-sm"
      onSubmit={handleSubmit}
    >
      <fieldset disabled={disabled || submitting} className="min-w-0 space-y-4">
        <legend className="mb-2 font-semibold">Phương thức thanh toán</legend>
        <div className="grid grid-cols-2 gap-2">
          {methods.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-muted-foreground p-2 font-medium has-checked:border-primary has-checked:bg-primary/5 has-checked:text-primary has-disabled:cursor-not-allowed"
            >
              <input
                type="radio"
                className="size-4 shrink-0 accent-primary"
                name="method"
                value={value}
                checked={method === value}
                onChange={() => {
                  setMethod(value)
                  setConfirmed(false)
                }}
              />
              {label}
            </label>
          ))}
        </div>

        {method === "cash" ? (
          <>
            <TextField
              label="Số tiền khách đưa (₫)"
              name="cash_tendered"
              inputMode="numeric"
              autoComplete="off"
              required
              className="text-base tabular-nums [--border:var(--muted-foreground)]"
              value={cash}
              onChange={(event) => setCash(event.target.value)}
              error={cash && cashError}
              wrapperClassName="[&_[role=alert]]:text-red-700"
            />
            <div className="flex flex-wrap gap-2">
              {cashOptions(total).map((value) => (
                <OrderingButton
                  key={value}
                  variant="outline"
                  size="sm"
                  className="h-auto min-h-11 max-w-full flex-auto wrap-anywhere tabular-nums"
                  onClick={() => setCash(String(value))}
                >
                  {value === total ? "Đủ tiền" : formatMoney(value)}
                </OrderingButton>
              ))}
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              Tiền thừa dự kiến
              <output className="font-semibold wrap-anywhere tabular-nums">
                {cashError ? "—" : formatMoney(amount - total)}
              </output>
            </div>
          </>
        ) : (
          <>
            <TextField
              label="Mã giao dịch"
              name="reference_number"
              autoComplete="off"
              required
              className="[--border:var(--muted-foreground)]"
              value={reference}
              onChange={(event) => {
                setReference(event.target.value)
                setConfirmed(false)
              }}
              wrapperClassName="[&_[role=alert]]:text-red-700"
              error={reference && referenceError}
            />
            <label className="flex min-h-11 cursor-pointer items-start gap-2">
              <input
                className="mt-0.5 size-4 shrink-0 accent-primary"
                type="checkbox"
                name="confirmed_received"
                checked={confirmed}
                required
                disabled={!!referenceError}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span className="wrap-anywhere">
                Tôi đã kiểm tra tài khoản và xác nhận đã nhận đủ{" "}
                {formatMoney(total)}.
              </span>
            </label>
          </>
        )}
        <div className="grid gap-2">
          <label htmlFor={notesId} className="font-medium">
            Ghi chú thanh toán (tùy chọn)
          </label>
          <Textarea
            id={notesId}
            name="notes"
            value={rawNotes}
            onChange={(event) => setRawNotes(event.target.value)}
            aria-invalid={notesTooLong}
            aria-describedby={notesTooLong ? notesId + "-error" : undefined}
            rows={2}
            className="max-h-32 border-muted-foreground bg-background"
          />
          {notesTooLong && (
            <p id={notesId + "-error"} role="alert" className="text-red-700">
              Ghi chú tối đa 2.000 ký tự.
            </p>
          )}
        </div>
      </fieldset>
      <OrderingButton
        type="submit"
        disabled={blocked}
        aria-busy={submitting}
        className="h-auto min-h-11"
        iconName="Check"
        fullWidth
      >
        {submitting
          ? "Đang thu tiền…"
          : retryIn > 0
            ? `Thử lại sau ${retryIn} giây`
            : "Xác nhận thu tiền"}
      </OrderingButton>
    </form>
  )
}
