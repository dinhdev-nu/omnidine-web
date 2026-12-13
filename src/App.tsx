import { lazy, Suspense } from "react"
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom"

import {
  RouteErrorBoundary,
  RouteLoadError,
} from "@/components/navigation/RouteLoadError"
import { Toaster } from "@/components/ui/sonner"
import { Spinner } from "@/components/ui/spinner"
import { SessionBootstrap } from "@/features/auth/SessionBootstrap"
import { adminRoutes } from "@/routes/admin-routes"
import { authRoutes } from "@/routes/auth-routes"
import { RequireSession, SignedOutOnly } from "@/routes/guards/RequireSession"
import { guestRoutes } from "@/routes/guest-routes"
import { posRoutes } from "@/routes/pos-routes"
import { restaurantRoutes } from "@/routes/restaurant-routes"
import { settingsRoutes } from "@/routes/settings-routes"

const HomePage = lazy(() =>
  import("@/pages/home/HomePage").then(({ HomePage }) => ({
    default: HomePage,
  }))
)
const NotFoundPage = lazy(() => import("@/pages/not-found/NotFoundPage"))

function AppRoutes() {
  const { pathname } = useLocation()
  return (
    <RouteErrorBoundary resetKey={pathname} fallback={<RouteLoadError />}>
      <Suspense
        fallback={
          <output
            aria-label="Đang tải trang"
            className="flex min-h-dvh items-center justify-center text-muted-foreground"
          >
            <Spinner className="size-5" />
          </output>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          {guestRoutes}
          <Route element={<SessionBootstrap />}>
            <Route element={<SignedOutOnly />}>{authRoutes}</Route>
            <Route element={<RequireSession />}>
              {adminRoutes}
              {settingsRoutes}
              {restaurantRoutes}
              {posRoutes}
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster position="top-right" richColors />
    </BrowserRouter>
  )
}
