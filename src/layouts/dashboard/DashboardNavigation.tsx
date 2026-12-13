import { useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { Dialog } from "radix-ui"
import {
  Archive,
  ChartNoAxesCombined,
  ClipboardList,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Clock,
  Menu,
  ReceiptText,
  SlidersHorizontal,
  Store,
  X,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { dashboardPath } from "@/routes/paths"
import { cn } from "@/lib/utils"

interface DashboardProps {
  restaurant: Restaurant
  view?: string
}

interface NavigationProps extends DashboardProps {
  collapsed?: boolean
  onSelect?: (id: string) => void
}

const sections = [
  {
    id: "restaurant-channels",
    label: "Vận hành",
    icon: SlidersHorizontal,
    activeOnly: true,
  },
  { id: "restaurant-profile", label: "Hồ sơ nhà hàng", icon: Store },
  { id: "restaurant-rates", label: "Thuế và phí dịch vụ", icon: ReceiptText },
  { id: "restaurant-hours", label: "Giờ hoạt động", icon: Clock },
  {
    id: "restaurant-archive",
    label: "Lưu trữ",
    icon: Archive,
    activeOnly: true,
  },
]

const historyLinks = [
  { id: "reports", label: "Báo cáo ngày", icon: ChartNoAxesCombined },
  { id: "orders", label: "Lịch sử đơn hàng", icon: ClipboardList },
  { id: "payments", label: "Lịch sử thanh toán", icon: Wallet },
]

function Navigation({
  restaurant,
  view,
  collapsed,
  onSelect,
}: NavigationProps) {
  const { hash } = useLocation()
  const links = sections.filter(
    ({ activeOnly }) => !activeOnly || !restaurant.deleted_at
  )
  const current =
    view ?? (links.find(({ id }) => "#" + id === hash) ?? links[0]).id
  const base = dashboardPath(restaurant.id)

  return (
    <>
      <div
        className={cn(
          "flex min-h-16 items-center gap-3 border-b border-sidebar-border px-3",
          onSelect && "pr-14"
        )}
      >
        <Avatar
          className="size-11 rounded-lg after:rounded-lg"
          title={restaurant.name}
        >
          <AvatarImage
            src={restaurant.logo_url ?? undefined}
            alt=""
            className="rounded-lg"
          />
          <AvatarFallback className="rounded-lg bg-background text-accent">
            <Store aria-hidden="true" className="size-5" />
          </AvatarFallback>
        </Avatar>
        <div className={collapsed ? "sr-only" : "min-w-0"}>
          <p className="truncate font-semibold" title={restaurant.name}>
            {restaurant.name}
          </p>
          <p
            className="truncate text-sm text-muted-foreground"
            title={restaurant.slug}
          >
            {restaurant.slug}
          </p>
        </div>
      </div>
      <nav
        aria-label="Các mục bảng điều khiển"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4"
      >
        {[...links, ...historyLinks].map(({ id, label, icon: Icon }) => {
          const section = id.startsWith("restaurant-")
          return (
            <Link
              key={id}
              to={base + (section ? "#" : "?view=") + id}
              replace={!view && section}
              aria-current={id === current ? "location" : undefined}
              title={collapsed ? label : undefined}
              onClick={() =>
                onSelect?.(section ? id : "dashboard-main-content")
              }
              className={cn(
                "relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                collapsed && "justify-center",
                id === "reports" && "mt-5",
                id === current
                  ? "bg-sidebar-accent/40 font-semibold text-sidebar-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              {id === current && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 h-6 w-1 rounded-r-full bg-accent"
                />
              )}
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  id === current && "text-accent"
                )}
                aria-hidden="true"
              />
              <span className={collapsed ? "sr-only" : "truncate"}>
                {label}
              </span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}

export function DashboardSidebar({ restaurant, view }: DashboardProps) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <aside
      className={cn(
        "sticky top-0 flex h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-sidebar-foreground transition-[width] duration-200 motion-reduce:transition-none",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      <Navigation restaurant={restaurant} view={view} collapsed={collapsed} />
      <div className="border-t border-sidebar-border p-3">
        <Button
          type="button"
          variant="ghost"
          className="w-full text-muted-foreground"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <ChevronRight />
          ) : (
            <>
              <ChevronLeft /> Thu gọn
            </>
          )}
        </Button>
      </div>
    </aside>
  )
}

export function DashboardDrawer({ restaurant, view }: DashboardProps) {
  const [open, setOpen] = useState(false)
  const destination = useRef<string | null>(null)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Mở menu bảng điều khiển"
        >
          <Menu className="size-5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!destination.current) return
            const target = document.getElementById(destination.current)
            destination.current = null
            if (target) {
              event.preventDefault()
              target.focus({ preventScroll: true })
            }
          }}
          className="analysis-reporting fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(20rem,calc(100vw-1rem))] flex-col border-r border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-sidebar-foreground shadow-xl duration-200 outline-none motion-reduce:animate-none data-open:animate-in data-open:slide-in-from-left"
        >
          <Dialog.Title className="sr-only">
            Điều hướng bảng điều khiển
          </Dialog.Title>
          <Dialog.Close asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-[calc(.625rem+env(safe-area-inset-top))] right-2"
              aria-label="Đóng menu bảng điều khiển"
            >
              <X className="size-5" />
            </Button>
          </Dialog.Close>
          <Navigation
            view={view}
            restaurant={restaurant}
            onSelect={(id) => {
              destination.current = id
              setOpen(false)
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
