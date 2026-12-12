import { useEffect, useEffectEvent, useState } from "react"
import { checkRestaurantSlug } from "@/features/restaurants/restaurant.api"
import { useCooldown } from "@/hooks/useCooldown"
import { toAppError } from "@/services/core/error"

export function isValidSlug(slug: string) {
  return (
    slug.length >= 3 &&
    slug.length <= 80 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  )
}

export function useSlugAvailability(slug: string) {
  const [result, setResult] = useState<{
    slug: string
    available: boolean | null
  }>()
  const { seconds, onRateLimit } = useCooldown()
  const onFailure = useEffectEvent((cause: unknown) => {
    onRateLimit(toAppError(cause))
    setResult({ slug, available: null })
  })

  useEffect(() => {
    if (!slug || seconds) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const response = await checkRestaurantSlug(slug, controller.signal)
        if (!controller.signal.aborted)
          setResult(
            response.slug === slug ? response : { slug, available: null }
          )
      } catch (cause) {
        if (!controller.signal.aborted) onFailure(cause)
      }
    }, 400)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [slug, seconds])

  if (!slug) return
  if (seconds) return null
  return result?.slug === slug ? result.available : undefined
}
