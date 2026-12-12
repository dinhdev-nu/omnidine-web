import React from "react"

import { useRequiredPosData } from "@/features/pos/contexts/usePosContext"

import { useCategoryForm } from "./useCategoryForm"
import { useMenuForm } from "./useMenuForm"
import { useMenuManagement } from "./useMenuManagement"

type MenuViewMode = "table" | "grid"

type MenuCategoryToggleTarget = {
  id: string
  name: string
  isActive: boolean
}

type MenuUiState = {
  viewMode: MenuViewMode
  showDeleteDialog: boolean
  itemToDelete: string | null
  showCategoryManager: boolean
  showDeleteCategoryDialog: boolean
  categoryToDelete: string | null
  showToggleCategoryDialog: boolean
  categoryToToggle: MenuCategoryToggleTarget | null
}

type MenuUiAction =
  | { type: "setViewMode"; viewMode: MenuViewMode }
  | { type: "requestDeleteItem"; itemId: string }
  | { type: "closeDeleteItem" }
  | { type: "setCategoryManagerOpen"; isOpen: boolean }
  | { type: "requestDeleteCategory"; categoryId: string }
  | { type: "closeDeleteCategory" }
  | { type: "requestToggleCategory"; category: MenuCategoryToggleTarget }
  | { type: "closeToggleCategory" }

const menuUiInitialState: MenuUiState = {
  viewMode: "table",
  showDeleteDialog: false,
  itemToDelete: null,
  showCategoryManager: false,
  showDeleteCategoryDialog: false,
  categoryToDelete: null,
  showToggleCategoryDialog: false,
  categoryToToggle: null,
}

function menuUiReducer(state: MenuUiState, action: MenuUiAction): MenuUiState {
  switch (action.type) {
    case "setViewMode":
      return { ...state, viewMode: action.viewMode }
    case "requestDeleteItem":
      return { ...state, itemToDelete: action.itemId, showDeleteDialog: true }
    case "closeDeleteItem":
      return { ...state, itemToDelete: null, showDeleteDialog: false }
    case "setCategoryManagerOpen":
      return { ...state, showCategoryManager: action.isOpen }
    case "requestDeleteCategory":
      return {
        ...state,
        categoryToDelete: action.categoryId,
        showDeleteCategoryDialog: true,
      }
    case "closeDeleteCategory":
      return {
        ...state,
        categoryToDelete: null,
        showDeleteCategoryDialog: false,
      }
    case "requestToggleCategory":
      return {
        ...state,
        categoryToToggle: action.category,
        showToggleCategoryDialog: true,
      }
    case "closeToggleCategory":
      return {
        ...state,
        categoryToToggle: null,
        showToggleCategoryDialog: false,
      }
    default:
      return state
  }
}

export function useMenuSectionController(onMenuChanged: () => void) {
  const { restaurant } = useRequiredPosData()
  const [menuUi, dispatchMenuUi] = React.useReducer(
    menuUiReducer,
    menuUiInitialState
  )
  const categoryManagerTriggerRef = React.useRef<HTMLElement | null>(null)
  const management = useMenuManagement(restaurant.id, onMenuChanged)
  const menu = useMenuForm(restaurant.id, management.saveItem)
  const category = useCategoryForm(restaurant.id, management.saveCategory)

  return {
    ...menuUi,
    ...management,
    ...category,
    ...menu,
    dispatchMenuUi,
    isTableView: menuUi.viewMode === "table",
    categoryManagerTriggerRef,
    openCategoryManager() {
      categoryManagerTriggerRef.current =
        document.activeElement as HTMLElement | null
      dispatchMenuUi({ type: "setCategoryManagerOpen", isOpen: true })
    },
    requestToggleCategory(id: string, isActive: boolean) {
      if (!isActive) {
        void management.handleToggleCategoryActive(id, isActive)
        return
      }
      const target = management.categories.find((cat) => cat.id === id)
      if (target) {
        dispatchMenuUi({
          type: "requestToggleCategory",
          category: { id, name: target.name, isActive },
        })
      }
    },
  }
}

export type MenuSectionController = ReturnType<typeof useMenuSectionController>
