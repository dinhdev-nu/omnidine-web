import { useEffect, useRef, useState } from "react"
import { useCooldown } from "@/hooks/useCooldown"
import { toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"

export function useAuthAction(initialSeconds = 0) {
  const { seconds, start, onRateLimit } = useCooldown(initialSeconds)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<AppError>()
  const active = useRef(false)

  useEffect(
    () => () => {
      active.current = false
    },
    []
  )

  async function run<T>(
    request: () => Promise<T>,
    onSuccess: (result: T) => void,
    onError?: (error: AppError) => void
  ) {
    if (active.current || seconds) return
    active.current = true
    setPending(true)
    setError(undefined)
    try {
      const response = await request()
      if (active.current) onSuccess(response)
    } catch (cause) {
      if (!active.current) return
      const failure = toAppError(cause)
      onRateLimit(failure)
      setError(failure)
      onError?.(failure)
    } finally {
      if (active.current) {
        active.current = false
        setPending(false)
      }
    }
  }

  return {
    pending,
    error,
    seconds,
    start,
    run,
    clearError: () => setError(undefined),
  }
}
