import { lazy } from "react"
import { Navigate, Route } from "react-router-dom"

import {
  POS_BASE_PATH,
  RESTAURANT_ONBOARDING_ROUTE_PATH,
  WORKSPACE_PATH,
} from "./paths"

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"))
const RestaurantOnboardingPage = lazy(
  () => import("@/pages/restaurant-onboarding/RestaurantOnboardingPage")
)
const PosPage = lazy(() => import("@/pages/pos/PosPage"))

export const restaurantRoutes = (
  <>
    <Route
      path="/restaurants"
      element={<Navigate to={WORKSPACE_PATH} replace />}
    />
    <Route
      path={RESTAURANT_ONBOARDING_ROUTE_PATH}
      element={<RestaurantOnboardingPage />}
    />
    <Route path="/dashboard/:id" element={<DashboardPage />} />
    <Route
      path={POS_BASE_PATH}
      element={<Navigate to={WORKSPACE_PATH} replace />}
    />
    <Route path={`${POS_BASE_PATH}/:slug/*`} element={<PosPage />} />
  </>
)
