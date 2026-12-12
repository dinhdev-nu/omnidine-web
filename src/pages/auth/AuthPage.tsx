import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { CredentialsForm } from "@/features/auth/components/CredentialsForm"
import { OtpForm } from "@/features/auth/components/OtpForm"
import { PasswordRecovery } from "@/features/auth/components/PasswordRecovery"
import { AuthLayout } from "@/layouts/auth/AuthLayout"
import { AUTH_ROUTE_PATHS as paths } from "@/routes/paths"

type AuthMode = keyof typeof paths

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [verification, setVerification] = useState({
    email: "",
    sent: false,
    resendAfter: 0,
  })

  function startVerification(email: string, sent: boolean, resendAfter = 0) {
    setVerification({ email, sent, resendAfter })
    navigate(paths["verify-email"], { state })
  }

  function finishVerification(email: string) {
    setVerification({ email, sent: false, resendAfter: 0 })
    toast.success("Đã xác minh email. Hãy đăng nhập để tiếp tục.")
    navigate(paths.login, { replace: true, state })
  }

  return (
    <AuthLayout registering={mode === "register" || mode === "verify-email"}>
      {mode === "login" || mode === "register" ? (
        <CredentialsForm
          key={mode}
          registering={mode === "register"}
          email={verification.email}
          onVerify={startVerification}
        />
      ) : mode === "verify-email" ? (
        <OtpForm {...verification} onVerified={finishVerification} />
      ) : (
        <PasswordRecovery mode={mode} />
      )}
    </AuthLayout>
  )
}
