import { Bell, Shield, User } from "lucide-react"
import { ACCOUNT_SECTION_PATHS } from "@/routes/paths"

export const ACCOUNT_NAV_ITEMS = [
  {
    id: "profile",
    label: "Hồ sơ",
    icon: User,
    href: ACCOUNT_SECTION_PATHS.profile,
  },
  {
    id: "notifications",
    label: "Thông báo",
    icon: Bell,
    href: ACCOUNT_SECTION_PATHS.notifications,
  },
  {
    id: "security",
    label: "Bảo mật",
    icon: Shield,
    href: ACCOUNT_SECTION_PATHS.security,
  },
]

export function findActiveAccountNavItem(pathname: string) {
  const normalizedPath =
    pathname.endsWith("/") && pathname.length > 1
      ? pathname.slice(0, -1)
      : pathname

  return ACCOUNT_NAV_ITEMS.find((item) => item.href === normalizedPath) ?? null
}
