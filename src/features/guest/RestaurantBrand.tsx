import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { getInitials } from "@/lib/avatar"
import type { PublicRestaurantDetail } from "@/types/domain/restaurant"

export function RestaurantLogo({
  restaurant,
  className = "size-8 sm:size-10",
}: {
  restaurant: PublicRestaurantDetail
  className?: string
}) {
  return (
    <Avatar className={className} aria-hidden="true">
      <AvatarImage src={restaurant.logo_url ?? undefined} alt="" />
      <AvatarFallback className="font-semibold text-foreground">
        {getInitials(restaurant.name)}
      </AvatarFallback>
    </Avatar>
  )
}

const reasons = {
  owner_closed: "Ngừng nhận đơn",
  suspended: "Tạm ngưng hoạt động",
  no_saleable_items: "Chưa có món đang bán",
  unpublished: "Thực đơn đã ẩn",
  table_inactive: "Bàn ngừng phục vụ",
  table_busy: "Bàn đang được sử dụng",
}

export function OrderingStatus({
  ordering,
}: {
  ordering: PublicRestaurantDetail["ordering"]
}) {
  return (
    <span
      role="status"
      className="inline-flex max-w-36 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2 py-1 text-xs font-medium text-foreground sm:max-w-none sm:text-sm"
    >
      <span
        aria-hidden="true"
        className={
          ordering.can_order
            ? "size-2 shrink-0 rounded-full bg-success"
            : "size-2 shrink-0 rounded-full bg-muted-foreground"
        }
      />
      {ordering.can_order
        ? "Đang nhận đơn"
        : ordering.reason
          ? reasons[ordering.reason]
          : "Ngừng nhận đơn"}
    </span>
  )
}
