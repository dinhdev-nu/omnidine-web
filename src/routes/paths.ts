export const AUTH_ROUTE_PATHS = {
  register: "/auth/register",
  "verify-email": "/auth/verify-email",
  login: "/auth/login",
  "forgot-password": "/auth/forgot-password",
  "reset-password-verify": "/auth/reset-password/verify",
  "reset-password": "/auth/reset-password",
}

export const ADMIN_PATHS = {
  users: "/admin/users",
  restaurants: "/admin/restaurants",
}

export const SETTINGS_BASE_PATH = "/settings"
export const ACCOUNT_SECTION_PATHS = {
  profile: `${SETTINGS_BASE_PATH}/account/profile`,
  security: `${SETTINGS_BASE_PATH}/account/security`,
}
export const WORKSPACE_PATH = `${SETTINGS_BASE_PATH}/manage/restaurants`

export const RESTAURANT_ONBOARDING_ROUTE_PATH = "/restaurants/new"
export const POS_BASE_PATH = "/pos"
export const GUEST_RESTAURANTS_ROUTE_PATH = "/public/restaurants"

export const dashboardPath = (id: string) =>
  `/dashboard/${encodeURIComponent(id)}`
export const posPath = (slug: string) =>
  `${POS_BASE_PATH}/${encodeURIComponent(slug)}`

// Only carry order-list filters through checkout. History has its own query.
function orderSearch(params?: URLSearchParams, orderId?: string) {
  if (!params && !orderId) return ""
  const query = new URLSearchParams()
  if (params) {
    for (const key of ["status", "order_type", "table_id", "date", "page"]) {
      const value = params.get(key)
      if (value && !(key === "page" && value === "1")) query.set(key, value)
    }
  }
  if (orderId) query.set("orderId", orderId)
  return query.size ? "?" + query : ""
}

export const posOrdersPath = (slug: string, params?: URLSearchParams) =>
  posPath(slug) + "/orders" + orderSearch(params)
export const posOrderPath = (
  slug: string,
  orderId: string,
  params?: URLSearchParams
) => posOrdersPath(slug) + orderSearch(params, orderId)

export const posPaymentsPath = (slug: string) => posPath(slug) + "/payments"
export const posPaymentPath = (
  slug: string,
  orderId: string,
  params?: URLSearchParams
) =>
  posPaymentsPath(slug) +
  "/" +
  encodeURIComponent(orderId) +
  orderSearch(params)

export const publicRestaurantPath = (slug: string) =>
  GUEST_RESTAURANTS_ROUTE_PATH + "/" + encodeURIComponent(slug)
export const publicMenuPath = (slug: string) =>
  publicRestaurantPath(slug) + "/menu"

export const GUEST_TABLES_ROUTE_PATH = "/public/tables"
export const tableQrPath = (qrCode: string) =>
  `${GUEST_TABLES_ROUTE_PATH}/${encodeURIComponent(qrCode)}`
