import type { MenuCategory, MenuItem } from "@/features/menu/menu.types"

// A different session may have changed price or availability while the form was open.
export function menuPatch<T extends MenuCategory | MenuItem>(
  original: T,
  values: Partial<T>
) {
  const patch: Partial<T> = {}
  for (const key in values) {
    const value = values[key]
    if (value !== undefined && value !== original[key]) patch[key] = value
  }
  return patch
}
