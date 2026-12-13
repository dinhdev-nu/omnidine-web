import { useCallback, useEffect, useRef, useState } from "react"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { useCooldown } from "./useCooldown"

type Loader<T> = (signal: AbortSignal) => Promise<T>

interface ReadOptions<T> {
  reconcile?: (previous: T, incoming: T) => T
  pollIntervalMs?: number
  poll?: (current: T) => { rateKey: string; load: Loader<T> }
  rateKey?: string
}

// Keep a rate limit across filters and remounts, but never share private data.
const retryDeadlines = new Map<string, number>()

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
  { pollIntervalMs = 0, poll, rateKey, reconcile }: ReadOptions<T> = {}
) {
  const generation = useSessionStore((state) =>
    access === "public" ? null : state.sessionGeneration
  )
  const endpoint = rateKey && generation + "/" + rateKey
  const [result, setResult] = useState<Snapshot<T>>()
  const active = useRef<{
    load: Loader<T>
    pending: AbortController | null
    polling: boolean
    queued: boolean
    retryAt: number
  } | null>(null)
  const { seconds, start } = useCooldown()
  const current =
    result?.load === load && result.generation === generation ? result : null

  const publish = useCallback(
    (data: T) => {
      if (!load) return
      setResult((previous) => ({
        load,
        generation,
        data:
          reconcile &&
          previous?.load === load &&
          previous.generation === generation &&
          previous.data !== null
            ? reconcile(previous.data, data)
            : data,
        loading: false,
        error: null,
        failures: 0,
      }))
    },
    [load, generation, reconcile]
  )

  const read = useCallback(
    async (force: boolean, background?: Loader<T>, key = endpoint) => {
      const scope = active.current
      if (
        !load ||
        !scope ||
        scope.load !== load ||
        !inSession(generation) ||
        Date.now() < scope.retryAt
      )
        return null
      if (scope.pending && !force && !scope.polling) {
        // A focus or reconnect can arrive after the server took its snapshot.
        // Collapse these events into one trailing read, never a parallel one.
        if (!background) scope.queued = true
        return null
      }
      scope.pending?.abort()
      scope.polling = !!background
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
        const fetchData = background ?? load
        let data: T
        for (;;) {
          scope.queued = false
          try {
            data = await fetchData(request.signal)
            if (!valid()) return null
            if (!scope.queued || document.hidden || !navigator.onLine) break
          } catch (cause) {
            if (!valid()) return null
            if (!scope.queued || !isOutcomeUnknown(toAppError(cause)))
              throw cause
          }
        }
        publish(data)
        return data
      } catch (cause) {
        if (!valid()) return null
        const error = toAppError(cause)
        if (error.status === 429) {
          const delay = error.retryAfter ?? 60
          scope.retryAt = Date.now() + delay * 1000
          if (key) {
            for (const [id, until] of retryDeadlines)
              if (until <= Date.now()) retryDeadlines.delete(id)
            retryDeadlines.set(key, scope.retryAt)
          }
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
    [generation, load, retainOnError, start, endpoint, publish]
  )

  useEffect(() => {
    if (!load) return
    const scope: NonNullable<typeof active.current> = {
      load,
      pending: null,
      polling: false,
      queued: false,
      retryAt: (endpoint && retryDeadlines.get(endpoint)) || 0,
    }
    active.current = scope
    const reload = () => {
      if (active.current === scope && !document.hidden && navigator.onLine)
        void read(false)
    }
    // A StrictMode effect that has already been cleaned up must not dispatch.
    queueMicrotask(() => {
      if (active.current !== scope) return
      const remaining = Math.ceil((scope.retryAt - Date.now()) / 1000)
      if (remaining <= 0) return void read(false)
      start(remaining)
      setResult({
        load,
        generation,
        loading: false,
        failures: 1,
        data: null,
        error: {
          status: 429,
          retryAfter: remaining,
          message: "Vui lòng chờ trước khi thử lại.",
        },
      })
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
  }, [load, read, generation, endpoint, start])

  // Schedule from the last settled read so a slow response cannot overlap
  // the next poll. Returning to the tab or network triggers a fresh read.
  useEffect(() => {
    if (!pollIntervalMs || !current || current.loading) return
    if (current.error && !canRetry(current.error)) return
    const scope = active.current
    const partial =
      poll && current.data && !current.error ? poll(current.data) : null
    const key = partial ? generation + "/" + partial.rateKey : endpoint
    const deadline = key && retryDeadlines.get(key)
    const delay = Math.max(
      deadline ? deadline - Date.now() : 0,
      current.error?.status === 429
        ? (current.error.retryAfter ?? 60) * 1000
        : 0,
      Math.min(30_000, pollIntervalMs * 2 ** current.failures)
    )
    const timer = window.setTimeout(() => {
      if (document.hidden || !navigator.onLine || !load) return
      void read(false, partial?.load ?? load, key)
    }, delay)
    return () => {
      window.clearTimeout(timer)
      // Leaving a polling screen must not cancel a newer foreground refresh.
      if (scope?.polling) scope.pending?.abort()
    }
  }, [pollIntervalMs, current, read, load, poll, generation, endpoint])

  const revalidate = useCallback(() => read(false), [read])
  const refresh = useCallback(() => read(true), [read])
  const replace = useCallback(
    (data: T) => {
      const scope = active.current
      if (!load || !scope || scope.load !== load || !inSession(generation))
        return
      scope.pending?.abort()
      scope.pending = null
      publish(data)
    },
    [generation, load, publish]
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

export type ResourceState<T> = Pick<
  ReturnType<typeof useResource<T>>,
  "data" | "loading" | "error" | "retryable" | "retryIn" | "refresh"
>
