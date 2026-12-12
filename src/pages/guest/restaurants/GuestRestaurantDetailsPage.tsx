import { useCallback } from "react"
import { Clock3, MapPin, Phone, Share2, Utensils } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SessionMenu } from "@/features/auth/SessionMenu"
import { getPublicRestaurant } from "@/features/guest/guest.api"
import { PublicLoadState } from "@/features/guest/PublicLoadState"
import {
  OrderingStatus,
  RestaurantLogo,
} from "@/features/guest/RestaurantBrand"
import { useResource } from "@/hooks/useResource"
import { GUEST_RESTAURANTS_ROUTE_PATH } from "@/routes/paths"

const days = [
  "Chủ nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
]

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    toast.success("Đã sao chép liên kết nhà hàng.")
  } catch {
    toast.error("Hãy sao chép liên kết trên thanh địa chỉ.")
  }
}

export default function GuestRestaurantDetailsPage() {
  const { slug = "" } = useParams()
  const load = useCallback(
    (signal: AbortSignal) => getPublicRestaurant(slug, signal),
    [slug]
  )
  const resource = useResource(load, false, "public")
  const restaurant = resource.data
  if (!restaurant)
    return <PublicLoadState label="thông tin nhà hàng" resource={resource} />

  const {
    name,
    address,
    city,
    phone,
    description,
    operating_hours: hours,
  } = restaurant
  return (
    <div className="min-h-dvh bg-background px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-foreground sm:px-6">
      <header className="mx-auto mb-4 flex max-w-7xl flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-2 shadow-sm sm:p-3">
        <Button asChild>
          <Link
            to={`${GUEST_RESTAURANTS_ROUTE_PATH}/${encodeURIComponent(restaurant.slug)}/menu`}
          >
            <Utensils aria-hidden="true" /> Xem thực đơn
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={copyLink}
            aria-label="Chia sẻ"
          >
            <Share2 aria-hidden="true" />
            <span className="hidden sm:inline">Chia sẻ</span>
          </Button>
          <SessionMenu showName />
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <Card className="min-w-0 rounded-2xl lg:col-span-5">
          <CardContent className="space-y-4 wrap-anywhere">
            <div className="flex items-center gap-3">
              <RestaurantLogo
                restaurant={restaurant}
                className="size-14 sm:size-16"
              />
              <div className="min-w-0 space-y-2">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                  {name}
                </h1>
                <OrderingStatus ordering={restaurant.ordering} />
              </div>
            </div>
            {description && (
              <p className="leading-relaxed whitespace-pre-line">
                {description}
              </p>
            )}
            <div className="space-y-2 border-t pt-4">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {address}, {city}
                </span>
              </p>
              {phone && (
                <a
                  href={`tel:${phone.replace(/\s+/g, "")}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  {phone}
                </a>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-2xl lg:col-span-7">
          <CardHeader>
            <CardTitle>
              <h2 className="flex items-center gap-2">
                <Clock3 className="size-4" aria-hidden="true" /> Giờ mở cửa
              </h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {hours?.length ? (
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[1, 2, 3, 4, 5, 6, 0].map((day) => {
                  const slot = hours.find((item) => item.day === day)
                  if (!slot) return null
                  return (
                    <div
                      key={day}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
                    >
                      <dt>{days[day]}</dt>
                      <dd className="font-medium tabular-nums">
                        {slot.is_closed
                          ? "Đóng cửa"
                          : `${slot.open_time} – ${slot.close_time}`}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            ) : (
              <p>Chưa cập nhật giờ hoạt động.</p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
