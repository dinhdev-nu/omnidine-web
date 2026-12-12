import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ProfileForm } from "@/features/account/ProfileForm"
import { getMe } from "@/features/account/account.api"
import { useCooldown } from "@/hooks/useCooldown"
import { toAppError } from "@/services/core/error"
import { useSessionStore } from "@/stores/session-store"

export default function AccountPage() {
  const user = useSessionStore((state) => state.user)
  const generation = useSessionStore((state) => state.sessionGeneration)
  const setUser = useSessionStore((state) => state.setUser)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const pending = useRef<ReturnType<typeof getMe> | null>(null)

  const { seconds, onRateLimit } = useCooldown()
  const handleFailure = useEffectEvent((error: unknown) => {
    onRateLimit(toAppError(error))
    setStatus("error")
  })

  useEffect(() => {
    if (status !== "loading") return
    let active = true
    // StrictMode may restart the effect before the first read completes.
    pending.current ??= getMe()
    void pending.current.then(
      (profile) => {
        if (!active) return
        pending.current = null
        setUser(profile, generation)
        setStatus("ready")
      },
      (error: unknown) => {
        if (!active) return
        pending.current = null
        handleFailure(error)
      }
    )
    return () => {
      active = false
    }
  }, [generation, setUser, status])

  if (status === "loading") {
    return (
      <output className="flex min-h-36 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Spinner aria-hidden="true" />
        Đang tải hồ sơ…
      </output>
    )
  }
  if (status === "error" || !user) {
    return (
      <div role="alert" className="space-y-3 py-6 text-center">
        <p>Không thể tải hồ sơ của bạn.</p>
        <Button
          type="button"
          variant="outline"
          disabled={!!seconds}
          onClick={() => setStatus("loading")}
        >
          {seconds ? `Thử lại sau ${seconds}s` : "Thử lại"}
        </Button>
      </div>
    )
  }
  return <ProfileForm user={user} />
}
