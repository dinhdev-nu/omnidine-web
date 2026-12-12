import { useCallback, useRef, useState } from "react"
import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import type { Membership } from "@/features/workspace/workspace.types"
import { useCooldown } from "@/hooks/useCooldown"
import { usePageToast } from "@/hooks/usePageToast"
import { useResource } from "@/hooks/useResource"
import { toAppError } from "@/services/core/error"
import { inviteStaff, listStaff, setStaffStatus } from "./staff.api"
import { staffAction, staffError } from "./staff"

export type StaffSaveResult =
  | "saved"
  | "denied"
  | { message: string }
  | undefined

export function useStaff(restaurantId: string, slug: string) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<Membership["status"]>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [selected, setSelected] = useState<Membership | null>(null)
  const submitting = useRef(false)
  const { seconds, onRateLimit } = useCooldown()
  const toast = usePageToast()
  const load = useCallback(
    async (signal: AbortSignal) => {
      await waitForRestaurantChanges(signal, slug)
      return listStaff(restaurantId, page, status, signal)
    },
    [restaurantId, slug, page, status]
  )
  const list = useResource(load, false, "session", {
    rateKey: "staff/" + restaurantId,
  })
  const blocked = saving || !!seconds || list.loading || !list.data
  const totalPages = list.data?.pagination.total_pages
  if (!saving && totalPages !== undefined && page > Math.max(1, totalPages)) {
    setPage(Math.max(1, totalPages))
  }

  const inaccessible = !!list.error && !list.retryable
  if (selected && inaccessible) setSelected(null)

  function filter(next?: Membership["status"]) {
    setError("")
    setStatus(next)
    setPage(1)
  }

  async function save(change: Membership | string): Promise<StaffSaveResult> {
    if (submitting.current || blocked || !list.isCurrent()) return
    if (typeof change !== "string" && change.restaurant_id !== restaurantId)
      return
    submitting.current = true
    setSaving(true)
    setError("")
    let refresh = true
    try {
      const target =
        typeof change === "string" ? "pending" : staffAction(change).target
      if (typeof change === "string" || target === "pending") {
        const email = typeof change === "string" ? change : change.user.email
        const result = await trackRestaurantChange(
          inviteStaff(restaurantId, email),
          slug
        )
        if (!list.isCurrent()) return
        toast.success(
          result.existing
            ? "Đã có lời mời đang chờ chấp nhận."
            : "Đã gửi lời mời."
        )
        if (
          typeof change === "string" &&
          (page > 1 || (status && status !== "pending"))
        ) {
          filter("pending")
          refresh = false
        }
      } else {
        // Send the version the owner confirmed, even if a focus reload has finished.
        const member = await trackRestaurantChange(
          setStaffStatus(change, target),
          slug
        )
        if (!list.isCurrent()) return
        toast.success(
          member.status === "active"
            ? "Đã kích hoạt lại quyền truy cập."
            : member.accepted_at
              ? "Đã ngừng quyền truy cập."
              : "Đã rút lời mời."
        )
      }
      return "saved"
    } catch (cause) {
      if (!list.isCurrent()) return
      const failure = toAppError(cause)
      onRateLimit(failure)
      if (failure.status === 429) {
        refresh = false
        return
      }
      const inviting = typeof change === "string"
      const message = staffError(failure, inviting)
      if (failure.status === 403 || failure.status === 404) {
        setError(message)
        return "denied"
      }
      if (inviting) {
        refresh = failure.status !== 400
        return { message }
      }
      setError(message)
    } finally {
      submitting.current = false
      if (list.isCurrent()) {
        setSaving(false)
        setSelected(null)
        if (refresh) void list.refresh()
      }
    }
  }

  return {
    list,
    inaccessible,
    page,
    setPage,
    status,
    filter,
    saving,
    blocked,
    seconds,
    error,
    selected,
    setSelected,
    save,
  }
}
