import { type Ref } from "react"
import { Link } from "react-router-dom"
import { ArrowLeftRight, Menu, Settings, Store } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SessionMenu } from "@/features/auth/SessionMenu"
import type { PosInitData } from "@/features/pos/pos.types"
import { ShareMenu } from "@/features/restaurants/components/ShareMenu"
import { dashboardPath, WORKSPACE_PATH } from "@/routes/paths"

interface HeaderProps {
  data: PosInitData
  onToggleSidebar: () => void
  menuButtonRef: Ref<HTMLButtonElement>
}

const reasons = {
  owner_closed: "Đã tắt nhận đơn",
  suspended: "Tạm ngưng hoạt động",
  no_saleable_items: "Chưa có món đang bán",
}

export default function PosHeader({
  data,
  onToggleSidebar,
  menuButtonRef,
}: HeaderProps) {
  const { restaurant, receiving, capabilities, role } = data
  const status = receiving.can_order
    ? "Đang nhận đơn"
    : receiving.reason
      ? reasons[receiving.reason]
      : "Chưa nhận đơn"
  return (
    <header className="relative z-[1100] shrink-0 border-b border-border bg-card pt-[env(safe-area-inset-top)]">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 p-2 sm:px-4 lg:flex-nowrap">
        <Button
          ref={menuButtonRef}
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 lg:hidden"
          onClick={onToggleSidebar}
          aria-label="Mở menu điều hướng"
          aria-controls="pos-mobile-navigation"
        >
          <Menu />
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {restaurant.logo_url ? (
            <img
              src={restaurant.logo_url}
              width="32"
              height="32"
              alt=""
              className="hidden size-8 shrink-0 rounded-lg object-cover sm:block"
            />
          ) : (
            <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:flex">
              <Store className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h1
              className="truncate text-base font-semibold text-foreground lg:text-lg"
              title={restaurant.name}
            >
              {restaurant.name}
            </h1>
            <p className="text-xs text-muted-foreground">
              {role === "owner" ? "Chủ nhà hàng" : "Nhân viên"}
            </p>
          </div>
        </div>
        <div className="order-last flex w-full min-w-0 items-center justify-between gap-2 border-t border-border pt-1 lg:order-none lg:w-auto lg:border-0 lg:pt-0">
          <span
            className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground"
            role="status"
          >
            <span
              className={
                receiving.can_order
                  ? "size-2 shrink-0 rounded-full bg-success"
                  : "size-2 shrink-0 rounded-full bg-muted-foreground"
              }
              aria-hidden="true"
            />
            {status}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {restaurant.is_published && <ShareMenu restaurant={restaurant} />}
            {capabilities.includes("manage_restaurant") && (
              <Button asChild variant="outline" size="icon">
                <Link
                  to={dashboardPath(restaurant.id)}
                  title="Cài đặt nhà hàng"
                  aria-label="Cài đặt nhà hàng"
                >
                  <Settings />
                </Link>
              </Button>
            )}
          </div>
        </div>
        <Button asChild variant="outline" className="shrink-0 px-3">
          <Link
            to={WORKSPACE_PATH}
            aria-label="Đổi nhà hàng"
            title="Đổi nhà hàng"
          >
            <ArrowLeftRight />
            <span className="hidden sm:inline">Đổi nhà hàng</span>
          </Link>
        </Button>
        <SessionMenu />
      </div>
    </header>
  )
}
