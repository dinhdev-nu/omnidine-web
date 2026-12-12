import { Link } from "react-router-dom"
import { SessionMenu } from "@/features/auth/SessionMenu"
import { GUEST_RESTAURANTS_ROUTE_PATH } from "@/routes/paths"
import type { PublicRestaurantDetail } from "@/types/domain/restaurant"
import { RestaurantLogo, OrderingStatus } from "../../RestaurantBrand"

export default function Header({
  restaurant,
  ordering = restaurant.ordering,
  tableNumber,
}: {
  restaurant: PublicRestaurantDetail
  ordering?: PublicRestaurantDetail["ordering"]
  tableNumber?: string
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-[1100] border-b border-border bg-background pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 pr-[calc(0.5rem+env(safe-area-inset-right))] pl-[calc(0.5rem+env(safe-area-inset-left))] sm:gap-4 sm:px-4">
        <Link
          to={`${GUEST_RESTAURANTS_ROUTE_PATH}/${encodeURIComponent(restaurant.slug)}`}
          className="mr-auto flex min-h-11 min-w-0 items-center gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:gap-3"
          aria-label={`Mở trang chi tiết ${restaurant.name}`}
          title={restaurant.name}
        >
          <RestaurantLogo restaurant={restaurant} />
          <span className="min-w-0 text-sm font-semibold sm:text-base lg:text-lg">
            <span className="block truncate">{restaurant.name}</span>
            {tableNumber && (
              <span
                className="block truncate text-xs font-medium"
                title={tableNumber}
              >
                Bàn {tableNumber}
              </span>
            )}
          </span>
        </Link>
        <OrderingStatus ordering={ordering} />
        <div className="shrink-0">
          <SessionMenu pos showName />
        </div>
      </div>
    </header>
  )
}
