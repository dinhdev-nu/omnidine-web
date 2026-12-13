import { useCallback, useEffect, useRef, useState } from "react"
import { usePageToast } from "@/hooks/usePageToast"
import {
  setRestaurantReceiving,
  trackRestaurantChange,
} from "@/features/restaurants/restaurant.api"
import { explainFailure } from "@/features/restaurants/restaurant-errors"
import { useCooldown } from "@/hooks/useCooldown"
import { useResource } from "@/hooks/useResource"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import { listActiveTables, tablesPath } from "@/features/tables/table.api"
import type { PosInitData } from "../pos.types"
import { fetchPosInit } from "../pos.api"

// Keep the initial full catalog. Only the active table list needs a timer.
function pollTables(current: PosInitData) {
  return {
    rateKey: tablesPath(current.restaurant.id),
    async load(signal: AbortSignal) {
      try {
        const tables = await listActiveTables(current.restaurant.id, signal)
        return { ...current, tables }
      } catch (cause) {
        const { status } = toAppError(cause)
        if (!signal.aborted && (status === 403 || status === 404))
          return fetchPosInit(current.restaurant.slug, signal)
        throw cause
      }
    },
  }
}

export function usePosInit(
  slug: string,
  onSalesScreen: boolean,
  pollActiveTables: boolean
) {
  const toast = usePageToast()
  const load = useCallback(
    (signal: AbortSignal) => fetchPosInit(slug, signal),
    [slug]
  )
  const resource = useResource(load, true, "session", {
    pollIntervalMs: pollActiveTables ? 5000 : 0,
    poll: pollTables,
    rateKey: "pos/" + slug,
  })
  const { data, isCurrent, refresh, revalidate } = resource
  const wasSelling = useRef(onSalesScreen)

  useEffect(() => {
    // The tables view may have observed a new order since the last POS snapshot.
    if (onSalesScreen && !wasSelling.current) void revalidate()
    wasSelling.current = onSalesScreen
  }, [onSalesScreen, revalidate])
  const busy = useRef(false)
  const [saving, setSaving] = useState(false)
  const [recheck, setRecheck] = useState(false)
  const { seconds, onRateLimit } = useCooldown()

  const canManage =
    data?.role === "owner" && data.capabilities.includes("manage_restaurant")
  const pending = saving || recheck
  const blocked = pending || resource.loading || !!resource.error

  // After a rate limit, wait before rechecking POS. Never replay the write.
  useEffect(() => {
    if (!recheck || seconds) return
    let active = true
    void refresh().then(() => {
      if (active) setRecheck(false)
    })
    return () => {
      active = false
    }
  }, [recheck, seconds, refresh])

  async function toggle() {
    if (!canManage || blocked || busy.current || !isCurrent()) return
    busy.current = true
    setSaving(true)
    const { id, accepts_orders } = data.restaurant
    const accepting = !accepts_orders
    try {
      let failure
      try {
        await trackRestaurantChange(setRestaurantReceiving(id, accepting))
      } catch (cause) {
        if (!isCurrent()) return
        failure = toAppError(cause)
        if (failure.status === 429) {
          onRateLimit(failure)
          setRecheck(true)
          toast.error(explainFailure(failure))
          return
        }
      }
      // Only POS init knows both the owner's preference and effective availability.
      if (!isCurrent()) return
      const current = await refresh()
      if (!isCurrent() || current?.restaurant.id !== id) return
      if (
        failure &&
        (!isOutcomeUnknown(failure) ||
          current.restaurant.accepts_orders !== accepting)
      )
        toast.error(explainFailure(failure))
    } finally {
      busy.current = false
      if (isCurrent()) setSaving(false)
    }
  }

  return {
    ...resource,
    receivingAction: canManage
      ? { toggle, saving: pending, blocked, seconds }
      : null,
  }
}
