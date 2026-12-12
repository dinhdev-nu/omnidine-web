import { useCallback, useEffect, useRef, useState } from "react"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { useCooldown } from "./useCooldown"

type Loader<T> = (signal: AbortSignal) => Promise<T>

function inSession(generation: number | null) {
  return generation === null || isCurrentSession(generation)
}

function canRetry(error: AppError) {
  return isOutcomeUnknown(error) || error.status === 429
}

interface Snapshot<T> {
  load: Loader<T>
  generation: number | null
  loading: boolean
  data: T | null
  error: AppError | null
  failures: number
}

// A memoized loader identifies the current restaurant or list query.
// Explicit refreshes after a write supersede any older read in this scope.
export function useResource<T>(
  load: Loader<T> | null,
  retainOnError = false,
  access: "session" | "public" = "session",
  pollIntervalMs = 0
) {
  const generation = useSessionStore((state) =>
    access === "public" ? null : state.sessionGeneration
  )
  const [result, setResult] = useState<Snapshot<T>>()
  const active = useRef<{
    load: Loader<T>
    pending: AbortController | null
    retryAt: number
  } | null>(null)
  const { seconds, start } = useCooldown()
  const current =
    result?.load === load && result.generation === generation ? result : null

  const read = useCallback(
    async (force: boolean, background = false) => {
      const scope = active.current
      if (
        !load ||
        !scope ||
        scope.load !== load ||
        !inSession(generation) ||
        (scope.pending && !force) ||
        Date.now() < scope.retryAt
      )
        return null
      scope.pending?.abort()
      const request = new AbortController()
      scope.pending = request
      const valid = () => !request.signal.aborted && inSession(generation)
      if (!background)
        setResult((prev) =>
          prev?.load === load && prev.generation === generation
            ? { ...prev, loading: true }
            : prev
        )
      try {
        const data = await load(request.signal)
        if (!valid()) return null
        setResult({
          load,
          generation,
          data,
          loading: false,
          error: null,
          failures: 0,
        })
        return data
      } catch (cause) {
        if (!valid()) return null
        const error = toAppError(cause)
        if (error.status === 429) {
          const delay = error.retryAfter ?? 60
          scope.retryAt = Date.now() + delay * 1000
          start(delay)
        }
        setResult((prev) => ({
          load,
          generation,
          loading: false,
          error,
          failures:
            prev?.load === load && prev.generation === generation
              ? prev.failures + 1
              : 1,
          data:
            retainOnError &&
            canRetry(error) &&
            prev?.load === load &&
            prev.generation === generation
              ? prev.data
              : null,
        }))
        return null
      } finally {
        if (scope.pending === request) scope.pending = null
      }
    },
    [generation, load, retainOnError, start]
  )

  useEffect(() => {
    if (!load) return
    const scope: NonNullable<typeof active.current> = {
      load,
      pending: null,
      retryAt: 0,
    }
    active.current = scope
    const reload = () => {
      if (active.current === scope && !document.hidden && navigator.onLine)
        void read(false)
    }
    // A StrictMode effect that has already been cleaned up must not dispatch.
    queueMicrotask(() => {
      if (active.current === scope) void read(false)
    })
    document.addEventListener("visibilitychange", reload)
    window.addEventListener("focus", reload)
    window.addEventListener("online", reload)
    return () => {
      scope.pending?.abort()
      document.removeEventListener("visibilitychange", reload)
      active.current = null
      window.removeEventListener("focus", reload)
      window.removeEventListener("online", reload)
    }
  }, [load, read])

  // Schedule from the last settled read so a slow response cannot overlap
  // the next poll. Returning to the tab or network triggers a fresh read.
  useEffect(() => {
    if (!pollIntervalMs || !current || current.loading) return
    if (current.error && !canRetry(current.error)) return
    const delay = Math.max(
      current.error?.status === 429
        ? (current.error.retryAfter ?? 60) * 1000
        : 0,
      Math.min(30_000, pollIntervalMs * 2 ** current.failures)
    )
    const timer = window.setTimeout(() => {
      if (!document.hidden && navigator.onLine) void read(false, true)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [pollIntervalMs, current, read])

  const revalidate = useCallback(() => read(false), [read])
  const refresh = useCallback(() => read(true), [read])
  const replace = useCallback(
    (data: T) => {
      const scope = active.current
      if (!load || !scope || scope.load !== load || !inSession(generation))
        return
      scope.pending?.abort()
      scope.pending = null
      scope.retryAt = 0
      setResult({
        load,
        generation,
        data,
        loading: false,
        error: null,
        failures: 0,
      })
    },
    [generation, load]
  )

  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: current?.loading ?? !!load,
    retryable: !!current?.error && canRetry(current.error),
    retryIn: current?.error?.status === 429 ? seconds : 0,
    refresh,
    revalidate,
    replace,
    isCurrent: () => active.current?.load === load && inSession(generation),
  }
}
