import { useLayoutEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { useCooldown } from "@/hooks/useCooldown"
import { toAppError } from "@/services/core/error"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { respondToInvitation } from "./workspace.api"
import type { Invitation, InvitationAction } from "./workspace.types"

export function useInvitationResponse(
  refresh: (() => Promise<unknown>) | null
) {
  const { seconds, onRateLimit } = useCooldown()
  const [pending, setPending] = useState<string>()
  const active = useRef(false)
  // A response can arrive after the user switched views or pages.
  const currentRefresh = useRef(refresh)
  useLayoutEffect(() => {
    currentRefresh.current = refresh
  }, [refresh])
  useLayoutEffect(
    () => () => {
      active.current = false
    },
    []
  )

  async function respond({ membership }: Invitation, action: InvitationAction) {
    if (active.current || seconds) return
    const { sessionGeneration } = useSessionStore.getState()
    const current = () => active.current && isCurrentSession(sessionGeneration)
    active.current = true
    setPending(membership.id)
    try {
      await respondToInvitation(membership.id, {
        action,
        expected_version: membership.version,
      })
      if (!current()) return
      toast.success(
        action === "accept" ? "Đã chấp nhận lời mời." : "Đã từ chối lời mời."
      )
    } catch (cause) {
      if (!current()) return
      const error = toAppError(cause)
      if (error.status === 429) {
        onRateLimit(error)
        return
      }
      if (error.reason === "RESTAURANT_ARCHIVED") {
        toast.error("Nhà hàng đã lưu trữ. Bạn không thể nhận lời mời này.")
      } else if (error.status === 409 || error.status === 404) {
        toast.error("Lời mời đã thay đổi. Hãy kiểm tra lại danh sách.")
      } else {
        toast.error(
          "Chưa thể xác nhận phản hồi. Hãy kiểm tra lại lời mời và nơi làm việc."
        )
      }
    } finally {
      if (current()) {
        active.current = false
        setPending(undefined)
      }
    }
    void currentRefresh.current?.()
  }

  return { pending, seconds, onRespond: respond }
}
