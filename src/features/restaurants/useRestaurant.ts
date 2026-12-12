import { useCallback, useRef, useState } from "react"
import { toast } from "sonner"
import { useCooldown } from "@/hooks/useCooldown"
import { useResource } from "@/hooks/useResource"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"
import {
  archiveRestaurant,
  getRestaurantDetail,
  setRestaurantPublished,
  setRestaurantReceiving,
  updateRestaurant,
  trackRestaurantChange,
} from "./restaurant.api"
import { matchesPatch } from "./restaurant-form"
import type { Restaurant, RestaurantPatch } from "./restaurant.types"

function explainFailure(error: AppError) {
  switch (error.reason) {
    case "NO_SALEABLE_ITEMS":
      return "Cần ít nhất một món đang bán trong danh mục hoạt động. Hãy kiểm tra thực đơn rồi thử lại."
    case "OPEN_ORDERS":
      return "Nhà hàng vẫn còn đơn đang xử lý. Hãy hoàn tất hoặc hủy các đơn đó trước khi lưu trữ."
    case "RESTAURANT_ARCHIVED":
      return "Nhà hàng đã được lưu trữ và chỉ có thể xem."
  }
  if (error.status === 429) return "Bạn đã gửi quá nhiều yêu cầu."
  if (error.status === 400)
    return "Thông tin chưa hợp lệ. Kiểm tra hồ sơ, giờ hoạt động và các mức phí."
  if (error.status === 403 || error.status === 404)
    return "Không thể cập nhật nhà hàng với quyền hiện tại."
  return "Chưa xác nhận được thay đổi. Hãy kiểm tra lại dữ liệu trước khi tiếp tục."
}

type Action = "profile" | "publish" | "receiving" | "archive"

export function useRestaurant(id: string) {
  const load = useCallback(
    (signal: AbortSignal) => getRestaurantDetail(id, signal),
    [id]
  )
  const { data, error, loading, refresh, replace, retryIn, isCurrent } =
    useResource(load, true)
  const [action, setAction] = useState<Action | null>(null)
  const [message, setMessage] = useState("")
  const busy = useRef(false)
  const { seconds, onRateLimit } = useCooldown()
  const blocked = !!(error || seconds || action || data?.deleted_at)

  async function change(
    key: Action,
    write: () => Promise<Restaurant>,
    success: string,
    confirmed: (updated: Restaurant) => boolean
  ) {
    if (!data || blocked || busy.current || !isCurrent()) return false
    busy.current = true
    setAction(key)
    setMessage("")
    try {
      const saved = await trackRestaurantChange(write())
      if (!isCurrent()) return false
      replace(saved)
      toast.success(success)
      return true
    } catch (cause) {
      if (!isCurrent()) return false
      const failure = toAppError(cause)
      onRateLimit(failure)
      const uncertain = isOutcomeUnknown(failure)
      // A failed flag request must not roll back a separate, confirmed change.
      if (
        failure.status !== 429 &&
        (key !== "profile" || failure.status !== 400)
      ) {
        const current = await refresh()
        if (!isCurrent()) return false
        if (uncertain && current && confirmed(current)) {
          toast.success(success)
          return true
        }
      }
      const problem = explainFailure(failure)
      setMessage(problem)
      if (key === "profile" || key === "archive") toast.error(problem)
      return false
    } finally {
      busy.current = false
      setAction(null)
    }
  }

  return {
    restaurant: data,
    error,
    loading,
    refresh,
    retryIn,
    seconds,
    blocked,
    action,
    message,
    save: (patch: RestaurantPatch) =>
      change(
        "profile",
        () => updateRestaurant(id, patch),
        "Đã lưu hồ sơ nhà hàng.",
        (current) => matchesPatch(current, patch)
      ),
    publish: (value: boolean) =>
      change(
        "publish",
        () => setRestaurantPublished(id, value),
        value ? "Đã công khai thực đơn." : "Đã ẩn thực đơn.",
        (current) => current.is_published === value
      ),
    receive: (value: boolean) =>
      change(
        "receiving",
        () => setRestaurantReceiving(id, value),
        value ? "Đã bật nhận đơn." : "Đã tắt nhận đơn.",
        (current) => current.accepts_orders === value
      ),
    archive: () =>
      change(
        "archive",
        () => archiveRestaurant(id),
        "Đã lưu trữ nhà hàng.",
        (current) => !!current.deleted_at
      ),
  }
}
