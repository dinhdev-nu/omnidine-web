import { useEffect, useRef, useState } from "react"
import { toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"

export function useAuthAction() {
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
    if (active.current) return
    active.current = true
    setPending(true)
    setError(undefined)
    try {
      const response = await request()
      if (active.current) onSuccess(response)
    } catch (cause) {
      if (!active.current) return
      const failure = toAppError(cause)
      setError(failure)
      onError?.(failure)
    } finally {
      if (active.current) {
        active.current = false
        setPending(false)
      }
    }
  }

  return { pending, error, run, clearError: () => setError(undefined) }
}

export function useCooldown(initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds)
  const [deadline, setDeadline] = useState(() =>
    initialSeconds ? Date.now() + initialSeconds * 1000 : 0
  )

  useEffect(() => {
    if (deadline <= 0) return
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(remaining)
      if (!remaining) window.clearInterval(timer)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [deadline])

  function start(duration: number) {
    setSeconds(duration)
    setDeadline(Date.now() + duration * 1000)
  }
  return { seconds, start }
}
