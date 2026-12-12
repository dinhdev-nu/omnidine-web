import type { ComponentProps } from "react"
import { Link } from "react-router-dom"
import { AUTH_ROUTE_PATHS, WORKSPACE_PATH } from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"

export function LandingEntryLink({
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "to">) {
  const signedIn = useSessionStore((state) => state.status === "authenticated")
  return (
    <Link {...props} to={signedIn ? WORKSPACE_PATH : AUTH_ROUTE_PATHS.register}>
      {signedIn ? "Nhà hàng của bạn" : children}
    </Link>
  )
}
