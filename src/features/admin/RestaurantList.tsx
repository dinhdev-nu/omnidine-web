import type { Restaurant } from "@/features/restaurants/restaurant.types"
import { AdminList } from "./AdminList"
import { listRestaurants, setPlatformStatus } from "./admin.api"

const statuses = {
  active: "Hoạt động trên nền tảng",
  suspended: "Tạm ngưng",
}

function platformAction(restaurant: Restaurant) {
  const restore = restaurant.platform_status === "suspended"
  return {
    label: restore ? "Khôi phục" : "Tạm ngưng",
    target: restaurant.name + " (/" + restaurant.slug + ")",
    danger: !restore,
    description: restore
      ? "Chỉ khôi phục trạng thái trên nền tảng. Cài đặt công khai, nhận đơn và trạng thái lưu trữ vẫn giữ nguyên."
      : "Chặn tạo đơn mới, thêm món và tăng số lượng. Nhân viên vẫn có thể xử lý và thanh toán đơn hiện có.",
    async submit(reason: string) {
      const result = await setPlatformStatus(
        restaurant.id,
        restore ? "active" : "suspended",
        reason
      )
      return result.platform_status === "active"
        ? "Đã khôi phục trạng thái trên nền tảng."
        : "Đã tạm ngưng nhà hàng."
    },
  }
}

export function RestaurantList() {
  return (
    <AdminList
      resource="restaurants"
      title="Nhà hàng"
      statuses={statuses}
      load={listRestaurants}
      describe={(restaurant) => ({
        name: restaurant.name,
        summary:
          "/" +
          restaurant.slug +
          " · " +
          restaurant.city +
          (restaurant.deleted_at ? " · Đã lưu trữ" : ""),
        status: restaurant.platform_status,
        action: platformAction(restaurant),
        details: (
          <>
            <p>ID nhà hàng {restaurant.id}</p>
            <p>ID chủ nhà hàng {restaurant.owner_id}</p>
            <p>{restaurant.address}</p>
            <p>
              Cài đặt của chủ nhà hàng ·{" "}
              {restaurant.is_published ? "Công khai" : "Ẩn"} ·{" "}
              {restaurant.accepts_orders ? "Bật nhận đơn" : "Tắt nhận đơn"}
            </p>
            {restaurant.platform_status_reason && (
              <p className="whitespace-pre-wrap">
                Lý do thay đổi gần nhất · {restaurant.platform_status_reason}
              </p>
            )}
          </>
        ),
      })}
    />
  )
}
