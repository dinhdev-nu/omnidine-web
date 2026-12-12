import type { PropsWithChildren } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, Monitor, Store, Utensils } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SettingsHeader } from "@/layouts/settings/SettingsHeader"
import { WORKSPACE_PATH, posPath } from "@/routes/paths"
import type { Restaurant } from "@/features/restaurants/restaurant.types"

export function DashboardLayout({
  restaurant,
  children,
}: PropsWithChildren<{ restaurant: Restaurant | null }>) {
  const workspace = restaurant?.deleted_at
    ? WORKSPACE_PATH + "?view=archived"
    : WORKSPACE_PATH
  return (
    <div className="min-h-dvh bg-background pb-[env(safe-area-inset-bottom)]">
      <a
        href="#dashboard-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-background focus:p-3"
      >
        Chuyển đến nội dung chính
      </a>
      <SettingsHeader />
      <div className="mx-auto grid w-full max-w-[1360px] items-start gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6 lg:px-8">
        <aside className="min-w-0 space-y-3 lg:sticky lg:top-20">
          <Button asChild variant="ghost" className="justify-start px-2">
            <Link to={workspace}>
              <ArrowLeft />
              Về danh sách nhà hàng
            </Link>
          </Button>
          {restaurant && (
            <section
              aria-label="Nhà hàng đang quản lý"
              className="space-y-4 rounded-2xl border bg-card p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                {restaurant.logo_url ? (
                  <img
                    className="size-11 shrink-0 rounded-xl border object-cover"
                    src={restaurant.logo_url}
                    alt=""
                  />
                ) : (
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <Store className="size-5" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-semibold">{restaurant.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {restaurant.slug}
                  </p>
                </div>
              </div>
              {!restaurant.deleted_at && (
                <nav
                  aria-label="Vận hành nhà hàng"
                  className="flex flex-wrap gap-2 lg:flex-col"
                >
                  <Button asChild className="grow">
                    <Link to={posPath(restaurant.slug)}>
                      <Monitor /> Mở POS
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="grow">
                    <Link to={posPath(restaurant.slug) + "/menu"}>
                      <Utensils /> Quản lý thực đơn
                    </Link>
                  </Button>
                </nav>
              )}
            </section>
          )}
        </aside>
        <main
          id="dashboard-main-content"
          tabIndex={-1}
          className="min-w-0 space-y-5"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
