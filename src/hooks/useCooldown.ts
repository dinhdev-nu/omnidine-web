import { useCallback, useEffect, useState } from "react"
import type { AppError } from "@/services/core/types"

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

  const start = useCallback((duration: number) => {
    setSeconds(duration)
    setDeadline(Date.now() + duration * 1000)
  }, [])
  function onRateLimit(error: AppError) {
    if (error.status === 429) start(error.retryAfter ?? 60)
  }

  return { seconds, start, onRateLimit }
}
