import { lazy, Suspense, useEffect, useState, type ReactNode } from "react"
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom"
import { RouteErrorBoundary } from "@/components/navigation/RouteLoadError"
import { Toaster } from "@/components/ui/sonner"
import { Spinner } from "@/components/ui/spinner"
import { authRoutes } from "@/routes/auth-routes"
import { guestRoutes } from "@/routes/guest-routes"
import {
  AUTH_ROUTE_PATHS,
  POS_BASE_PATH,
  SETTINGS_BASE_PATH,
} from "@/routes/paths"
import { restaurantRoutes } from "@/routes/restaurant-routes"
import { settingsRoutes } from "@/routes/settings-routes"
import { AUTH_SESSION_EXPIRED_EVENT } from "@/services/core/client"
import { useAuthStore } from "@/stores/auth-store"
import { useUserStore } from "@/stores/user-store"

const HomePage = lazy(async () => {
  const { HomePage } = await import("@/pages/home/HomePage")
  return { default: HomePage }
})
const NotFoundPage = lazy(() => import("@/pages/not-found/NotFoundPage"))

const AUTHENTICATED_ROUTE_PREFIXES = [
  "/dashboard",
  SETTINGS_BASE_PATH,
  "/profile",
  "/restaurants",
  POS_BASE_PATH,
] as const

function requiresAuthenticatedSession(pathname: string): boolean {
  const path = pathname.toLowerCase()
  return AUTHENTICATED_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  )
}

function RouteLoadingFallback() {
  return (
    <output
      aria-label="Đang tải trang"
      className="flex min-h-screen items-center justify-center bg-background text-muted-foreground"
    >
      <Spinner className="size-5" />
    </output>
  )
}

function SessionUnavailableFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <main
      role="alert"
      className="flex min-h-screen items-center justify-center bg-background px-4 text-center"
    >
      <div className="max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-foreground">
          Không thể xác minh phiên đăng nhập
        </h1>
        <p className="text-sm text-muted-foreground">
          Máy chủ đang tạm thời không phản hồi. Vui lòng thử lại để tiếp tục.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Thử lại
        </button>
      </div>
    </main>
  )
}

function AuthSessionExpiredHandler() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const clearUser = useUserStore((state) => state.clear)

  useEffect(() => {
    const handleSessionExpired = () => {
      clearAuth()
      clearUser()

      if (!pathname.startsWith("/auth")) {
        navigate(AUTH_ROUTE_PATHS.login, { replace: true })
      }
    }

    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired)
    return () =>
      window.removeEventListener(
        AUTH_SESSION_EXPIRED_EVENT,
        handleSessionExpired
      )
  }, [clearAuth, clearUser, navigate, pathname])

  return null
}

function AuthSessionBootstrap({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const accessToken = useAuthStore((state) => state.accessToken)
  const sessionStatus = useAuthStore((state) => state.sessionStatus)
  const bootstrapSession = useAuthStore((state) => state.bootstrapSession)
  const clearUser = useUserStore((state) => state.clear)
  const fetchProfile = useUserStore((state) => state.fetchProfile)
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0)

  useEffect(() => {
    let isActive = true

    void bootstrapSession().then((status) => {
      if (!isActive) return

      if (status === "anonymous") clearUser()
    })

    return () => {
      isActive = false
    }
  }, [bootstrapAttempt, bootstrapSession, clearUser])

  useEffect(() => {
    if (!accessToken) return

    void fetchProfile().catch(() => {
      // The user store exposes the profile request error to interested UI.
    })
  }, [accessToken, fetchProfile])

  const requiresSession = requiresAuthenticatedSession(pathname)

  if (sessionStatus === "initializing" && requiresSession) {
    return <RouteLoadingFallback />
  }

  if (sessionStatus === "unavailable" && requiresSession) {
    return (
      <SessionUnavailableFallback
        onRetry={() => setBootstrapAttempt((attempt) => attempt + 1)}
      />
    )
  }

  return <RouteErrorBoundary pathname={pathname}>{children}</RouteErrorBoundary>
}

export function App() {
  return (
    <BrowserRouter>
      <AuthSessionExpiredHandler />
      <AuthSessionBootstrap>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            {authRoutes}
            {settingsRoutes}
            {restaurantRoutes}
            {guestRoutes}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AuthSessionBootstrap>
      <Toaster position="top-right" richColors />
    </BrowserRouter>
  )
}

export default App
