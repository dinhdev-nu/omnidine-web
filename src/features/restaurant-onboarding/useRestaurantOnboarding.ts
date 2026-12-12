import { useEffect, useEffectEvent, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import {
  createRestaurant,
  getOwnerRestaurants,
  trackRestaurantChange,
} from "@/features/restaurants/restaurant.api"
import type { RestaurantCreate } from "@/features/restaurants/restaurant.types"
import { useCooldown } from "@/hooks/useCooldown"
import { dashboardPath } from "@/routes/paths"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { isValidSlug } from "./useSlugAvailability"

type Recovery = { slug: string; status: "checking" | "failed" | "missing" }

// Keep just the lookup key, never the owner's private form data.
function pendingSlug(key: string) {
  try {
    const slug = sessionStorage.getItem(key)
    return slug && isValidSlug(slug) ? slug : null
  } catch {
    return null
  }
}

function savePending(key: string, slug: string | null) {
  try {
    if (slug) sessionStorage.setItem(key, slug)
    else sessionStorage.removeItem(key)
  } catch {
    // Recovery is still possible in the current screen when storage is unavailable.
  }
}

// Returning to the form must not race the previous POST, even after unmount.
const creating = new Map<string, Promise<unknown>>()

async function findOwned(
  userId: string,
  slug: string,
  generation: number,
  signal: AbortSignal
) {
  for (let page = 1; !signal.aborted && isCurrentSession(generation); page++) {
    const { data, pagination } = await getOwnerRestaurants(
      { archived: "all", page, limit: 100 },
      signal
    )
    const match = data.find(
      (item) => item.slug === slug && item.owner_id === userId
    )
    if (match || page >= pagination.total_pages) return match
  }
}

export function useRestaurantOnboarding(userId: string) {
  const navigate = useNavigate()
  const generation = useSessionStore((state) => state.sessionGeneration)
  const key = `omnidine:onboarding:v1:${userId}`
  const [recovery, setRecovery] = useState<Recovery | null>(() => {
    const slug = pendingSlug(key)
    return slug ? { slug, status: "checking" } : null
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [conflict, setConflict] = useState("")
  const mounted = useRef(false)
  const { seconds, onRateLimit } = useCooldown()

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  function finish(id: string, message: string) {
    savePending(key, null)
    toast.success(message)
    navigate(dashboardPath(id), { replace: true })
  }

  const recover = useEffectEvent(async (slug: string, signal: AbortSignal) => {
    try {
      await creating.get(key)?.catch(() => undefined)
      if (signal.aborted || !isCurrentSession(generation)) return
      const restaurant = await findOwned(userId, slug, generation, signal)
      if (signal.aborted || !isCurrentSession(generation)) return
      if (restaurant) finish(restaurant.id, "Đã tìm thấy nhà hàng của bạn.")
      else setRecovery({ slug, status: "missing" })
    } catch (cause) {
      if (signal.aborted || !isCurrentSession(generation)) return
      onRateLimit(toAppError(cause))
      setRecovery({ slug, status: "failed" })
    }
  })

  useEffect(() => {
    if (recovery?.status !== "checking") return
    const controller = new AbortController()
    void recover(recovery.slug, controller.signal)
    return () => controller.abort()
  }, [recovery])

  async function submit(input: RestaurantCreate) {
    if (creating.has(key) || recovery || submitting || seconds) return
    const { slug } = input
    setError("")
    setSubmitting(true)
    savePending(key, slug)
    const request = trackRestaurantChange(createRestaurant(input))
    creating.set(key, request)
    try {
      const restaurant = await request
      if (!mounted.current || !isCurrentSession(generation)) return
      if (
        restaurant.slug !== slug ||
        restaurant.owner_id !== userId ||
        !restaurant.id
      )
        throw new Error("Không thể xác nhận nhà hàng vừa tạo.")
      finish(restaurant.id, "Đã tạo nhà hàng.")
    } catch (cause) {
      if (!mounted.current || !isCurrentSession(generation)) return
      const failure = toAppError(cause)
      if (isOutcomeUnknown(failure)) {
        setRecovery({ slug, status: "checking" })
        return
      }
      savePending(key, null)
      onRateLimit(failure)
      if (failure.status === 409) setConflict(slug)
      else
        setError(
          failure.status === 429
            ? "Bạn đã gửi quá nhiều yêu cầu."
            : failure.status === 403
              ? "Tài khoản chưa được phép tạo nhà hàng."
              : "Không thể tạo nhà hàng. Hãy kiểm tra lại thông tin."
        )
    } finally {
      creating.delete(key)
      if (mounted.current) setSubmitting(false)
    }
  }

  function resumeEditing() {
    if (recovery?.status !== "missing") return
    savePending(key, null)
    setRecovery(null)
  }

  return {
    recovery,
    error,
    conflict,
    seconds,
    submitting,
    submit,
    resumeEditing,
    recheck() {
      if (recovery && !seconds)
        setRecovery({ slug: recovery.slug, status: "checking" })
    },
  }
}
