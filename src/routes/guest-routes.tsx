import { lazy } from "react"
import { Route } from "react-router-dom"

import { GUEST_RESTAURANTS_ROUTE_PATH, GUEST_TABLES_ROUTE_PATH } from "./paths"

const GuestRestaurantDetailsPage = lazy(
  () => import("@/pages/guest/restaurants/GuestRestaurantDetailsPage")
)
const GuestMenuPage = lazy(() => import("@/pages/guest/ordering/GuestMenuPage"))
const GuestTableOrderingPage = lazy(
  () => import("@/pages/guest/ordering/GuestTableOrderingPage")
)

export const guestRoutes = (
  <>
    <Route path={`${GUEST_RESTAURANTS_ROUTE_PATH}/:slug`}>
      <Route index element={<GuestRestaurantDetailsPage />} />
      <Route path="menu" element={<GuestMenuPage />} />
    </Route>
    <Route
      path={`${GUEST_TABLES_ROUTE_PATH}/:qrCode`}
      element={<GuestTableOrderingPage />}
    />
  </>
)
