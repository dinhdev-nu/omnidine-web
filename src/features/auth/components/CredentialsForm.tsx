import { useState, type FormEvent } from "react"
import { Link, useLocation } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AUTH_ROUTE_PATHS } from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"
import { register } from "../auth.api"
import { useAuthAction, useCooldown } from "../hooks/useAuthAction"
import { login } from "../session"
import { passwordError } from "../validation"
import { AuthError } from "./AuthError"
import { EmailField } from "./EmailField"
import { PasswordField } from "./PasswordField"

interface CredentialsFormProps {
  registering: boolean
  email: string
  onVerify: (email: string, sent: boolean) => void
}

export function CredentialsForm({
  registering,
  email,
  onVerify,
}: CredentialsFormProps) {
  const { state } = useLocation()
  const { pending: submitting, error, run, clearError } = useAuthAction()
  const signingIn = useSessionStore((state) => state.status === "signing-in")
  const pending = submitting || signingIn
  const cooldown = useCooldown()
  const [failedEmail, setFailedEmail] = useState("")
  const [invalid, setInvalid] = useState<{ field: string; message: string }>()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || cooldown.seconds) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const address = String(fields.get("email")).trim().toLowerCase()
    const password = String(fields.get("password"))
    const fullName = String(fields.get("full_name") ?? "").trim()

    function reject(field: string, message: string) {
      setInvalid({ field, message })
      const control = form.elements.namedItem(field)
      if (control instanceof HTMLInputElement) control.focus()
    }
    if (registering && (!fullName || Array.from(fullName).length > 120))
      return reject("full_name", "Họ và tên cần từ 1 đến 120 ký tự.")
    const message = passwordError(password)
    if (message) return reject("password", message)
    if (registering && password !== fields.get("confirm_password"))
      return reject("confirm_password", "Mật khẩu nhập lại chưa khớp.")

    setInvalid(undefined)
    setFailedEmail("")
    void run(
      async () => {
        if (registering) {
          const result = await register({
            email: address,
            password,
            full_name: fullName,
          })
          return result.email
        }
        await login({
          email: address,
          password,
          remember_me: fields.has("remember_me"),
        })
      },
      (registeredEmail) => {
        if (registeredEmail) onVerify(registeredEmail, true)
      },
      (failure) => {
        if (failure.retryAfter) cooldown.start(failure.retryAfter)
        if (
          failure.reason === "ACCOUNT_STATUS" ||
          failure.errorCode === "AUTH_004" ||
          (registering &&
            (failure.status === 409 ||
              !failure.status ||
              failure.status >= 500))
        )
          setFailedEmail(address)
      }
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      onChange={(event) => {
        if (!(event.target instanceof HTMLInputElement)) return
        if (event.target.name === invalid?.field) setInvalid(undefined)
        if (event.target.name === "email") {
          setFailedEmail("")
          clearError()
        }
      }}
    >
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <div>
          <h1 className="text-xl font-semibold">
            {registering ? "Tạo tài khoản mới" : "Đăng nhập tài khoản"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {registering
              ? "Dùng email để nhận mã xác minh tài khoản."
              : "Nhập thông tin bên dưới để tiếp tục."}
          </p>
        </div>
        {registering && (
          <div className="space-y-1.5">
            <Label htmlFor="full-name">Họ và tên</Label>
            <Input
              id="full-name"
              name="full_name"
              autoComplete="name"
              required
              className="border-muted-foreground/80 focus-visible:border-foreground"
              placeholder="Họ và tên"
              aria-invalid={invalid?.field === "full_name"}
              aria-describedby={
                invalid?.field === "full_name" ? "name-error" : undefined
              }
            />
            {invalid?.field === "full_name" && (
              <p id="name-error" role="alert" className="text-destructive">
                {invalid.message}
              </p>
            )}
          </div>
        )}
        <EmailField defaultValue={email} username />
        <PasswordField
          id="password"
          name="password"
          label="Mật khẩu"
          autoComplete={registering ? "new-password" : "current-password"}
          error={invalid?.field === "password" ? invalid.message : undefined}
          hint={registering ? "Từ 8 đến 64 ký tự, tối đa 72 byte." : undefined}
        />
        {registering ? (
          <PasswordField
            id="confirm-password"
            name="confirm_password"
            label="Nhập lại mật khẩu"
            autoComplete="new-password"
            error={
              invalid?.field === "confirm_password"
                ? invalid.message
                : undefined
            }
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <div className="flex items-center gap-2">
              <Checkbox
                id="remember-me"
                name="remember_me"
                className="border-muted-foreground focus-visible:border-foreground"
              />
              <Label
                htmlFor="remember-me"
                className="min-h-11 cursor-pointer font-normal"
              >
                Duy trì đăng nhập 7 ngày
              </Label>
            </div>
            <Link
              to={AUTH_ROUTE_PATHS["forgot-password"]}
              state={state}
              className="inline-flex min-h-11 items-center font-medium hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
        )}
        {!invalid && <AuthError error={error} />}
        <Button type="submit" disabled={!!cooldown.seconds} className="w-full">
          {cooldown.seconds
            ? `Thử lại sau ${cooldown.seconds}s`
            : pending
              ? "Đang xử lý…"
              : registering
                ? "Đăng ký"
                : "Đăng nhập"}
        </Button>
        {!invalid && failedEmail && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => onVerify(failedEmail, false)}
          >
            Xác minh email
          </Button>
        )}
      </fieldset>
    </form>
  )
}
