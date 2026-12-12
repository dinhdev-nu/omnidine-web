import { useRef, useState } from "react"
import { createMenuItem, updateMenuItem } from "@/features/menu/menu.api"
import type { MenuItem } from "@/features/menu/menu.types"
import { DEFAULT_MENU_ITEM } from "../components/menu-item-modal.constants"
import type { MenuItemFormData } from "../components/menu-item-modal.types"
import { menuPatch } from "../menu-patch"
import type { SaveMenu } from "./useMenuManagement"

type Errors = Partial<Record<keyof MenuItemFormData, string>>

export function useMenuForm(restaurantId: string, save: SaveMenu) {
  const [showItemModal, setShowItemModal] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem>()
  const [itemFormData, setFormData] = useState(DEFAULT_MENU_ITEM)
  const [itemFormErrors, setFormErrors] = useState<Errors>({})
  const itemModalTriggerRef = useRef<HTMLElement | null>(null)

  function open(item?: MenuItem) {
    itemModalTriggerRef.current = document.activeElement as HTMLElement | null
    setEditingItem(item)
    setFormData(
      item
        ? {
            name: item.name,
            description: item.description ?? "",
            price: item.base_price.toString(),
            sortOrder: item.sort_order.toString(),
            category: item.category_id,
            status: item.is_available ? "available" : "unavailable",
          }
        : DEFAULT_MENU_ITEM
    )
    setFormErrors({})
    setShowItemModal(true)
  }

  async function handleSubmitMenu() {
    const errors: Errors = {}
    const { category, status, description, sortOrder, price } = itemFormData
    const name = itemFormData.name.trim()
    const amount = Number(price)
    const order = sortOrder ? Number(sortOrder) : undefined
    if (!name) errors.name = "Vui lòng nhập tên món ăn"
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      errors.price = "Giá phải là số nguyên lớn hơn 0"
    }
    if (!category) errors.category = "Vui lòng chọn danh mục"
    if (
      order !== undefined &&
      (!Number.isInteger(order) || order < 0 || order > 99999)
    ) {
      errors.sortOrder = "Thứ tự hiển thị phải là số nguyên từ 0 đến 99999"
    }
    setFormErrors(errors)
    if (Object.keys(errors).length) return

    const input = {
      category_id: category,
      name,
      description: description.trim() || null,
      base_price: amount,
      is_available: status === "available",
      sort_order: order,
    }
    const patch = editingItem && menuPatch(editingItem, input)
    if (patch && !Object.keys(patch).length) return setShowItemModal(false)
    const close = await save(
      () =>
        editingItem && patch
          ? updateMenuItem(restaurantId, editingItem.id, patch)
          : createMenuItem(restaurantId, input),
      editingItem ? "Cập nhật món thành công" : "Thêm món thành công"
    )
    if (close) setShowItemModal(false)
  }

  return {
    showItemModal,
    setShowItemModal,
    isEditingMenuItem: Boolean(editingItem),
    itemFormData,
    itemFormErrors,
    handleFieldChange(field: keyof MenuItemFormData, value: string) {
      setFormData((prev) => ({ ...prev, [field]: value }))
      setFormErrors((prev) => ({ ...prev, [field]: undefined }))
    },
    handleSubmitMenu,
    openAddItem: () => open(),
    openEditItem: open,
    itemModalTriggerRef,
  }
}
