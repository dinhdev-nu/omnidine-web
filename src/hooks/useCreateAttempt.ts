import { useLayoutEffect, useRef, useState } from "react"
import { finishAttempt, readAttempt, startAttempt } from "@/lib/pending-attempt"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"
import { isCurrentSession } from "@/stores/session-store"
import { useCooldown } from "./useCooldown"

interface Options<Draft, Payload, Result> {
  scope: string | null
  generation?: number
  build: (draft: Draft, requestId: string) => Payload
  validate: (value: unknown) => value is Payload
  send: (payload: Payload) => Promise<Result>
  find?: (requestId: string) => Promise<Result | null>
  explain: (error: AppError) => string
  onConflict?: () => void
}

function unresolved(error: AppError, retrying: boolean) {
  if (
    isOutcomeUnknown(error) ||
    error.reason === "RESULT_UNKNOWN" ||
    error.reason === "REFRESH_CONFLICT" ||
    error.reason === "IDEMPOTENCY_KEY_REUSED"
  )
    return true
  // A gateway, failed refresh or permission check can reject a replay before
  // the server looks up the original key. Only business rejections settle it.
  if (!retrying) return false
  return !(
    error.reason === "QR_INVALID" ||
    error.reason === "OWNER_CLOSED" ||
    error.reason === "RESTAURANT_SUSPENDED" ||
    (error.status === 409 && error.reason)
  )
}

// Screens are keyed by session/restaurant or QR. Leaving the screen keeps the
// frozen attempt available for read-back or a deliberate retry, never auto-POST.
export function useCreateAttempt<
  Draft,
  Payload extends { request_id: string },
  Result,
>({
  scope,
  generation,
  build,
  validate,
  send,
  find,
  explain,
  onConflict,
}: Options<Draft, Payload, Result>) {
  const [pending, setPending] = useState(() => readAttempt(scope, validate))
  const [error, setError] = useState<AppError | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const { seconds, onRateLimit } = useCooldown()
  const busy = useRef(false)
  const mounted = useRef<string | null>(null)
  useLayoutEffect(() => {
    mounted.current = scope
    return () => {
      mounted.current = null
    }
  }, [scope])
  function current() {
    return (
      mounted.current === scope &&
      (generation === undefined || isCurrentSession(generation))
    )
  }

  async function run(
    action: { draft: Draft } | "retry" | "check"
  ): Promise<Result | null> {
    if (!scope || !current() || busy.current || seconds || result) return null
    let attempt = pending
    if (typeof action === "object") {
      if (pending) return null
      try {
        const payload = build(
          structuredClone(action.draft),
          crypto.randomUUID()
        )
        if (!validate(payload)) {
          setError({
            message: "Vui lòng kiểm tra lại thông tin đơn và số lượng món.",
          })
          return null
        }
        attempt = startAttempt(scope, payload)
        setPending(attempt)
      } catch {
        setError({
          message:
            "Chưa thể lưu lần gửi an toàn. Hãy kiểm tra bộ nhớ trình duyệt trước khi gửi đơn.",
        })
        return null
      }
    }
    if (!attempt) return null
    const { requestId, payload } = attempt
    const check = action === "check"
    busy.current = true
    setSubmitting(true)
    setError(null)
    function complete() {
      if (!scope) return
      finishAttempt(scope, requestId)
      setPending(null)
    }
    try {
      let response: Result | null
      if (check) {
        if (!find) return null
        response = await find(requestId)
      } else if (payload) response = await send(payload)
      else return null
      if (!current()) return null
      if (!response) {
        if (!payload) complete()
        setError({
          message: payload
            ? "Chưa tìm thấy đơn. Hãy kiểm tra lại hoặc thử gửi đúng yêu cầu trước."
            : "Không tìm thấy đơn theo mã yêu cầu cũ. Hãy xác minh trước khi nhập lại.",
        })
        return null
      }
      complete()
      setResult(response)
      return response
    } catch (cause) {
      if (!current()) return null
      const failure = toAppError(cause)
      onRateLimit(failure)
      if (!check && !unresolved(failure, action === "retry")) complete()
      setError({ ...failure, message: explain(failure) })
      if (
        [403, 404, 409].includes(failure.status ?? 0) &&
        failure.reason !== "IDEMPOTENCY_KEY_REUSED" &&
        failure.reason !== "REFRESH_CONFLICT"
      )
        onConflict?.()
      return null
    } finally {
      busy.current = false
      if (current()) setSubmitting(false)
    }
  }

  return {
    pending,
    submitting,
    error,
    result,
    retryIn: seconds,
    submit: (draft: Draft) => run({ draft }),
    retry: () => run("retry"),
    check: () => run("check"),
    reset() {
      setError(null)
      setResult(null)
    },
  }
}
