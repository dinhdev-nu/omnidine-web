import { lazy } from "react"
import { Route } from "react-router-dom"
import { RequireAdmin } from "./guards/RequireAdmin"
import { ADMIN_PATHS } from "./paths"

const AdminLayout = lazy(() => import("@/layouts/admin/AdminLayout"))
const UserList = lazy(() =>
  import("@/features/admin/UserList").then(({ UserList }) => ({
    default: UserList,
  }))
)
const RestaurantList = lazy(() =>
  import("@/features/admin/RestaurantList").then(({ RestaurantList }) => ({
    default: RestaurantList,
  }))
)

export const adminRoutes = (
  <Route element={<RequireAdmin />}>
    <Route element={<AdminLayout />}>
      <Route path={ADMIN_PATHS.users} element={<UserList />} />
      <Route path={ADMIN_PATHS.restaurants} element={<RestaurantList />} />
    </Route>
  </Route>
)
