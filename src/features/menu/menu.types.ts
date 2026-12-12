export interface MenuCatalogData {
  categories: Array<{
    id: string
    name: string
    description: string | null
  }>
  items: Array<{
    id: string
    name: string
    category_id: string
    base_price: number
    description: string | null
    image_url: string | null
    is_available: boolean
    sort_order: number
  }>
}

export type CatalogItem = MenuCatalogData["items"][number]
