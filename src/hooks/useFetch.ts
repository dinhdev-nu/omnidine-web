import { useEffect, useMemo, useState } from "react"

interface UseFetchResult<TData> {
  data: TData | null
  isLoading: boolean
  error: unknown | null
}

export function useFetch<TArgs extends unknown[], TData>(
  fetcher: (...args: TArgs) => Promise<TData>,
  args: TArgs,
  { enabled = true }: { enabled?: boolean } = {}
): UseFetchResult<TData> {
  // Callers memoize args. An old result must disappear during render, before
  // the effect for the new restaurant, QR code or filter starts.
  const request = useMemo(
    () => (enabled ? { fetcher, args } : null),
    [enabled, fetcher, args]
  )
  const [result, setResult] = useState<{
    request: NonNullable<typeof request>
    data: TData | null
    error: unknown
  }>()

  useEffect(() => {
    if (!request) return
    let active = true
    async function load(current: NonNullable<typeof request>) {
      try {
        const data = await current.fetcher(...current.args)
        if (active) setResult({ request: current, data, error: null })
      } catch (error) {
        if (active) setResult({ request: current, data: null, error })
      }
    }
    void load(request)
    return () => {
      active = false
    }
  }, [request])

  if (!request || request !== result?.request) {
    return { data: null, isLoading: enabled, error: null }
  }

  return { data: result.data, isLoading: false, error: result.error }
}
