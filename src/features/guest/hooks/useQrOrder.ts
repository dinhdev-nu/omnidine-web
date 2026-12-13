import { explainOrderError } from "@/features/orders/order-errors"
import { isOrderInput } from "@/features/orders/order-input"
import { useCreateAttempt } from "@/hooks/useCreateAttempt"
import { qrAttemptKey } from "@/lib/pending-attempt"
import { createQrOrder } from "../guest.api"
import type { QRCreateInput, PublicOrderAcknowledgment } from "../guest.types"

type Draft = Pick<QRCreateInput, "items" | "notes">

export function useQrOrder(code: string) {
  const qrCode = code.toLowerCase()
  return useCreateAttempt<Draft, QRCreateInput, PublicOrderAcknowledgment>({
    scope: qrCode ? qrAttemptKey(qrCode) : null,
    build: (draft, request_id) => ({ ...draft, request_id, qr_code: qrCode }),
    validate: (input): input is QRCreateInput =>
      isOrderInput(input, ["qr_code"]) && input.qr_code === qrCode,
    send: createQrOrder,
    explain: explainOrderError,
  })
}
