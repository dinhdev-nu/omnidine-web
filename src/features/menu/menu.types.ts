import type { PageQuery } from "@/services/core/types"

interface MenuRecord {
  id: string
  restaurant_id: string
  name: string
  description: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface MenuCategory extends MenuRecord {
  is_active: boolean
}

export interface MenuItem extends MenuRecord {
  category_id: string
  base_price: number
  image_url: string | null
  is_available: boolean
  deleted_at: string | null
}

export interface ListMenuItemsQuery extends PageQuery {
  q?: string
  archived?: "exclude" | "only" | "all"
  category_id?: string
  is_available?: boolean
}

export interface MenuCategoryInput {
  name: string
  description?: string | null
  sort_order?: number
  is_active?: boolean
}

export interface MenuItemInput {
  category_id: string
  name: string
  description?: string | null
  base_price: number
  is_available?: boolean
  sort_order?: number
}

// The public menu and POS init share only the fields needed to display a dish.
export type CatalogItem = Pick<
  MenuItem,
  | "id"
  | "name"
  | "category_id"
  | "description"
  | "image_url"
  | "base_price"
  | "is_available"
  | "sort_order"
>
export interface MenuCatalogData {
  categories: Pick<MenuCategory, "id" | "name" | "description">[]
  items: CatalogItem[]
}
