import { lazy } from "react"
import { Navigate, Route } from "react-router-dom"

import { RESTAURANT_ONBOARDING_ROUTE_PATH, WORKSPACE_PATH } from "./paths"

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"))
const RestaurantOnboardingPage = lazy(
  () => import("@/pages/restaurant-onboarding/RestaurantOnboardingPage")
)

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
  </>
)
