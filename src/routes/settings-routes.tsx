import { lazy } from "react"
import { Navigate, Route } from "react-router-dom"

import {
  ACCOUNT_SECTION_PATHS,
  SETTINGS_BASE_PATH,
  WORKSPACE_PATH,
} from "./paths"

const SettingsLayout = lazy(async () => {
  const module = await import("@/layouts/settings/SettingsLayout")
  return { default: module.SettingsLayout }
})
const ProfileSection = lazy(async () => {
  const module = await import("@/features/settings/account/ProfileSection")
  return { default: module.ProfileSection }
})
const NotificationSection = lazy(async () => {
  const module = await import("@/features/settings/account/NotificationSection")
  return { default: module.NotificationSection }
})
const SecuritySection = lazy(async () => {
  const module = await import("@/features/settings/account/SecuritySection")
  return { default: module.SecuritySection }
})
const ListRestaurantsSection = lazy(async () => {
  const module =
    await import("@/features/settings/manages/ListRestaurantsSection")
  return { default: module.ListRestaurantsSection }
})

const redirectToProfile = (
  <Navigate to={ACCOUNT_SECTION_PATHS.profile} replace />
)

export const settingsRoutes = (
  <>
    <Route path="/profile/*" element={redirectToProfile} />
    <Route path={SETTINGS_BASE_PATH} element={<SettingsLayout />}>
      <Route index element={redirectToProfile} />
      <Route
        path={ACCOUNT_SECTION_PATHS.profile}
        element={<ProfileSection />}
      />
      <Route
        path={ACCOUNT_SECTION_PATHS.notifications}
        element={<NotificationSection />}
      />
      <Route
        path={ACCOUNT_SECTION_PATHS.security}
        element={<SecuritySection />}
      />
      <Route path={WORKSPACE_PATH} element={<ListRestaurantsSection />} />
      <Route path="*" element={redirectToProfile} />
    </Route>
  </>
)
