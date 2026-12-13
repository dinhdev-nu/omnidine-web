import { NavLink, Outlet } from "react-router-dom"
import { SettingsHeader } from "@/layouts/settings/SettingsHeader"
import { ADMIN_PATHS } from "@/routes/paths"

export default function AdminLayout() {
  return (
    <div className="min-h-dvh bg-background pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-foreground">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-background focus:p-3"
      >
        Chuyển đến nội dung chính
      </a>
      <SettingsHeader />
      <main
        id="admin-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl scroll-mt-20 space-y-5 px-4 py-4 sm:px-6 sm:py-6"
      >
        <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b pb-3">
          <h1 className="text-xl font-semibold sm:text-2xl">
            Quản trị nền tảng
          </h1>
          <nav
            aria-label="Quản trị nền tảng"
            className="flex flex-wrap gap-1 text-sm font-medium"
          >
            {[
              [ADMIN_PATHS.users, "Tài khoản"],
              [ADMIN_PATHS.restaurants, "Nhà hàng"],
            ].map(([path, label]) => (
              <NavLink
                key={path}
                to={path}
                className="inline-flex min-h-11 items-center rounded-lg px-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-secondary aria-[current=page]:font-semibold"
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </header>
        <Outlet />
      </main>
    </div>
  )
}
