import { Outlet } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useCooldown } from "@/hooks/useCooldown"
import { clearSession, useSessionStore } from "@/stores/session-store"
import { logout, restoreSession } from "./session"

export function SessionBootstrap() {
  const status = useSessionStore((state) => state.status)

  if (status === "initializing") {
    return (
      <output
        aria-label="Đang kiểm tra phiên đăng nhập"
        className="flex min-h-dvh items-center justify-center"
      >
        <Spinner className="size-5" />
      </output>
    )
  }

  if (status === "unavailable" || status === "logout-failed") {
    return <SessionProblem retryLogout={status === "logout-failed"} />
  }
  return <Outlet />
}

function SessionProblem({ retryLogout }: { retryLogout: boolean }) {
  const generation = useSessionStore((state) => state.sessionGeneration)
  const retryAfter = useSessionStore((state) => state.retryAfter)
  const { seconds } = useCooldown(retryAfter)
  return (
    <main
      role="alert"
      className="flex min-h-dvh items-center justify-center bg-background px-4 text-center"
    >
      <div className="max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-foreground">
          {retryLogout
            ? "Chưa thể xác nhận đăng xuất"
            : "Chưa thể xác minh phiên đăng nhập"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {retryLogout
            ? "Phiên đăng nhập có thể vẫn còn hiệu lực. Hãy kiểm tra kết nối và thử đăng xuất lại."
            : "Hãy kiểm tra kết nối và thử lại. Bạn cũng có thể đăng nhập lại để tiếp tục."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            disabled={!!seconds}
            onClick={retryLogout ? logout : restoreSession}
          >
            {seconds
              ? `Thử lại sau ${seconds}s`
              : retryLogout
                ? "Thử đăng xuất lại"
                : "Thử lại"}
          </Button>
          {!retryLogout && (
            <Button
              variant="outline"
              type="button"
              onClick={() => clearSession(generation)}
            >
              Đăng nhập lại
            </Button>
          )}
        </div>
      </div>
    </main>
  )
}
