import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowLeftRight, Settings, Store } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SessionMenu } from "@/features/auth/SessionMenu"
import { usePosContext } from "@/features/pos/contexts/usePosContext"
import { ShareMenu } from "@/features/restaurants/components/ShareMenu"
import { dashboardPath, WORKSPACE_PATH, posOrdersPath } from "@/routes/paths"

const reasons = {
  owner_closed: "Đã tắt nhận đơn",
  suspended: "Tạm ngưng hoạt động",
  no_saleable_items: "Chưa có món đang bán",
}

export default function PosHeader({ navigation }: { navigation: ReactNode }) {
  const { data, receivingAction, queue } = usePosContext()
  const pending = queue.data?.pagination.total ?? 0
  const { restaurant, receiving, role } = data
  const toggleLabel = restaurant.accepts_orders
    ? "Tắt nhận đơn"
    : "Bật nhận đơn"
  const status = receiving.can_order
    ? "Đang nhận đơn"
    : receiving.reason
      ? reasons[receiving.reason]
      : "Chưa nhận đơn"
  return (
    <header className="relative z-[1100] shrink-0 border-b border-border bg-card pt-[env(safe-area-inset-top)]">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 p-2 sm:flex-nowrap sm:px-4">
        {navigation}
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
        {(pending > 0 || queue.error) && (
          <Button
            asChild
            size="sm"
            variant="outline"
            className="shrink-0 px-2 text-xs"
          >
            <Link
              to={posOrdersPath(restaurant.slug) + "?status=pending"}
              aria-label={
                queue.error
                  ? "Chưa cập nhật được đơn QR"
                  : pending + " đơn QR chờ xác nhận"
              }
            >
              {queue.error ? "Kiểm tra QR" : "QR chờ (" + pending + ")"}
            </Link>
          </Button>
        )}
        <div className="order-last flex w-full min-w-0 items-center justify-between gap-2 border-t border-border pt-1 sm:order-none sm:w-auto sm:border-0 sm:pt-0">
          <span
            className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground sm:max-w-28 lg:max-w-none lg:text-sm"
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
            {receivingAction && (
              <Button
                type="button"
                size="sm"
                variant={restaurant.accepts_orders ? "outline" : "default"}
                disabled={receivingAction.blocked}
                aria-busy={receivingAction.saving}
                onClick={receivingAction.toggle}
              >
                {toggleLabel}
                {receivingAction.seconds > 0 &&
                  " (" + receivingAction.seconds + "s)"}
              </Button>
            )}
            {restaurant.is_published && (
              <ShareMenu restaurant={restaurant} pos />
            )}
            {receivingAction && (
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
            <span className="hidden lg:inline">Đổi nhà hàng</span>
          </Link>
        </Button>
        <SessionMenu pos />
      </div>
    </header>
  )
}
