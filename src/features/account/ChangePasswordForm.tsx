import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { changePassword } from "@/features/auth/session"
import { PasswordField } from "@/features/auth/components/PasswordField"
import { passwordError } from "@/features/auth/validation"
import { useCooldown } from "@/hooks/useCooldown"
import { toAppError } from "@/services/core/error"
import { useSessionStore } from "@/stores/session-store"

type PasswordFieldName =
  | "current_password"
  | "new_password"
  | "confirm_password"

export default function ChangePasswordForm() {
  const email = useSessionStore((state) => state.user?.email)
  const { seconds, onRateLimit } = useCooldown()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<{
    field?: PasswordFieldName
    message: string
  } | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving || seconds) return

    const form = event.currentTarget
    const data = new FormData(form)
    const currentPassword = String(data.get("current_password") ?? "")
    const newPassword = String(data.get("new_password") ?? "")

    function fieldError(field: PasswordFieldName, message: string) {
      setError({ field, message })
      const input = form.elements.namedItem(field)
      if (input instanceof HTMLInputElement) input.focus()
    }

    const currentError = passwordError(currentPassword)
    if (currentError) return fieldError("current_password", currentError)
    const newError = passwordError(newPassword)
    if (newError) return fieldError("new_password", newError)
    if (newPassword !== data.get("confirm_password")) {
      return fieldError("confirm_password", "Mật khẩu xác nhận không khớp.")
    }

    setIsSaving(true)
    setError(null)
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      })
      toast.success("Đã đổi mật khẩu. Vui lòng đăng nhập lại.")
    } catch (cause) {
      const failure = toAppError(cause)
      const { errorCode, reason, status } = failure
      onRateLimit(failure)
      if (errorCode === "AUTH_006") {
        fieldError("current_password", "Mật khẩu hiện tại không đúng.")
      } else if (reason === "CREDENTIALS_CHANGED") {
        toast.error("Mật khẩu đã thay đổi. Vui lòng đăng nhập lại.")
      } else {
        setError({
          message:
            status === 429
              ? "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau."
              : "Chưa thể đổi mật khẩu. Vui lòng thử lại.",
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đổi mật khẩu</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          aria-busy={isSaving}
          onSubmit={handleSubmit}
          onChange={() => setError(null)}
          className="max-w-md space-y-4"
        >
          <input
            type="email"
            name="username"
            autoComplete="username"
            value={email ?? ""}
            readOnly
            hidden
          />
          <PasswordField
            id="current_password"
            name="current_password"
            label="Mật khẩu hiện tại"
            autoComplete="current-password"
            required
            readOnly={isSaving}
            error={
              error?.field === "current_password" ? error.message : undefined
            }
          />
          <PasswordField
            id="new_password"
            name="new_password"
            label="Mật khẩu mới"
            autoComplete="new-password"
            required
            hint="Từ 8 đến 64 ký tự, tối đa 72 byte UTF-8."
            readOnly={isSaving}
            error={error?.field === "new_password" ? error.message : undefined}
          />
          <PasswordField
            id="confirm_password"
            name="confirm_password"
            label="Xác nhận mật khẩu mới"
            autoComplete="new-password"
            required
            readOnly={isSaving}
            error={
              error?.field === "confirm_password" ? error.message : undefined
            }
          />
          {error && !error.field && (
            <p role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          )}
          <Button
            type="submit"
            disabled={isSaving || !!seconds}
            className="w-full sm:w-auto sm:px-5"
          >
            {isSaving && <Spinner />}
            {seconds
              ? `Thử lại sau ${seconds}s`
              : isSaving
                ? "Đang đổi mật khẩu…"
                : "Đổi mật khẩu"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
