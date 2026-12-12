import { useState, type FormEvent } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { AUTH_ROUTE_PATHS as paths } from "@/routes/paths"
import type { AppError } from "@/services/core/types"
import { forgotPassword } from "../auth.api"
import { useAuthAction } from "../hooks/useAuthAction"
import { resetPassword } from "../session"
import { passwordError } from "../validation"
import { AuthError } from "./AuthError"
import { EmailField } from "./EmailField"
import { OtpForm } from "./OtpForm"
import { PasswordField } from "./PasswordField"

type Recovery =
  | { email: string; sessionToken: string }
  | { grant: string }
  | { error: AppError }
type RecoveryMode =
  | "forgot-password"
  | "reset-password-verify"
  | "reset-password"

export function PasswordRecovery({ mode }: { mode: RecoveryMode }) {
  // The session token and single-use grant must never enter browser history.
  const [recovery, setRecovery] = useState<Recovery>()
  const navigate = useNavigate()
  const { state } = useLocation()

  if (mode === "forgot-password") {
    return (
      <RequestResetForm
        onSent={(email, sessionToken) => {
          setRecovery({ email, sessionToken })
          navigate(paths["reset-password-verify"], { state })
        }}
      />
    )
  }
  if (
    mode === "reset-password-verify" &&
    recovery &&
    "sessionToken" in recovery
  ) {
    return (
      <OtpForm
        email={recovery.email}
        sessionToken={recovery.sessionToken}
        onResent={(sessionToken) => setRecovery({ ...recovery, sessionToken })}
        onGrant={(grant) => {
          setRecovery({ grant })
          navigate(paths["reset-password"], { replace: true, state })
        }}
      />
    )
  }
  if (recovery && "grant" in recovery) {
    return (
      <ResetForm
        grant={recovery.grant}
        onFailure={(error) => setRecovery({ error })}
      />
    )
  }
  if (recovery && "error" in recovery)
    return <RestartRecovery error={recovery.error} />
  return <Navigate to={paths["forgot-password"]} state={state} replace />
}

function RequestResetForm({
  onSent,
}: {
  onSent: (email: string, token: string) => void
}) {
  const { pending, error, run, seconds } = useAuthAction()
  const { state } = useLocation()
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || seconds) return
    const email = String(new FormData(event.currentTarget).get("email"))
      .trim()
      .toLowerCase()
    void run(
      () => forgotPassword(email),
      (result) => onSent(email, result.reset_session_token)
    )
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Quên mật khẩu?</h1>
          <p className="mt-1 text-muted-foreground">
            Nếu tài khoản đủ điều kiện, bạn sẽ nhận được mã khôi phục qua email.
          </p>
        </div>
        <EmailField defaultValue="" />
        <AuthError error={error} />
        <Button type="submit" className="w-full" disabled={!!seconds}>
          {seconds
            ? `Thử lại sau ${seconds}s`
            : pending
              ? "Đang gửi…"
              : "Gửi mã khôi phục"}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link to={paths.login} state={state}>
            Quay lại đăng nhập
          </Link>
        </Button>
      </fieldset>
    </form>
  )
}

function ResetForm({
  grant,
  onFailure,
}: {
  grant: string
  onFailure: (error: AppError) => void
}) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { pending, error, run, seconds } = useAuthAction()
  const [invalid, setInvalid] = useState<{
    password?: string
    confirm?: string
  }>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || seconds) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const password = String(fields.get("new_password"))
    const issue = passwordError(password)
    if (issue || password !== fields.get("confirm_password")) {
      setInvalid(
        issue
          ? { password: issue }
          : { confirm: "Mật khẩu nhập lại chưa khớp." }
      )
      const input = form.elements.namedItem(
        issue ? "new_password" : "confirm_password"
      )
      if (input instanceof HTMLInputElement) input.focus()
      return
    }
    setInvalid({})
    void run(
      () => resetPassword({ reset_grant: grant, new_password: password }),
      () => {
        toast.success("Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.")
        navigate(paths.login, { replace: true, state })
      },
      (failure) => {
        // Only throttling explicitly rejects the request before the grant is consumed.
        if (failure.status !== 429) onFailure(failure)
      }
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      onChange={() => setInvalid({})}
    >
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <h1 className="text-xl font-semibold">Đặt lại mật khẩu</h1>
        <PasswordField
          id="new-password"
          name="new_password"
          label="Mật khẩu mới"
          autoComplete="new-password"
          error={invalid.password}
          hint="Từ 8 đến 64 ký tự, tối đa 72 byte."
        />
        <PasswordField
          id="confirm-password"
          name="confirm_password"
          label="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          error={invalid.confirm}
        />
        <AuthError error={error} />
        <Button type="submit" className="w-full" disabled={!!seconds}>
          {seconds
            ? `Thử lại sau ${seconds}s`
            : pending
              ? "Đang xử lý…"
              : "Đặt lại mật khẩu"}
        </Button>
      </fieldset>
    </form>
  )
}

function RestartRecovery({ error }: { error: AppError }) {
  const { state } = useLocation()
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Cần xác minh lại</h1>
      <p role="alert">
        {error.reason === "RECOVERY_RESTART"
          ? "Chưa thể đặt lại mật khẩu. Vui lòng yêu cầu mã mới."
          : !error.status || error.status >= 500
            ? "Chưa xác định được kết quả. Thử đăng nhập với mật khẩu mới hoặc yêu cầu mã khôi phục khác."
            : "Phiên đặt lại mật khẩu không còn hợp lệ. Vui lòng yêu cầu mã mới."}
      </p>
      <Button asChild className="w-full">
        <Link to={paths["forgot-password"]} state={state} replace>
          Yêu cầu mã mới
        </Link>
      </Button>
    </div>
  )
}
