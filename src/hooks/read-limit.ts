import { useSessionStore } from "@/stores/session-store"

type Listener = (seconds: number) => void

// Share only Retry-After, never responses, across filters and active views.
const deadlines = new Map<string, number>()
const listeners = new Map<Listener, string>()

export function getRetryIn(
  key: string | undefined,
  generation: number | null = useSessionStore.getState().sessionGeneration
) {
  if (!key) return 0
  const until = deadlines.get(generation + "/" + key) ?? 0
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
  if (until <= (deadlines.get(scope) ?? 0)) return
  for (const [id, value] of deadlines) if (value <= now) deadlines.delete(id)
  deadlines.set(scope, until)
  for (const [notify, id] of listeners)
    if (id === scope && notify !== source) notify(seconds)
}

export function watchReadLimit(
  key: string | undefined,
  generation: number | null,
  notify: Listener
) {
  if (key) listeners.set(notify, generation + "/" + key)
  return () => listeners.delete(notify)
}
