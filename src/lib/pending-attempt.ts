const privatePrefix = "omnidine:attempt:v1:private:"

export function posAttemptKey(userId: string, restaurantId: string) {
  return privatePrefix + userId + ":pos:" + restaurantId
}

export function qrAttemptKey(code: string) {
  return "omnidine:attempt:v1:qr:" + code
}

export interface PendingAttempt<P> {
  requestId: string
  createdAt: number
  payload?: P
}

function metadata(raw: unknown) {
  if (
    !raw ||
    typeof raw !== "object" ||
    !("requestId" in raw) ||
    typeof raw.requestId !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      raw.requestId
    ) ||
    !("createdAt" in raw) ||
    typeof raw.createdAt !== "number" ||
    !Number.isSafeInteger(raw.createdAt) ||
    raw.createdAt <= 0
  )
    return null
  return { requestId: raw.requestId, createdAt: raw.createdAt }
}

export function readAttempt<P extends { request_id: string }>(
  key: string | null,
  validate: (value: unknown) => value is P
): PendingAttempt<P> | null {
  if (!key) return null
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null")
    const info = metadata(raw)
    if (!info || !raw || typeof raw !== "object") return null
    if (
      "payload" in raw &&
      validate(raw.payload) &&
      raw.payload.request_id === info.requestId
    )
      return { ...info, payload: raw.payload }
    return key.startsWith(privatePrefix) ? info : null
  } catch {
    return null
  }
}

// Persist before dispatch. Never replace an unresolved or unreadable submission.
export function startAttempt<P extends { request_id: string }>(
  key: string,
  payload: P
) {
  const attempt = {
    requestId: payload.request_id,
    createdAt: Date.now(),
    payload,
  }
  if (sessionStorage.getItem(key) !== null) throw new Error("Pending attempt")
  sessionStorage.setItem(key, JSON.stringify(attempt))
  return attempt
}

export function finishAttempt(key: string, requestId: string) {
  try {
    const info = metadata(JSON.parse(sessionStorage.getItem(key) ?? "null"))
    if (info?.requestId === requestId) sessionStorage.removeItem(key)
  } catch {
    // A later retry of a retained key is safe.
  }
}

// Keep only what the original user will need for a request_id lookup.
// Anonymous QR attempts are independent of account changes.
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
        const info = metadata(JSON.parse(sessionStorage.getItem(key) ?? "null"))
        if (info) sessionStorage.setItem(key, JSON.stringify(info))
        else sessionStorage.removeItem(key)
      } catch {
        sessionStorage.removeItem(key)
      }
    }
  } catch {
    // Blocked browser storage must never prevent logout.
  }
}
