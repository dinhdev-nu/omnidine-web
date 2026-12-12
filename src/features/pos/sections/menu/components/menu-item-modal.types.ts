import type { RefObject } from "react"
import type { MenuCategory } from "@/features/menu/menu.types"

export interface MenuItemFormData {
  name: string
  description: string
  price: string
  sortOrder: string
  category: string
  status: "available" | "unavailable"
}

export interface MenuItemModalHeaderProps {
  isEditing: boolean
  isLoading: boolean
}

export interface MenuItemDetailsFieldsProps {
  formData: MenuItemFormData
  categoryOptions: { value: string; label: string }[]
  errors: Partial<Record<keyof MenuItemFormData, string>>
  onFieldChange: (field: keyof MenuItemFormData, value: string) => void
}

export interface MenuItemModalProps extends MenuItemModalHeaderProps {
  isOpen: boolean
  item: MenuItemFormData
  categories: MenuCategory[]
  errors: MenuItemDetailsFieldsProps["errors"]
  onClose: () => void
  onSave: () => void
  onFieldChange: MenuItemDetailsFieldsProps["onFieldChange"]
  returnFocusRef: RefObject<HTMLElement | null>
}
