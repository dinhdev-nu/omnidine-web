import { useState, type ChangeEvent } from "react"
import type { MenuCategory, MenuItem } from "../menu.types"

export const menuFieldLabels = {
  name: "Tên",
  description: "Mô tả",
  sortOrder: "Thứ tự hiển thị",
  price: "Giá",
  status: "Trạng thái",
  category: "Danh mục",
}
type Field = keyof typeof menuFieldLabels
type Draft = Partial<Record<Field, { base: string; value: string }>>
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

// Keep a baseline only for fields the user touched. Untouched fields follow
// each reload; conflicting changes need an explicit choice before saving.
export function useMenuDraft(
  record: MenuItem | MenuCategory | undefined,
  initialCategory: string
) {
  const [edits, setEdits] = useState<Draft>({})
  const item = record && "base_price" in record ? record : undefined
  const saved = {
    name: record?.name ?? "",
    description: record?.description?.replace(/\r\n?/g, "\n") ?? "",
    sortOrder: record?.sort_order.toString() ?? "",
    price: item?.base_price.toString() ?? "",
    status: item?.is_available === false ? "unavailable" : "available",
    category: item?.category_id ?? initialCategory,
  }
  const conflicts = (Object.keys(edits) as Field[]).filter((key) => {
    const edit = edits[key]
    return edit && edit.base !== saved[key] && edit.value !== saved[key]
  })

  function resolve(keep: boolean) {
    const next = { ...edits }
    for (const key of conflicts) {
      const edit = edits[key]
      if (keep && edit) next[key] = { ...edit, base: saved[key] }
      else delete next[key]
    }
    setEdits(next)
  }

  const field = (key: Field) => edits[key]?.value ?? saved[key]

  function bind(key: Field) {
    return {
      name: key,
      value: field(key),
      onChange(event: ChangeEvent<Control>) {
        const value = event.target.value
        const next = { ...edits }
        if (value === saved[key]) delete next[key]
        else next[key] = { value, base: edits[key]?.base ?? saved[key] }
        setEdits(next)
      },
    }
  }

  return {
    bind,
    resolve,
    conflicts,
    field,
    description: edits.description
      ? edits.description.value || null
      : (record?.description ?? null),
  }
}
