import { ChevronRight, CirclePlus, Shield, Store, User } from "lucide-react"
import { NavLink } from "react-router-dom"

import { cn } from "@/lib/utils"
import {
  ACCOUNT_SECTION_PATHS,
  RESTAURANT_ONBOARDING_ROUTE_PATH,
  WORKSPACE_PATH,
} from "@/routes/paths"

const sections = [
  {
    title: "Tài khoản",
    items: [
      { label: "Hồ sơ", icon: User, href: ACCOUNT_SECTION_PATHS.profile },
      { label: "Bảo mật", icon: Shield, href: ACCOUNT_SECTION_PATHS.security },
    ],
  },
  {
    title: "Quản lý",
    items: [
      { label: "Nhà hàng", icon: Store, href: WORKSPACE_PATH },
      {
        label: "Thêm nhà hàng",
        icon: CirclePlus,
        href: RESTAURANT_ONBOARDING_ROUTE_PATH,
      },
    ],
  },
]

export function SettingsSidebar() {
  return (
    <nav
      aria-label="Điều hướng cài đặt"
      className="space-y-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 lg:sticky lg:top-24 lg:space-y-4"
    >
      {sections.map(({ title, items }) => (
        <div
          key={title}
          className="space-y-2 not-first:border-t not-first:border-border/80 not-first:pt-3 lg:not-first:border-0 lg:not-first:pt-0"
        >
          <p className="px-3 text-xs font-bold tracking-[0.22em] text-muted-foreground uppercase lg:border-b lg:border-border/80 lg:pb-2">
            {title}
          </p>
          <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
            {items.map(({ label, icon: Icon, href }) => (
              <NavLink
                key={href}
                to={href}
                className={({ isActive }) =>
                  cn(
                    "group flex min-h-14 min-w-0 touch-manipulation flex-col items-center justify-center gap-1 rounded-xl p-2 text-center text-xs leading-tight font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none sm:min-h-11 sm:flex-row sm:justify-start sm:gap-2.5 sm:px-4 sm:text-left sm:text-sm",
                    isActive
                      ? "bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                  )
                }
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {label}
                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto hidden size-4 opacity-0 transition-opacity group-hover:opacity-100 group-aria-[current=page]:opacity-100 motion-reduce:transition-none lg:block"
                />
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}
