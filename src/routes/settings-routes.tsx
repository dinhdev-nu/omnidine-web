import { lazy } from "react"
import { Navigate, Route } from "react-router-dom"

import {
  ACCOUNT_SECTION_PATHS,
  SETTINGS_BASE_PATH,
  WORKSPACE_PATH,
} from "./paths"

const SettingsLayout = lazy(() => import("@/layouts/settings/SettingsLayout"))
const AccountPage = lazy(() => import("@/pages/settings/AccountPage"))
const ChangePasswordForm = lazy(
  () => import("@/features/account/ChangePasswordForm")
)
const ListRestaurantsSection = lazy(async () => {
  const { ListRestaurantsSection } =
    await import("@/features/settings/manages/ListRestaurantsSection")
  return { default: ListRestaurantsSection }
})

const redirectToProfile = (
  <Navigate to={ACCOUNT_SECTION_PATHS.profile} replace />
)

export const settingsRoutes = (
  <>
    <Route path="/profile/*" element={redirectToProfile} />
    <Route path={SETTINGS_BASE_PATH} element={<SettingsLayout />}>
      <Route index element={redirectToProfile} />
      <Route path={ACCOUNT_SECTION_PATHS.profile} element={<AccountPage />} />
      <Route
        path={ACCOUNT_SECTION_PATHS.security}
        element={<ChangePasswordForm />}
      />
      <Route path={WORKSPACE_PATH} element={<ListRestaurantsSection />} />
      <Route path="*" element={redirectToProfile} />
    </Route>
  </>
)
