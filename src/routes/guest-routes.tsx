import { lazy } from "react"
import { Route } from "react-router-dom"

import { GUEST_RESTAURANTS_ROUTE_PATH, GUEST_TABLES_ROUTE_PATH } from "./paths"

const GuestRestaurantsPage = lazy(
  () => import("@/pages/guest/restaurants/GuestRestaurantsPage")
)
const GuestRestaurantDetailsPage = lazy(
  () => import("@/pages/guest/restaurants/GuestRestaurantDetailsPage")
)
const GuestMenuPage = lazy(() => import("@/pages/guest/ordering/GuestMenuPage"))
const GuestTableOrderingPage = lazy(
  () => import("@/pages/guest/ordering/GuestTableOrderingPage")
)

export const guestRoutes = (
  <>
    <Route path={GUEST_RESTAURANTS_ROUTE_PATH}>
      <Route index element={<GuestRestaurantsPage />} />
      <Route path=":slug" element={<GuestRestaurantDetailsPage />} />
      <Route path=":slug/menu" element={<GuestMenuPage />} />
    </Route>
    <Route
      path={`${GUEST_TABLES_ROUTE_PATH}/:qrCode`}
      element={<GuestTableOrderingPage />}
    />
  </>
)
