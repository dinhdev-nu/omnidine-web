import { explainOrderError } from "@/features/orders/order-errors"
import { isOrderInput } from "@/features/orders/order-input"
import { useCreateAttempt } from "@/hooks/useCreateAttempt"
import { qrAttemptKey } from "@/lib/pending-attempt"
import { toAppError } from "@/services/core/error"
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
    async send(payload) {
      try {
        return await createQrOrder(payload)
      } catch (cause) {
        const error = toAppError(cause)
        // BE checks committed replays first, then reports a rotated QR as RESOURCE_001.
        if (
          error.status === 404 &&
          error.errorCode === "RESOURCE_001" &&
          !error.reason
        )
          throw { ...error, reason: "QR_INVALID" }
        throw cause
      }
    },
    explain: explainOrderError,
  })
}
