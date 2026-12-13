import { useSessionStore } from "@/stores/session-store"

type Listener = (seconds: number) => void

// Share only Retry-After, never responses, across filters and active views.
const deadlines = new Map<string, number>()
const listeners = new Map<Listener, string>()

// Opt in only for operations whose quota must survive a reload in this tab.
const sessionPrefix = "omnidine:retry:v1:"
export function sessionRateKey(userId: string | undefined, resource: string) {
  return userId ? sessionPrefix + userId + "/" + resource : resource
}

function deadline(scope: string, key: string) {
  const memory = deadlines.get(scope) ?? 0
  if (!key.startsWith(sessionPrefix)) return memory
  try {
    const saved = Number(sessionStorage.getItem(key))
    return Number.isSafeInteger(saved) ? Math.max(memory, saved) : memory
  } catch {
    return memory
  }
}

export function getRetryIn(
  key: string | undefined,
  generation: number | null = useSessionStore.getState().sessionGeneration
) {
  if (!key) return 0
  const until = deadline(generation + "/" + key, key)
  return Math.max(0, Math.ceil((until - Date.now()) / 1000))
}

export function recordRateLimit(
  key: string,
  seconds: number,
  generation: number | null = useSessionStore.getState().sessionGeneration,
  source?: Listener
) {
  const scope = generation + "/" + key
  const now = Date.now()
  const until = now + seconds * 1000
  if (until <= deadline(scope, key)) return
  for (const [id, value] of deadlines) if (value <= now) deadlines.delete(id)
  deadlines.set(scope, until)
  if (key.startsWith(sessionPrefix)) {
    try {
      sessionStorage.setItem(key, String(until))
    } catch {
      // Keep the in-memory deadline even if storage is unavailable.
    }
  }
  for (const [notify, id] of listeners)
    if (id === scope && notify !== source) notify(seconds)
}

export function watchReadLimit(
  key: string | undefined,
  generation: number | null,
  notify: Listener
) {
  if (key) listeners.set(notify, generation + "/" + key)
  return () => {
    listeners.delete(notify)
  }
}
