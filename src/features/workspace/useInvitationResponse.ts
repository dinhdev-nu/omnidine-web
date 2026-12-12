import { useEffect, useState } from "react"
import { toast } from "sonner"

import { useCooldown } from "@/hooks/useCooldown"
import { toAppError } from "@/services/core/error"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { respondToInvitation } from "./workspace.api"
import type { Invitation, InvitationAction } from "./workspace.types"

// A pending write can outlive WorkspacePage. A returning view must revalidate
// even if its first GET finished before the invitation was committed.
let inFlight:
  | { generation: number; id: string; done: Promise<void> }
  | undefined
let limited: { generation: number; until: number } | undefined

function remaining(generation: number) {
  if (limited?.generation !== generation) return 0
  return Math.max(0, Math.ceil((limited.until - Date.now()) / 1000))
}

async function submit(
  { membership }: Invitation,
  action: InvitationAction,
  generation: number
) {
  try {
    await respondToInvitation(membership.id, {
      action,
      expected_version: membership.version,
    })
    if (!isCurrentSession(generation)) return
    toast.success(
      action === "accept" ? "Đã chấp nhận lời mời." : "Đã từ chối lời mời."
    )
  } catch (cause) {
    if (!isCurrentSession(generation)) return
    const error = toAppError(cause)
    if (error.status === 429) {
      limited = {
        generation,
        until: Date.now() + (error.retryAfter ?? 60) * 1000,
      }
    } else if (error.reason === "RESTAURANT_ARCHIVED") {
      toast.error("Nhà hàng đã lưu trữ. Bạn không thể nhận lời mời này.")
    } else if (error.status === 409 || error.status === 404) {
      toast.error("Lời mời đã thay đổi. Hãy kiểm tra lại danh sách.")
    } else {
      toast.error(
        "Chưa thể xác nhận phản hồi. Hãy kiểm tra lại lời mời và nơi làm việc."
      )
    }
  } finally {
    if (inFlight?.generation === generation) inFlight = undefined
  }
}

export function useInvitationResponse(
  refresh: (() => Promise<unknown>) | null
) {
  const generation = useSessionStore((state) => state.sessionGeneration)
  const [request, setRequest] = useState(() =>
    inFlight?.generation === generation ? inFlight : undefined
  )
  const [initialDelay] = useState(() => remaining(generation))
  const { seconds, start } = useCooldown(initialDelay)

  useEffect(() => {
    if (!request) return
    let active = true
    void request.done.then(() => {
      if (!active || !isCurrentSession(request.generation)) return
      setRequest(undefined)
      const delay = remaining(request.generation)
      if (delay) start(delay)
      else void refresh?.()
    })
    return () => {
      active = false
    }
  }, [request, refresh, start])

  function onRespond(invitation: Invitation, action: InvitationAction) {
    if (
      !isCurrentSession(generation) ||
      request ||
      inFlight?.generation === generation ||
      seconds ||
      remaining(generation)
    )
      return
    inFlight = {
      generation,
      id: invitation.membership.id,
      done: submit(invitation, action, generation),
    }
    setRequest(inFlight)
  }

  return { pending: request?.id, seconds, onRespond }
}
