const privatePrefix = "omnidine:attempt:v1:private:"

export function posAttemptKey(userId: string, restaurantId: string) {
  return privatePrefix + userId + ":pos:" + restaurantId
}

export function checkoutAttemptKey(
  userId: string,
  restaurantId: string,
  orderId: string
) {
  return privatePrefix + userId + ":checkout:" + restaurantId + ":" + orderId
}

export function qrAttemptKey(code: string) {
  return "omnidine:attempt:v1:qr:" + code
}

export type ReviewReason = "damaged" | "conflict" | "unavailable" | "invalidQr"

export type AttemptPayload =
  | { request_id: string }
  | { idempotency_key: string }

function attemptId(payload: AttemptPayload) {
  return "request_id" in payload ? payload.request_id : payload.idempotency_key
}

interface Metadata {
  requestId: string
  createdAt: number
  review?: ReviewReason
}

export type PendingAttempt<P> =
  | (Metadata & { payload?: P })
  | { requestId: null; payload?: never; review: "damaged" }

const damaged = { requestId: null, review: "damaged" } as const

function parse(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw)
    if (value && typeof value === "object" && !Array.isArray(value))
      return value
  } catch {
    // Keep the lock until the user has reconciled the unreadable attempt.
  }
  return {}
}

function metadata(raw: Record<string, unknown>): Metadata | null {
  const { requestId, createdAt, review } = raw
  if (
    typeof requestId !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      requestId
    ) ||
    typeof createdAt !== "number" ||
    !Number.isSafeInteger(createdAt) ||
    createdAt <= 0
  )
    return null
  if (
    review === "conflict" ||
    review === "damaged" ||
    review === "unavailable" ||
    review === "invalidQr"
  )
    return { requestId, createdAt, review }
  return { requestId, createdAt }
}

export function readAttempt<P extends AttemptPayload>(
  key: string | null,
  validate: (value: unknown) => value is P
): PendingAttempt<P> | null {
  if (!key) return null
  let stored
  try {
    stored = sessionStorage.getItem(key)
  } catch {
    // startAttempt also requires storage before sending.
    return null
  }
  if (stored === null) return null
  const raw = parse(stored)
  const info = metadata(raw)
  if (!info) return damaged
  if (!("payload" in raw) && key.startsWith(privatePrefix)) return info
  if (validate(raw.payload) && attemptId(raw.payload) === info.requestId)
    return { ...info, payload: raw.payload }
  return { ...info, review: info.review ?? "damaged" }
}

// Storage must succeed before dispatch. Never overwrite an earlier submission.
export function startAttempt<P extends AttemptPayload>(
  key: string,
  payload: P
) {
  const attempt = {
    requestId: attemptId(payload),
    createdAt: Date.now(),
    payload,
  }
  if (sessionStorage.getItem(key) !== null) throw new Error("Pending attempt")
  sessionStorage.setItem(key, JSON.stringify(attempt))
  return attempt
}

// An old response may arrive after logout. Never restore the old private payload.
export function markForReview(
  key: string,
  requestId: string,
  review: ReviewReason
) {
  try {
    const current = parse(sessionStorage.getItem(key) ?? "")
    if (metadata(current)?.requestId === requestId)
      sessionStorage.setItem(key, JSON.stringify({ ...current, review }))
  } catch {
    // Keep the in-memory warning and the original lock.
  }
}

export function finishAttempt(key: string, requestId: string | null) {
  try {
    const stored = sessionStorage.getItem(key)
    if (stored === null) return true
    if ((metadata(parse(stored))?.requestId ?? null) !== requestId) return false
    sessionStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

// Logout removes private drafts, keeping only the key and recovery state.
export function redactOtherAttempts(currentUserId?: string) {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i)
      if (
        !key?.startsWith(privatePrefix) ||
        (currentUserId && key.startsWith(privatePrefix + currentUserId + ":"))
      )
        continue
      try {
        const info = metadata(parse(sessionStorage.getItem(key) ?? ""))
        sessionStorage.setItem(key, JSON.stringify(info ?? damaged))
      } catch {
        sessionStorage.removeItem(key)
      }
    }
  } catch {
    // Blocked browser storage must never prevent logout.
  }
}
