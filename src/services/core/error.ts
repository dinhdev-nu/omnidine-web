import axios from "axios"
import type { AppError } from "./types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function toAppError(
  error: unknown,
  fallbackMessage = "Đã xảy ra lỗi. Vui lòng thử lại."
): AppError {
  const request = axios.isAxiosError<unknown>(error) ? error : undefined
  const response = request?.response
  if (request && !response) {
    return {
      message: "Không thể kết nối máy chủ. Kiểm tra kết nối và thử lại.",
    }
  }

  const data = response ? response.data : error
  const body = isRecord(data) ? data : {}
  const { details, errorCode, message } = body
  const status = response?.status ?? body.status
  const reason = isRecord(details) ? details.reason : body.reason
  const correlationId =
    body.correlationId ?? response?.headers["x-correlation-id"]
  const retryAfter = Number(response?.headers["retry-after"] ?? body.retryAfter)
  return {
    status: typeof status === "number" ? status : undefined,
    errorCode: typeof errorCode === "string" ? errorCode : undefined,
    message: typeof message === "string" && message ? message : fallbackMessage,
    details,
    reason: typeof reason === "string" ? reason : undefined,
    retryAfter:
      Number.isFinite(retryAfter) && retryAfter >= 0 ? retryAfter : undefined,
    correlationId:
      typeof correlationId === "string" ? correlationId : undefined,
  }
}

// A missing or late response does not establish whether a write committed.
export function isOutcomeUnknown({ status }: AppError) {
  return !status || status === 408 || status >= 500
}
