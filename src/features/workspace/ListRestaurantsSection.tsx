import { Link } from "react-router-dom"
import { MapPin, Settings, Store } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ShareMenu } from "@/features/restaurants/components/ShareMenu"
import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { getInitials } from "@/lib/avatar"
import { dashboardPath, posPath } from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"
import type { Workspace } from "./workspace.types"

export function ListRestaurantsSection({
  entries,
}: {
  entries: (Workspace | Restaurant)[]
}) {
  const viewerId = useSessionStore((session) => session.user?.id)

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4 xl:gap-5">
      {entries.map((entry) => {
        const restaurant = "restaurant" in entry ? entry.restaurant : entry
        const owner =
          "role" in entry ? entry.role === "owner" : entry.owner_id === viewerId
        return (
          <RestaurantCard
            key={restaurant.id}
            restaurant={restaurant}
            owner={owner}
          />
        )
      })}
    </div>
  )
}

function RestaurantCard({
  restaurant,
  owner,
}: {
  restaurant: Restaurant
  owner: boolean
}) {
  const archived = restaurant.deleted_at !== null
  const suspended = restaurant.platform_status === "suspended"

  return (
    <article aria-label={restaurant.name} className="@container min-w-0">
      <Card className="h-full">
        <CardContent className="flex h-full min-w-0 flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center gap-3">
              <Avatar className="size-12" aria-hidden="true">
                <AvatarImage src={restaurant.logo_url ?? undefined} alt="" />
                <AvatarFallback className="font-semibold">
                  {getInitials(restaurant.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="font-semibold wrap-anywhere">
                  {restaurant.name}
                </h2>
                <p className="wrap-anywhere text-muted-foreground">
                  {restaurant.slug}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">
                {owner ? "Chủ nhà hàng" : "Nhân viên"}
              </Badge>
              {archived ? (
                <Badge variant="outline">Đã lưu trữ</Badge>
              ) : (
                <>
                  <Badge variant="outline">
                    {restaurant.is_published ? "Công khai" : "Chưa công khai"}
                  </Badge>
                  <Badge variant="outline">
                    {restaurant.accepts_orders
                      ? "Đã bật nhận đơn"
                      : "Đã tắt nhận đơn"}
                  </Badge>
                </>
              )}
            </div>
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="wrap-anywhere">
                {restaurant.address}, {restaurant.city}
              </span>
            </p>
            {suspended && !archived && (
              <p>Nhà hàng đang bị tạm ngưng. Chỉ có thể xử lý các đơn đã mở.</p>
            )}
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-4 @2xl:mt-0 @2xl:shrink-0 @2xl:border-0 @2xl:pt-0">
            {!archived && (
              <Button
                asChild
                variant="outline"
                className="flex-1 @2xl:flex-none"
              >
                <Link to={posPath(restaurant.slug)}>
                  <Store /> Mở POS
                </Link>
              </Button>
            )}
            {owner && (
              <Button
                asChild
                variant="outline"
                className="flex-1 @2xl:flex-none"
              >
                <Link to={dashboardPath(restaurant.id)}>
                  <Settings /> {archived ? "Xem chi tiết" : "Quản lý"}
                </Link>
              </Button>
            )}
            {!archived && restaurant.is_published && (
              <ShareMenu restaurant={restaurant} />
            )}
          </div>
        </CardContent>
      </Card>
    </article>
  )
}
