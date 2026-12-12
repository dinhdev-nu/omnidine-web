import { lazy } from "react"
import { Navigate, Route } from "react-router-dom"
import { AUTH_ROUTE_PATHS } from "./paths"

const AuthPage = lazy(() => import("@/pages/auth/AuthPage"))
const modes = [
  "register",
  "verify-email",
  "login",
  "forgot-password",
  "reset-password-verify",
  "reset-password",
] as const

export const authRoutes = (
  <>
    <Route
      path="/auth"
      element={<Navigate to={AUTH_ROUTE_PATHS.login} replace />}
    />
    {modes.map((mode) => (
      <Route
        key={mode}
        path={AUTH_ROUTE_PATHS[mode]}
        element={<AuthPage mode={mode} />}
      />
    ))}
  </>
)
