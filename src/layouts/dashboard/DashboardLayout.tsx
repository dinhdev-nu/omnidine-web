import { useEffect, type PropsWithChildren } from "react"
import { Link, useLocation, useSearchParams } from "react-router-dom"
import { ArrowLeft, Monitor, Moon, Sun, Utensils } from "lucide-react"
import { useTheme } from "@/components/theme-context"
import { Button } from "@/components/ui/button"
import { SessionMenu } from "@/features/auth/SessionMenu"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { useDesktop } from "@/hooks/useDesktop"
import { WORKSPACE_PATH, posPath } from "@/routes/paths"
import { DashboardDrawer, DashboardSidebar } from "./DashboardNavigation"
import "./analysis-reporting.css"

export function DashboardLayout({
  restaurant,
  view,
  children,
}: PropsWithChildren<{ restaurant: Restaurant | null; view?: string }>) {
  const desktop = useDesktop()
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  const archived = !!restaurant?.deleted_at
  const workspace = archived
    ? WORKSPACE_PATH + "?view=archived"
    : WORKSPACE_PATH
  const { hash } = useLocation()
  const [params] = useSearchParams()
  const detail = params.get("paymentId") ?? params.get("orderId")
  const restaurantId = restaurant?.id

  useEffect(() => {
    if (view) {
      window.scrollTo(0, 0)
      return
    }
    if (!restaurantId || !hash.startsWith("#restaurant-")) return
    const target = document.getElementById(hash.slice(1))
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: "start" })
  }, [hash, restaurantId, view, detail])

  return (
    <div className="analysis-reporting flex min-h-dvh bg-background text-foreground">
      <a
        href="#dashboard-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-background focus:p-3"
      >
        Chuyển đến nội dung chính
      </a>
      {restaurant && desktop && (
        <DashboardSidebar view={view} restaurant={restaurant} />
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-2 border-b bg-background/90 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-sm sm:px-6">
          {restaurant && !desktop && (
            <DashboardDrawer view={view} restaurant={restaurant} />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-base leading-tight font-semibold sm:text-xl">
              {archived
                ? "Nhà hàng đã lưu trữ"
                : view
                  ? "Báo cáo và lịch sử"
                  : "Cài đặt nhà hàng"}
            </h1>
            {!desktop && restaurant && (
              <p
                title={restaurant.name}
                className="truncate text-sm text-muted-foreground"
              >
                {restaurant.name}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setTheme(dark ? "light" : "dark")}
            aria-label={
              dark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
            }
          >
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
          <SessionMenu />
        </header>

        <main
          id="dashboard-main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl scroll-mt-24 space-y-5 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6"
        >
          <nav
            aria-label="Vận hành nhà hàng"
            className="flex flex-wrap items-center gap-2"
          >
            <Button asChild variant="ghost" className="mr-auto px-2">
              <Link
                to={workspace}
                aria-label="Về danh sách nhà hàng"
                title="Về danh sách nhà hàng"
              >
                <ArrowLeft />
                <span className="sm:hidden">Danh sách</span>
                <span className="hidden sm:inline">Về danh sách nhà hàng</span>
              </Link>
            </Button>
            {restaurant && !archived && (
              <>
                <Button asChild variant="outline" className="min-w-11">
                  <Link
                    to={posPath(restaurant.slug) + "/menu"}
                    aria-label="Quản lý thực đơn"
                    title="Quản lý thực đơn"
                  >
                    <Utensils />
                    <span className="hidden sm:inline">Quản lý thực đơn</span>
                  </Link>
                </Button>
                <Button asChild>
                  <Link to={posPath(restaurant.slug)}>
                    <Monitor /> Mở POS
                  </Link>
                </Button>
              </>
            )}
          </nav>
          {children}
        </main>
      </div>
    </div>
  )
}
