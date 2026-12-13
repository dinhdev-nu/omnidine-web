import type { PaymentMethod } from "./payment.types"

export const methods = [
  { value: "cash", label: "Tiền mặt" },
  { value: "banking_transfer", label: "Chuyển khoản" },
] as const

export function methodLabel(method: PaymentMethod) {
  return methods.find(({ value }) => value === method)?.label
}

export const paymentTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
})
