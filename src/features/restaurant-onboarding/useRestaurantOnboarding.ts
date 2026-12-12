import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import {
  createRestaurant,
  getOwnerRestaurants,
  trackRestaurantChange,
} from "@/features/restaurants/restaurant.api"
import { explainFailure } from "@/features/restaurants/restaurant-errors"
import type {
  Restaurant,
  RestaurantCreate,
} from "@/features/restaurants/restaurant.types"
import { useCooldown } from "@/hooks/useCooldown"
import { dashboardPath } from "@/routes/paths"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { isValidSlug } from "./useSlugAvailability"

type Recovery = { slug: string; status: "checking" | "failed" | "missing" }

// One pending creation per user in this tab. Persist only the lookup slug.
const creating = new Map<
  string,
  { slug: string; request?: Promise<Restaurant> }
>()

function pendingSlug(key: string) {
  const pending = creating.get(key)
  if (pending) return pending.slug
  try {
    const slug = sessionStorage.getItem(key)
    return slug && isValidSlug(slug) ? slug : null
  } catch {
    return null
  }
}

function savePending(
  key: string,
  slug: string | null,
  request?: Promise<Restaurant>
) {
  if (slug) creating.set(key, { slug, request })
  else creating.delete(key)
  try {
    if (slug) sessionStorage.setItem(key, slug)
    else sessionStorage.removeItem(key)
  } catch {
    // In-memory lookup still works across route changes when storage is blocked.
  }
}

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

  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  function finish(id: string, message: string) {
    savePending(key, null)
    if (!mounted.current) return
    toast.success(message)
    navigate(dashboardPath(id), { replace: true })
  }

  const recover = useEffectEvent(async (slug: string, signal: AbortSignal) => {
    try {
      await creating.get(key)?.request?.catch(() => undefined)
      if (signal.aborted || !isCurrentSession(generation)) return
      // The original form may have unmounted before its POST completed.
      if (pendingSlug(key) !== slug) {
        setRecovery(null)
        return
      }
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
    const request = trackRestaurantChange(createRestaurant(input))
    savePending(key, slug, request)
    try {
      const restaurant = await request
      if (!isCurrentSession(generation)) return
      if (
        restaurant.slug !== slug ||
        restaurant.owner_id !== userId ||
        !restaurant.id
      )
        throw new Error("Không thể xác nhận nhà hàng vừa tạo.")
      finish(restaurant.id, "Đã tạo nhà hàng.")
    } catch (cause) {
      if (!isCurrentSession(generation)) return
      const failure = toAppError(cause)
      if (isOutcomeUnknown(failure)) {
        if (mounted.current) setRecovery({ slug, status: "checking" })
        return
      }
      savePending(key, null)
      if (!mounted.current) return
      onRateLimit(failure)
      if (failure.status === 409) setConflict(slug)
      else
        setError(
          failure.status === 429 || failure.status === 400
            ? explainFailure(failure)
            : failure.status === 403
              ? "Tài khoản chưa được phép tạo nhà hàng."
              : "Không thể tạo nhà hàng. Hãy kiểm tra lại thông tin."
        )
    } finally {
      // Drop the private response promise, retain only unresolved metadata.
      if (creating.get(key)?.request === request) creating.set(key, { slug })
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
