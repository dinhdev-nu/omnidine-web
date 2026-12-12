import { useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { DashboardLayout } from "@/layouts/dashboard/DashboardLayout"
import {
  ArchiveRestaurant,
  RestaurantChannels,
} from "@/features/restaurants/RestaurantChannels"
import { RestaurantSettings } from "@/features/restaurants/RestaurantSettings"
import { useRestaurant } from "@/features/restaurants/useRestaurant"

export default function DashboardPage() {
  const { id = "" } = useParams()
  if (!/^[a-f\d]{24}$/i.test(id))
    return (
      <DashboardLayout restaurant={null}>
        <p role="alert">Không tìm thấy nhà hàng.</p>
      </DashboardLayout>
    )
  return <RestaurantDashboard key={id} id={id} />
}

function RestaurantDashboard({ id }: { id: string }) {
  const {
    restaurant,
    error,
    loading,
    refresh,
    retryIn,
    action,
    seconds,
    message,
    blocked,
    publish,
    receive,
    archive,
    save,
  } = useRestaurant(id)
  const archived = !!restaurant?.deleted_at
  const inaccessible =
    error?.status === 403 || error?.status === 404 || error?.status === 400
  return (
    <DashboardLayout restaurant={restaurant}>
      {error && (
        <div
          role="alert"
          className="space-y-3 rounded-xl border bg-card p-5 text-sm"
        >
          <p>
            {error.status === 403
              ? "Bạn không có quyền quản lý nhà hàng này."
              : inaccessible
                ? "Không tìm thấy nhà hàng hoặc bạn không còn quyền truy cập."
                : restaurant
                  ? "Không thể cập nhật dữ liệu mới nhất. Hãy tải lại trước khi tiếp tục."
                  : "Không thể tải thông tin nhà hàng."}
          </p>
          {!inaccessible && (
            <Button
              type="button"
              variant="outline"
              disabled={loading || !!retryIn}
              onClick={() => void refresh()}
            >
              {retryIn ? `Thử lại sau ${retryIn}s` : "Thử lại"}
            </Button>
          )}
        </div>
      )}
      {!restaurant && loading && (
        <output className="flex items-center justify-center gap-2 py-14 text-sm">
          <Spinner />
          Đang tải thông tin nhà hàng…
        </output>
      )}
      {restaurant && (
        <>
          <header>
            <h1 className="text-xl font-semibold">
              {archived ? "Nhà hàng đã lưu trữ" : "Cài đặt nhà hàng"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {archived
                ? "Thông tin chỉ đọc. Nhà hàng không còn nhận đơn hoặc hiển thị công khai."
                : "Công khai thực đơn và nhận đơn là hai tùy chọn độc lập. Cần có món đang bán để bật từng tùy chọn."}
            </p>
          </header>
          {!archived && restaurant.platform_status === "suspended" && (
            <p
              role="status"
              className="rounded-xl border bg-secondary p-4 text-sm wrap-anywhere"
            >
              <strong>Nhà hàng đang bị tạm ngưng.</strong> Không thể nhận đơn
              mới dù đã bật nhận đơn. {restaurant.platform_status_reason}
            </p>
          )}
          {!archived && (
            <RestaurantChannels
              restaurant={restaurant}
              disabled={blocked}
              action={action}
              publish={publish}
              receive={receive}
            />
          )}
          {message && !archived && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/50 p-3 text-sm text-destructive"
            >
              {message} {seconds > 0 && `Thử lại sau ${seconds}s.`}
            </p>
          )}
          <RestaurantSettings
            restaurant={restaurant}
            disabled={blocked}
            saving={action === "profile"}
            onSave={save}
          />
          {!archived && (
            <ArchiveRestaurant
              name={restaurant.name}
              disabled={blocked}
              saving={action === "archive"}
              archive={archive}
            />
          )}
        </>
      )}
    </DashboardLayout>
  )
}
