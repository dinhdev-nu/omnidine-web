import { useMemo, useState } from "react"
import {
  addSelection,
  canSetQuantity,
  resolveSelection,
  restoreSelection,
  selectionLimit,
  toNewOrderItems,
  updateSelection,
  type CartSelection,
  type LineChange,
} from "@/features/menu/cart-selection"
import { previewCart } from "@/features/menu/cart-totals"
import type { CatalogItem } from "@/features/menu/menu.types"
import type {
  Order,
  OrderType,
  POSCreateInput,
} from "@/features/orders/order.types"
import { usePageToast } from "@/hooks/usePageToast"
import { usePosContext } from "../contexts/usePosContext"
import { useCreateOrder } from "./useCreateOrder"

interface Draft {
  type: OrderType | ""
  tableId: string | null
  name: string
  phone: string
  notes: string
  lines: CartSelection[]
  missing: number
}

// Rebuild the editable draft if a pending request is rejected after a reload.
// Only the original request body may be used for a retry.
function draftFrom(menu: CatalogItem[], input?: POSCreateInput): Draft {
  const lines = input
    ? restoreSelection(menu, input.items).filter(
        (line) => line.price !== undefined
      )
    : []
  return {
    type: input?.order_type ?? "",
    tableId: input?.table_id ?? "",
    name: input?.customer_name ?? "",
    phone: input?.customer_phone ?? "",
    notes: input?.notes ?? "",
    lines,
    missing: (input?.items.length ?? 0) - lines.length,
  }
}

export function useCart() {
  const { data, refreshing, receivingAction, refresh } = usePosContext()
  const { restaurant, tables, receiving } = data
  const toast = usePageToast()
  const creation = useCreateOrder(restaurant.id, restaurant.slug, refresh)
  const [draft, setDraft] = useState(() =>
    draftFrom(data.items, creation.pending?.payload)
  )
  const locked = creation.submitting || !!creation.pending
  const canAdd =
    !locked && receiving.can_order && !refreshing && !receivingAction?.saving
  const lines = useMemo(
    () => resolveSelection(draft.lines, data.items, canAdd),
    [draft.lines, data.items, canAdd]
  )
  const count = lines.reduce((sum, item) => sum + item.quantity, 0)
  const hasUnavailable = lines.some((item) => !item.available)
  const preview =
    hasUnavailable || !count || draft.missing
      ? null
      : previewCart(lines, restaurant.tax_rate, restaurant.service_charge_rate)

  const options = useMemo(
    () =>
      tables
        .filter((table) => table.is_active && table.status === "available")
        .map((table) => ({
          value: table.id,
          label:
            table.table_number +
            (table.name ? " - " + table.name : "") +
            " (" +
            table.capacity +
            ")",
        })),
    [tables]
  )

  // A table that becomes free again must be selected explicitly.
  if (
    !locked &&
    draft.tableId &&
    !options.some((option) => option.value === draft.tableId)
  )
    setDraft({ ...draft, tableId: null })

  function edit(fields: Partial<Draft>) {
    if (locked) return
    if (creation.result || creation.error) creation.reset()
    setDraft((current) => ({ ...current, ...fields }))
  }

  function add(item: CatalogItem) {
    if (!canAdd || !item.is_available) return
    const limit = selectionLimit(draft.lines)
    if (limit) {
      toast.warning(limit)
      return
    }
    edit({ lines: addSelection(draft.lines, item) })
  }

  function updateLine(lineId: number, patch: LineChange) {
    if ("quantity" in patch && !canSetQuantity(lines, lineId, patch.quantity))
      return
    edit({
      lines: updateSelection(draft.lines, lineId, patch),
    })
  }

  async function finish(request: Promise<Order | null>) {
    const saved = await request
    if (saved) {
      setDraft(draftFrom(data.items))
      refresh()
    }
  }

  const canSubmit = canAdd && !!preview && !creation.retryIn
  function submit() {
    if (!canSubmit || !draft.type) return
    const common = {
      items: toNewOrderItems(draft.lines),
      customer_name: draft.name.trim() || undefined,
      customer_phone: draft.phone.trim() || undefined,
      notes: draft.notes.trim() || undefined,
    }
    if (draft.type === "takeaway")
      return finish(creation.submit({ ...common, order_type: "takeaway" }))
    if (draft.tableId)
      return finish(
        creation.submit({
          ...common,
          order_type: "dine_in",
          table_id: draft.tableId,
        })
      )
  }

  return {
    data,
    draft,
    lines,
    count,
    canAdd,
    canSubmit,
    hasUnavailable,
    options,
    preview,
    creation,
    add,
    edit,
    updateLine,
    submit,
    remove: (lineId: number) =>
      edit({ lines: draft.lines.filter((line) => line.lineId !== lineId) }),
    clear: () => edit(draftFrom(data.items)),
    retry: () => finish(creation.retry()),
    check: () => finish(creation.check()),
    endReview() {
      if (creation.endReview()) setDraft(draftFrom(data.items))
    },
  }
}

export type Cart = ReturnType<typeof useCart>
