import { useLayoutEffect, useRef, useState } from "react"
import {
  finishAttempt,
  markForReview,
  readAttempt,
  startAttempt,
  type AttemptPayload,
  type ReviewReason,
} from "@/lib/pending-attempt"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"
import { isCurrentSession } from "@/stores/session-store"
import { getRetryIn, recordRateLimit, watchReadLimit } from "./read-limit"
import { useCooldown } from "./useCooldown"

interface Options<Draft, Payload, Result> {
  scope: string | null
  generation?: number
  subject?: string
  rateKeys?: { write: string; check: string }
  build: (draft: Draft, requestId: string) => Payload
  validate: (value: unknown) => value is Payload
  send: (payload: Payload) => Promise<Result>
  find?: (
    requestId: string,
    signal: AbortSignal,
    payload?: Payload
  ) => Promise<Result | null>
  explain: (error: AppError) => string
  onConflict?: () => void
}

// A failed refresh or permission check can reject a replay before the
// original key is inspected. Only a definite business rejection settles it.
function rejected(error: AppError, retrying: boolean) {
  if (
    isOutcomeUnknown(error) ||
    error.reason === "PAYMENT_ORDER_MISMATCH" ||
    error.reason === "RESULT_UNKNOWN" ||
    error.reason === "REFRESH_CONFLICT"
  )
    return false
  return (
    !retrying ||
    error.reason === "OWNER_CLOSED" ||
    error.reason === "RESTAURANT_SUSPENDED" ||
    (error.status === 409 && !!error.reason)
  )
}

function reviewReason(
  error: AppError,
  retrying: boolean
): ReviewReason | undefined {
  if (error.reason === "IDEMPOTENCY_KEY_REUSED") return "conflict"
  if (error.reason === "QR_INVALID") return "invalidQr"
  if (retrying && error.status === 404) return "unavailable"
}

// With separate server quotas, a blocked write must not prevent reconciliation.
function useAttemptLimit(key: string | undefined, generation: number | null) {
  const [initial] = useState(() => getRetryIn(key, generation))
  const { seconds, start } = useCooldown(initial)
  useLayoutEffect(
    () => watchReadLimit(key, generation, start),
    [key, generation, start]
  )
  return {
    seconds,
    limit(error: AppError) {
      if (error.status !== 429) return
      const duration = error.retryAfter ?? 60
      if (key) recordRateLimit(key, duration, generation)
      else start(duration)
    },
  }
}

// The screen is keyed by restaurant and session, or by the scanned QR code.
export function useCreateAttempt<
  Draft,
  Payload extends AttemptPayload,
  Result,
>({
  scope,
  generation,
  subject = "đơn",
  rateKeys,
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
  // undefined = no lookup yet, null = no match yet.
  const [lookup, setLookup] = useState<Result | null>()
  const [submitting, setSubmitting] = useState(false)
  const write = useAttemptLimit(rateKeys?.write, generation ?? null)
  const lookupLimit = useAttemptLimit(rateKeys?.check, generation ?? null)
  const read = rateKeys ? lookupLimit : write
  const active = useRef<AbortController | null>(null)
  const mounted = useRef<string | null>(null)
  useLayoutEffect(() => {
    mounted.current = scope
    return () => {
      mounted.current = null
      active.current?.abort()
    }
  }, [scope])

  function current() {
    return (
      mounted.current === scope &&
      (generation === undefined || isCurrentSession(generation))
    )
  }

  const canEndReview =
    !!pending && (!!pending.review || (!pending.payload && lookup === null))

  function endReview() {
    if (!scope || !pending || !canEndReview || !current() || active.current)
      return false
    if (!finishAttempt(scope, pending.requestId)) {
      setError({ message: "Chưa thể xóa bản lưu. Hãy tải lại để kiểm tra." })
      return false
    }
    setPending(null)
    setError(null)
    setLookup(undefined)
    return true
  }

  async function run(
    action: { draft: Draft } | "retry" | "check"
  ): Promise<Result | null> {
    const check = action === "check"
    const quota = check ? read : write
    if (!scope || !current() || active.current || quota.seconds || result)
      return null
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
            message: "Vui lòng kiểm tra lại thông tin trước khi gửi.",
          })
          return null
        }
        // Persist before dispatch. Keep the draft mounted until recovery is needed.
        attempt = startAttempt(scope, payload)
      } catch {
        setPending(readAttempt(scope, validate))
        setError({
          message:
            "Chưa thể lưu lần gửi an toàn. Hãy kiểm tra bộ nhớ trình duyệt trước khi gửi.",
        })
        return null
      }
    }
    if (!attempt?.requestId) return null
    const { requestId, payload, review } = attempt
    const controller = new AbortController()
    active.current = controller
    setSubmitting(true)
    setError(null)
    setLookup(undefined)
    try {
      let response: Result | null
      if (check && find)
        response = await find(requestId, controller.signal, payload)
      else if (!check && payload && !review) response = await send(payload)
      else return null
      if (!current()) return null
      if (!response) {
        // An empty read can race an earlier write, even after an HTTP timeout.
        setLookup(null)
        setError({
          message:
            "Chưa tìm thấy " +
            subject +
            ". Yêu cầu cũ có thể vẫn đang được xử lý. Hãy kiểm tra lại.",
        })
        return null
      }
      // A lookup identifies an existing record, not the conflicting intent.
      // A write started on another screen may have settled during the lookup.
      const stored = check ? readAttempt(scope, validate) : null
      if (review || (stored?.requestId === requestId && stored.review)) {
        if (stored?.requestId === requestId && stored.review) setPending(stored)
        setLookup(response)
        return null
      }
      finishAttempt(scope, requestId)
      setPending(null)
      setResult(response)
      return response
    } catch (cause) {
      const failure = toAppError(cause)
      const reason = reviewReason(failure, action === "retry")
      if (reason) markForReview(scope, requestId, reason)
      if (rateKeys || current()) quota.limit(failure)
      if (!current()) return null
      if (reason) {
        setPending({ ...attempt, review: reason })
      } else if (!check && rejected(failure, action === "retry")) {
        finishAttempt(scope, requestId)
        setPending(null)
      } else if (!check) {
        setPending(attempt)
      }
      if (!reason) setError({ ...failure, message: explain(failure) })
      if (
        [403, 404, 409].includes(failure.status ?? 0) &&
        (!reason || reason === "conflict") &&
        failure.reason !== "REFRESH_CONFLICT"
      )
        onConflict?.()
      return null
    } finally {
      active.current = null
      if (current()) setSubmitting(false)
    }
  }

  return {
    pending,
    submitting,
    error,
    result,
    related: lookup,
    canEndReview,
    endReview,
    retryIn: write.seconds,
    checkIn: read.seconds,
    submit: (draft: Draft) => run({ draft }),
    retry: () => run("retry"),
    check: () => run("check"),
    reset() {
      setError(null)
      setResult(null)
    },
  }
}
