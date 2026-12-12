import { useMatch, useNavigate } from "react-router-dom"
import { AccountMenu } from "@/components/navigation/AccountMenu"
import { AUTH_ROUTE_PATHS } from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"
import { logout } from "./session"

export function SessionMenu({
  showName,
  pos,
}: {
  showName?: boolean
  pos?: boolean
}) {
  const navigate = useNavigate()
  const publicPage = useMatch("/public/*")
  const user = useSessionStore((state) =>
    state.status === "authenticated" ? state.user : null
  )

  async function handleLogout() {
    // Do not offer the previous account's private page as a return destination.
    const pending = logout()
    if (!publicPage) navigate(AUTH_ROUTE_PATHS.login, { replace: true })
    await pending
    if (publicPage && useSessionStore.getState().status === "logout-failed")
      navigate(AUTH_ROUTE_PATHS.login, { replace: true })
  }

  return (
    <AccountMenu
      pos={pos}
      user={user}
      showName={showName}
      onLogout={handleLogout}
    />
  )
}
