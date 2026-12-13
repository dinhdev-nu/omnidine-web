import { useRef, useState } from "react"
import { trackRestaurantChange } from "@/features/restaurants/restaurant.api"
import { useCooldown } from "@/hooks/useCooldown"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import { changeOrder } from "../order.api"
import { explainOrderError } from "../order-errors"
import type { OrderChange } from "../order.types"
import { useOrderDetail } from "./useOrderDetail"

export function useOrderActions(
  restaurantId: string,
  slug: string,
  orderId: string,
  onChanged: (reloadPos: boolean) => void
) {
  const detail = useOrderDetail(restaurantId, slug, orderId)
  const { seconds, onRateLimit } = useCooldown()
  const busy = useRef(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [review, setReview] = useState(false)
  const order = detail.data
  const blocked = !!(
    saving ||
    review ||
    seconds ||
    detail.loading ||
    detail.error
  )
  async function apply(change: OrderChange) {
    if (!order || blocked || busy.current || !detail.isCurrent()) return false
    busy.current = true
    setSaving(true)
    setMessage("")
    try {
      const saved = await trackRestaurantChange(
        changeOrder(restaurantId, order.id, order.version, change),
        slug
      )
      if (!detail.isCurrent()) return false
      if (
        saved.id !== order.id ||
        saved.restaurant_id !== restaurantId ||
        saved.version < order.version
      )
        throw new Error("Phản hồi đơn không hợp lệ.")
      // Cancel any older poll before displaying the canonical response.
      detail.replace(saved)
      onChanged(change.kind === "cancel")
      return true
    } catch (cause) {
      if (!detail.isCurrent()) return false
      const error = toAppError(cause)
      onRateLimit(error)
      const unknown =
        isOutcomeUnknown(error) || error.reason === "RESULT_UNKNOWN"
      setReview(unknown)
      setMessage(
        unknown
          ? "Chưa xác nhận được kết quả. Hãy đối chiếu món và tổng tiền với đơn vừa tải lại trước khi thao tác tiếp."
          : explainOrderError(error)
      )
      if (error.status === 429 || error.status === 400) return false
      // Never replay append, discount or cancellation with a fresh version.
      onChanged(true)
      await detail.refresh()
      return unknown || error.reason === "STALE_VERSION" || error.status === 404
    } finally {
      busy.current = false
      if (detail.isCurrent()) setSaving(false)
    }
  }
  return {
    detail,
    saving,
    blocked,
    apply,
    review,
    message: seconds ? "Vui lòng thử lại sau " + seconds + " giây." : message,
    acknowledge() {
      setReview(false)
      setMessage("")
    },
  }
}
