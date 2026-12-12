import { useRef, useState } from "react"
import {
  createMenuCategory,
  updateMenuCategory,
} from "@/features/menu/menu.api"
import type { MenuCategory } from "@/features/menu/menu.types"
import type { SaveMenu } from "./useMenuManagement"

export function useCategoryForm(restaurantId: string, save: SaveMenu) {
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  )
  const [categoryName, setName] = useState("")
  const [categoryDescription, setCategoryDescription] = useState("")
  const [categorySortOrder, setSortOrder] = useState("")
  const [categoryNameError, setNameError] = useState("")
  const [categorySortOrderError, setSortOrderError] = useState("")
  const categoryModalTriggerRef = useRef<HTMLElement | null>(null)

  function open(category?: MenuCategory) {
    categoryModalTriggerRef.current =
      document.activeElement as HTMLElement | null
    setEditingCategoryId(category?.id ?? null)
    setName(category?.name ?? "")
    setCategoryDescription(category?.description ?? "")
    setSortOrder(category?.sort_order.toString() ?? "")
    setNameError("")
    setSortOrderError("")
    setShowCategoryModal(true)
  }

  async function handleSubmitCategory() {
    const name = categoryName.trim()
    const order = categorySortOrder ? Number(categorySortOrder) : undefined
    if (!name) {
      setNameError("Vui lòng nhập tên danh mục")
      return
    }
    if (
      order !== undefined &&
      (!Number.isInteger(order) || order < 0 || order > 99999)
    ) {
      setSortOrderError("Thứ tự hiển thị phải là số nguyên từ 0 đến 99999")
      return
    }
    const input = {
      name,
      description: categoryDescription.trim() || null,
      sort_order: order,
    }
    const close = await save(
      () =>
        editingCategoryId
          ? updateMenuCategory(restaurantId, editingCategoryId, input)
          : createMenuCategory(restaurantId, input),
      editingCategoryId
        ? "Cập nhật danh mục thành công"
        : "Thêm danh mục thành công"
    )
    if (close) setShowCategoryModal(false)
  }

  return {
    showCategoryModal,
    setShowCategoryModal,
    editingCategoryId,
    openAddCategory: () => open(),
    openEditCategory: open,
    categoryName,
    setCategoryName(value: string) {
      setName(value)
      setNameError("")
    },
    categoryDescription,
    setCategoryDescription,
    categorySortOrder,
    setCategorySortOrder(value: string) {
      setSortOrder(value)
      setSortOrderError("")
    },
    categoryNameError,
    categorySortOrderError,
    handleSubmitCategory,
    categoryModalTriggerRef,
  }
}
