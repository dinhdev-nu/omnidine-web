import { useRef, useState } from "react"
import {
  createMenuCategory,
  updateMenuCategory,
} from "@/features/menu/menu.api"
import type { MenuCategory } from "@/features/menu/menu.types"
import { menuPatch } from "../menu-patch"
import type { SaveMenu } from "./useMenuManagement"

export function useCategoryForm(restaurantId: string, save: SaveMenu) {
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<MenuCategory>()
  const [categoryName, setName] = useState("")
  const [categoryDescription, setCategoryDescription] = useState("")
  const [categorySortOrder, setSortOrder] = useState("")
  const [categoryNameError, setNameError] = useState("")
  const [categorySortOrderError, setSortOrderError] = useState("")
  const categoryModalTriggerRef = useRef<HTMLElement | null>(null)

  function open(category?: MenuCategory) {
    categoryModalTriggerRef.current =
      document.activeElement as HTMLElement | null
    setEditingCategory(category)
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
    const patch = editingCategory && menuPatch(editingCategory, input)
    if (patch && !Object.keys(patch).length) return setShowCategoryModal(false)
    const close = await save(
      () =>
        editingCategory && patch
          ? updateMenuCategory(restaurantId, editingCategory.id, patch)
          : createMenuCategory(restaurantId, input),
      editingCategory
        ? "Cập nhật danh mục thành công"
        : "Thêm danh mục thành công"
    )
    if (close) setShowCategoryModal(false)
  }

  return {
    showCategoryModal,
    setShowCategoryModal,
    editingCategoryId: editingCategory?.id,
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
