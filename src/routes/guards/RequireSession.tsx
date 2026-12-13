import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useSessionStore } from "@/stores/session-store"
import { ACCOUNT_SECTION_PATHS, AUTH_ROUTE_PATHS } from "../paths"

function returnDestination(state: unknown) {
  if (typeof state === "object" && state !== null && "returnTo" in state) {
    const target = state.returnTo
    if (
      typeof target === "string" &&
      target.startsWith("/") &&
      !target.startsWith("//") &&
      !target.includes("\\") &&
      URL.canParse(target, window.location.origin)
    ) {
      const url = new URL(target, window.location.origin)
      if (
        url.origin === window.location.origin &&
        /^\/(settings|profile|restaurants|dashboard|pos|admin)(\/|$)/i.test(
          url.pathname
        )
      ) {
        return url.pathname + url.search + url.hash
      }
    }
  }
  return ACCOUNT_SECTION_PATHS.profile
}

export function SignedOutOnly() {
  const { state } = useLocation()
  const authenticated = useSessionStore(
    (session) => session.status === "authenticated"
  )
  return authenticated ? (
    <Navigate to={returnDestination(state)} replace />
  ) : (
    <Outlet />
  )
}

export function RequireSession() {
  const { pathname, search, hash } = useLocation()
  const status = useSessionStore((session) => session.status)
  const generation = useSessionStore((session) => session.sessionGeneration)
  if (status !== "authenticated") {
    return (
      <Navigate
        to={AUTH_ROUTE_PATHS.login}
        state={{ returnTo: pathname + search + hash }}
        replace
      />
    )
  }
  return <Outlet key={generation} />
}
