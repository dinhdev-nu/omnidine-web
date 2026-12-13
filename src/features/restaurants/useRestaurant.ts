import { useCallback, useEffect, useRef, useState } from "react"
import {
  needsImageRefresh,
  uploadRestaurantImage,
} from "@/features/media/media.api"
import { usePageToast } from "@/hooks/usePageToast"
import { useCooldown } from "@/hooks/useCooldown"
import { useResource } from "@/hooks/useResource"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import { explainFailure } from "./restaurant-errors"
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

type Action = "image" | "profile" | "publish" | "receiving" | "archive"

export function useRestaurant(id: string) {
  const toast = usePageToast()
  const load = useCallback(
    (signal: AbortSignal) => getRestaurantDetail(id, signal),
    [id]
  )
  const { data, error, loading, refresh, replace, retryIn, isCurrent } =
    useResource(load, true)
  const [action, setAction] = useState<Action | null>(null)
  const [message, setMessage] = useState("")
  const [recheckFlags, setRecheckFlags] = useState(false)
  const busy = useRef(false)
  const { seconds, onRateLimit } = useCooldown()
  const blocked = !!(
    error ||
    loading ||
    seconds ||
    action ||
    recheckFlags ||
    data?.deleted_at
  )

  // Retry only the read. The resource hook guards the current restaurant/session
  // and keeps the controls locked on read failure until a successful retry.
  useEffect(() => {
    if (!recheckFlags || seconds) return
    let active = true
    void refresh().then(() => {
      if (!active) return
      setRecheckFlags(false)
      setMessage("")
    })
    return () => {
      active = false
    }
  }, [recheckFlags, seconds, refresh])

  async function change(
    key: Action,
    write: () => Promise<Restaurant>,
    success: string,
    confirmed?: (updated: Restaurant) => boolean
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
      if (key === "image") {
        if (failure.status === 429) return false
        if (needsImageRefresh(failure)) await refresh()
        throw failure
      }
      const uncertain = isOutcomeUnknown(failure)
      // A failed flag request must not roll back a separate, confirmed change.
      if (failure.status === 429) {
        if (key === "publish" || key === "receiving") setRecheckFlags(true)
      } else if (key !== "profile" || failure.status !== 400) {
        const current = await refresh()
        if (!isCurrent()) return false
        if (uncertain && current && confirmed?.(current)) {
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
    message: message || (seconds ? "Bạn đã gửi quá nhiều yêu cầu." : ""),
    uploadImage: (file: File) =>
      change(
        "image",
        () => uploadRestaurantImage(id, file),
        "Đã cập nhật ảnh nhà hàng."
      ),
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
