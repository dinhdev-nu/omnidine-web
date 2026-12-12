import React from "react"
import Button from "@/components/ui/ordering-button"
import type { MenuCategory } from "@/features/menu/menu.types"

interface CategoryFilterProps {
  categories: MenuCategory[]
  selectedCategory: string
  onCategoryChange: (categoryId: string) => void
  onAddCategory: () => void
  onManageCategories: () => void
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({
  categories,
  selectedCategory,
  onCategoryChange,
  onAddCategory,
  onManageCategories,
}) => {
  return (
    <div
      className="flex items-center gap-2 overflow-x-auto overscroll-x-contain pb-2"
      role="group"
      aria-label="Lọc nhanh theo danh mục"
      tabIndex={0}
    >
      <Button
        variant={selectedCategory === "all" ? "default" : "outline"}
        size="sm"
        onClick={() => onCategoryChange("all")}
        className="flex-shrink-0"
        aria-pressed={selectedCategory === "all"}
      >
        <span>Tất cả</span>
      </Button>

      {categories.map((category) => {
        const isSelected = selectedCategory === category.id

        return (
          <Button
            key={category.id}
            variant={isSelected ? "default" : "outline"}
            size="sm"
            onClick={() => onCategoryChange(category.id)}
            className="max-w-[min(18rem,calc(100vw-4rem))] flex-shrink-0"
            aria-pressed={isSelected}
          >
            <span className="truncate">{category.name}</span>
          </Button>
        )
      })}

      <Button
        variant="ghost"
        size="sm"
        className="flex-shrink-0 border-dashed text-muted-foreground"
        iconName="Plus"
        iconPosition="left"
        onClick={onAddCategory}
      >
        Thêm danh mục
      </Button>

      <Button
        variant="ghost"
        size="sm"
        className="flex-shrink-0 text-muted-foreground"
        iconName="Settings"
        iconPosition="left"
        onClick={onManageCategories}
      >
        Quản lý danh mục
      </Button>
    </div>
  )
}

export default CategoryFilter
