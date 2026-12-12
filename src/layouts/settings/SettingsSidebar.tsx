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
        label: "Tạo nhà hàng",
        icon: CirclePlus,
        href: RESTAURANT_ONBOARDING_ROUTE_PATH,
      },
    ],
  },
]

export function SettingsSidebar({ workspace }: { workspace: boolean }) {
  return (
    <nav
      aria-label="Điều hướng cài đặt"
      className={cn(
        "grid gap-1 rounded-2xl bg-card p-1 ring-1 ring-foreground/10 lg:sticky lg:top-24 lg:block lg:space-y-4 lg:p-3",
        workspace ? "grid-cols-3" : "grid-cols-4"
      )}
    >
      {sections.map(({ title, items }) => (
        <div key={title} className="contents lg:block lg:space-y-2">
          <p className="hidden border-b border-border/80 px-3 pb-2 text-xs font-bold tracking-[0.22em] text-muted-foreground uppercase lg:block">
            {title}
          </p>
          <div className="contents lg:grid lg:gap-1">
            {items.map(({ label, icon: Icon, href }) => {
              if (workspace && href === RESTAURANT_ONBOARDING_ROUTE_PATH)
                return null
              return (
                <NavLink
                  key={href}
                  to={href}
                  className={({ isActive }) =>
                    cn(
                      "group flex min-h-11 min-w-0 touch-manipulation flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-xs leading-tight font-medium transition-colors focus-visible:outline-2 focus-visible:outline-foreground motion-reduce:transition-none sm:flex-row sm:gap-2.5 sm:px-3 sm:text-sm lg:justify-start lg:px-4 lg:text-left",
                      isActive
                        ? "bg-secondary text-foreground ring-1 ring-foreground ring-inset"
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
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}
