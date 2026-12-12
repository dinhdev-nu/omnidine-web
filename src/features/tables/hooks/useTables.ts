import { useCallback, useEffect, useRef, useState } from "react"
import {
  trackRestaurantChange,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import { useCooldown } from "@/hooks/useCooldown"
import { usePageToast } from "@/hooks/usePageToast"
import { useResource } from "@/hooks/useResource"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import {
  createTable,
  getTable,
  listTables,
  tablesPath,
  rotateTableQr,
  setTableActive,
  updateTable,
} from "../table.api"
import type {
  DiningTable,
  TableFields,
  TableFilter,
  TableSectionProps,
} from "../table.types"

type TableDialog =
  | { kind: "create" }
  | { kind: "edit" | "toggle" | "qr"; table: DiningTable }

export function useTables({
  restaurantId,
  slug,
  canManage,
  onTablesChanged,
}: TableSectionProps) {
  const [filter, setFilter] = useState<TableFilter>("all")
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<TableDialog>()
  const [problem, setProblem] = useState("")
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const toast = usePageToast()
  const { seconds, onRateLimit } = useCooldown()
  const load = useCallback(
    async (signal: AbortSignal) => {
      await waitForRestaurantChanges(signal, slug)
      return listTables(restaurantId, page, filter, signal)
    },
    [restaurantId, slug, page, filter]
  )
  const list = useResource(load, true, "session", {
    pollIntervalMs: 5000,
    rateKey: tablesPath(restaurantId),
  })
  useEffect(() => {
    if (list.error?.status === 403 || list.error?.status === 404)
      onTablesChanged()
  }, [list.error?.status, onTablesChanged])

  const tables = list.data?.data
  const listed =
    dialog && dialog.kind !== "create"
      ? tables?.find((item) => item.id === dialog.table.id)
      : undefined

  // A poll can move a table out of the filter without making it uneditable.
  // Only fetch a separate snapshot while this draft is outside the list.
  const missingId =
    dialog?.kind === "edit" && tables && !listed ? dialog.table.id : null
  const loadDetail = useCallback(
    async (signal: AbortSignal) => {
      if (!missingId) return null
      await waitForRestaurantChanges(signal, slug)
      return getTable(restaurantId, missingId, signal)
    },
    [restaurantId, slug, missingId]
  )
  const detail = useResource(missingId ? loadDetail : null, false, "session", {
    pollIntervalMs: 5000,
  })
  const current = listed ?? detail.data
  const failed = list.error ? list : detail.error ? detail : null
  if (
    dialog &&
    (!canManage ||
      (list.error && !list.retryable) ||
      (detail.error && !detail.retryable) ||
      ((dialog.kind === "toggle" || dialog.kind === "qr") && !listed))
  )
    setDialog(undefined)

  const lastPage = Math.max(1, list.data?.pagination.total_pages ?? page)
  if (page > lastPage) setPage(lastPage)
  const delay = Math.max(seconds, list.retryIn, detail.retryIn)
  const issue = delay
    ? `Thao tác quá nhanh. Thử lại sau ${delay}s.`
    : failed
      ? "Chưa thể cập nhật dữ liệu bàn. Vui lòng thử lại."
      : problem
  const disabled = !!(
    saving ||
    delay ||
    failed ||
    !tables ||
    list.loading ||
    (missingId && (!current || detail.loading)) ||
    !canManage
  )

  function chooseFilter(value: TableFilter) {
    setPage(1)
    setFilter(value)
  }

  function openDialog(next?: TableDialog) {
    if (busy.current) return
    setProblem("")
    setDialog(next)
  }

  async function save(write: () => Promise<DiningTable>, success: string) {
    if (!dialog || disabled || busy.current || !list.isCurrent()) return
    busy.current = true
    setSaving(true)
    let recheck = true
    let close = dialog.kind !== "qr"
    setProblem("")
    try {
      await trackRestaurantChange(write(), slug)
      if (list.isCurrent()) toast.success(success)
    } catch (cause) {
      const error = toAppError(cause)
      recheck =
        error.status !== 400 &&
        error.status !== 429 &&
        error.reason !== "TABLE_NUMBER_EXISTS"
      close = recheck
      if (!list.isCurrent()) return
      onRateLimit(error)
      if (error.reason === "TABLE_NUMBER_EXISTS") {
        setProblem("Số bàn này đã được sử dụng. Hãy chọn số khác.")
        return
      }
      if (error.status === 400 || error.status === 429) {
        setProblem(
          error.status === 429
            ? ""
            : "Dữ liệu chưa hợp lệ. Kiểm tra lại thông tin bàn."
        )
        return
      }
      if (isOutcomeUnknown(error)) {
        toast.warning(
          "Chưa xác nhận được thay đổi. Kiểm tra lại danh sách trước khi thử lại."
        )
      } else if (error.reason === "STALE_QR") {
        toast.error("Mã QR đã thay đổi. Vui lòng kiểm tra mã mới.")
      } else if (error.reason === "TABLE_BUSY") {
        toast.error("Bàn đã có đơn. Hãy hoàn tất đơn trước khi ngừng dùng bàn.")
      } else {
        toast.error(
          "Không thể cập nhật bàn. Hãy kiểm tra lại quyền truy cập và trạng thái nhà hàng."
        )
      }
    } finally {
      // Supersede reads started before the mutation, including a slow poll.
      if (recheck) {
        if (dialog.kind !== "qr") onTablesChanged()
        if (list.isCurrent()) {
          if (dialog.kind === "create" && (filter !== "all" || page !== 1))
            chooseFilter("all")
          else await list.refresh()
        }
      }
      if (close) setDialog(undefined)
      busy.current = false
      setSaving(false)
    }
  }

  return {
    list,
    filter,
    page,
    chooseFilter,
    setPage,
    dialog,
    openDialog,
    current,
    saving,
    disabled,
    issue,
    outsidePage: !!missingId && !!detail.data && !failed,
    retry:
      failed?.retryable && !failed.loading && !delay
        ? failed.refresh
        : undefined,
    saveFields(fields: TableFields) {
      if (dialog?.kind === "create")
        return save(() => createTable(restaurantId, fields), "Đã thêm bàn.")
      if (dialog?.kind !== "edit" || !current) return
      const original = dialog.table
      const patch: Partial<TableFields> = {}
      if (fields.table_number !== original.table_number)
        patch.table_number = fields.table_number
      if (fields.name !== original.name) patch.name = fields.name
      if (fields.capacity !== original.capacity)
        patch.capacity = fields.capacity
      if (fields.notes !== original.notes) patch.notes = fields.notes
      if (!Object.keys(patch).length) return openDialog()
      for (const field of Object.keys(patch) as (keyof TableFields)[]) {
        if (
          current[field] !== original[field] &&
          current[field] !== fields[field]
        ) {
          setProblem(
            "Thông tin này vừa được sửa ở nơi khác. Hãy mở lại bàn để kiểm tra dữ liệu mới."
          )
          return
        }
      }
      return save(
        () => updateTable(restaurantId, original.id, patch),
        "Đã lưu thông tin bàn."
      )
    },
    toggle() {
      if (dialog?.kind !== "toggle" || !current || disabled) return
      const active = !dialog.table.is_active
      if (
        current.is_active === active ||
        current.status !== "available" ||
        current.active_order_id ||
        current.table_number !== dialog.table.table_number
      ) {
        toast.warning(
          "Thông tin bàn đã thay đổi. Hãy kiểm tra và xác nhận lại."
        )
        return openDialog()
      }
      return save(
        () => setTableActive(restaurantId, current.id, active),
        active ? "Đã bật lại bàn." : "Đã ngừng dùng bàn."
      )
    },
    rotate(expectedCode: string) {
      if (dialog?.kind !== "qr" || !current) return
      return save(
        () => rotateTableQr(restaurantId, current.id, expectedCode),
        "Đã đổi mã QR."
      )
    },
  }
}
