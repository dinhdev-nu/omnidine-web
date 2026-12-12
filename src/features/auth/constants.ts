import { AUTH_ROUTE_PATHS } from "@/routes/paths"
import type { SignInStep } from "./hooks/useSignIn"

export type AuthRouteMode = keyof typeof AUTH_ROUTE_PATHS

export const SIGNIN_STEP_TO_PATH: Record<SignInStep, string> = {
  credentials: AUTH_ROUTE_PATHS.login,
  "2fa": AUTH_ROUTE_PATHS["2fa"],
  "forgot-email": AUTH_ROUTE_PATHS["forgot-password"],
  "forgot-otp": AUTH_ROUTE_PATHS["reset-password-verify"],
  "forgot-reset": AUTH_ROUTE_PATHS["reset-password"],
  "forgot-done": AUTH_ROUTE_PATHS["reset-password"],
}

export const SIGNUP_STEP_TO_PATH: Record<"info" | "password" | "otp", string> =
  {
    info: AUTH_ROUTE_PATHS.register,
    password: AUTH_ROUTE_PATHS.register,
    otp: AUTH_ROUTE_PATHS["verify-email"],
  }

export function isSignUpMode(mode: AuthRouteMode): boolean {
  return mode === "register" || mode === "verify-email"
}
