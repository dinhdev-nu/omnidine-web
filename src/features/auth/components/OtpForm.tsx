import { useState, type FormEvent } from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { Button } from "@/components/ui/button"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Label } from "@/components/ui/label"
import type { AppError } from "@/services/core/types"
import {
  forgotPassword,
  resendOtp,
  verifyEmail,
  verifyResetOtp,
} from "../auth.api"
import { useAuthAction, useCooldown } from "../hooks/useAuthAction"
import { AuthError } from "./AuthError"
import { EmailField } from "./EmailField"

type OtpFormProps =
  | { email: string; sent: boolean; onVerified: (email: string) => void }
  | {
      email: string
      sessionToken: string
      onResent: (token: string) => void
      onGrant: (grant: string) => void
    }

export function OtpForm(props: OtpFormProps) {
  const { email } = props
  const recovery = "sessionToken" in props
  const { pending, error, run, clearError } = useAuthAction()
  const cooldown = useCooldown(recovery || props.sent ? 60 : 0)
  const [otp, setOtp] = useState("")
  const [resent, setResent] = useState(false)
  const exhausted = error?.reason === "ATTEMPTS_EXCEEDED"
  const invalid = error?.reason === "INVALID_CHALLENGE" || exhausted
  const canVerify = !exhausted && otp.length === 6

  function handleFailure(failure: AppError) {
    if (failure.retryAfter) cooldown.start(failure.retryAfter)
    if (
      failure.reason === "INVALID_CHALLENGE" ||
      failure.reason === "ATTEMPTS_EXCEEDED"
    )
      setOtp("")
  }

  function handleResent() {
    cooldown.start(60)
    setOtp("")
    setResent(true)
  }

  function emailAddress(form: HTMLFormElement) {
    const input = form.elements.namedItem("email")
    if (!(input instanceof HTMLInputElement)) return email
    if (!input.reportValidity()) return
    return input.value.trim().toLowerCase()
  }

  function handleResend(form: HTMLFormElement | null) {
    if (!form || pending || cooldown.seconds) return
    const address = emailAddress(form)
    if (!address) return
    setResent(false)
    if (recovery) {
      void run(
        () => forgotPassword(address),
        (result) => {
          props.onResent(result.reset_session_token)
          handleResent()
        },
        handleFailure
      )
    } else {
      void run(() => resendOtp(address), handleResent, handleFailure)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !canVerify) return
    const address = emailAddress(event.currentTarget)
    if (!address) return
    setResent(false)
    if (recovery) {
      void run(
        () => verifyResetOtp({ session_token: props.sessionToken, otp }),
        (result) => props.onGrant(result.reset_grant),
        handleFailure
      )
    } else {
      void run(
        () => verifyEmail({ email: address, otp }),
        () => props.onVerified(address),
        handleFailure
      )
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <div>
          <h1 className="text-xl font-semibold">
            {recovery ? "Xác minh để đặt lại mật khẩu" : "Xác minh email"}
          </h1>
          <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
            {email ? (
              <>
                {recovery || !props.sent
                  ? "Nếu tài khoản đủ điều kiện, bạn sẽ nhận được mã gồm 6 số tại "
                  : "Nhập mã gồm 6 số trong email gửi tới "}
                <strong className="font-medium text-foreground">{email}</strong>
                .{" "}
              </>
            ) : (
              "Nhập email đăng ký và mã gồm 6 số. "
            )}
            Mã có hiệu lực trong 5 phút.
          </p>
        </div>
        {!email && <EmailField defaultValue="" />}
        <div className="space-y-2">
          <Label htmlFor="otp">Mã xác minh</Label>
          <InputOTP
            id="otp"
            name="otp"
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS}
            required
            disabled={exhausted}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(value) => {
              setOtp(value)
              if (invalid && !exhausted && value) clearError()
            }}
            aria-invalid={invalid}
            aria-describedby={invalid ? "otp-error" : undefined}
            containerClassName="justify-center"
          >
            <InputOTPGroup>
              {Array.from({ length: 6 }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  aria-invalid={invalid}
                  className="w-9 border-muted-foreground/80 data-[active=true]:border-foreground min-[375px]:w-11"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <div id="otp-error">
          <AuthError error={error} />
        </div>
        {resent && (
          <p role="status">
            Nếu tài khoản đủ điều kiện, mã mới sẽ được gửi qua email.
          </p>
        )}
        <Button type="submit" disabled={!canVerify} className="w-full">
          {pending
            ? "Đang xử lý…"
            : recovery
              ? "Xác nhận mã"
              : "Xác minh email"}
        </Button>
        <Button
          type="button"
          onClick={(event) => handleResend(event.currentTarget.form)}
          disabled={!!cooldown.seconds}
          variant="ghost"
          className="w-full"
        >
          {cooldown.seconds
            ? `Gửi lại mã sau ${cooldown.seconds}s`
            : "Gửi lại mã"}
        </Button>
      </fieldset>
    </form>
  )
}
