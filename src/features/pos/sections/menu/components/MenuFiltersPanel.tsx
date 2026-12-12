import { NativeSelect } from "@/components/ui/form-field"
import CategoryFilter from "./CategoryFilter"
import type { MenuSectionViewProps } from "./menu-section-content.types"

export function MenuFiltersPanel({ controller }: MenuSectionViewProps) {
  const {
    filterAvailability,
    handleAvailabilityChange,
    categories,
    filterCategory,
    handleCategoryChange,
    pagination,
    setPage,
    setLimit,
    openAddCategory,
    openCategoryManager,
  } = controller
  return (
    <section
      className="mb-6 rounded-lg border border-border bg-card p-4 sm:p-6"
      aria-label="Bộ lọc thực đơn"
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <NativeSelect
            name="availabilityFilter"
            label="Trạng thái bán"
            placeholder="Lọc trạng thái bán"
            options={[
              { value: "all", label: "Tất cả trạng thái" },
              { value: "available", label: "Đang bán" },
              { value: "unavailable", label: "Tạm ngưng" },
            ]}
            value={filterAvailability}
            onChange={(e) =>
              handleAvailabilityChange(
                e.target.value as "all" | "available" | "unavailable"
              )
            }
          />

          <NativeSelect
            name="categoryFilter"
            label="Danh mục"
            placeholder="Lọc danh mục"
            options={[
              { value: "all", label: "Tất cả danh mục" },
              ...categories.map((category) => ({
                value: category.id,
                label: category.name,
              })),
            ]}
            value={filterCategory}
            onChange={(e) => handleCategoryChange(e.target.value)}
          />

          <NativeSelect
            name="pageSize"
            label="Số món mỗi trang"
            placeholder="Số món mỗi trang"
            options={[
              { value: "10", label: "10 món" },
              { value: "25", label: "25 món" },
              { value: "50", label: "50 món" },
              { value: "100", label: "100 món" },
            ]}
            value={String(pagination.limit || 50)}
            onChange={(e) => {
              setPage(1)
              setLimit(Number(e.target.value))
            }}
          />
        </div>

        {/* Category Filter */}
        <CategoryFilter
          categories={categories}
          selectedCategory={filterCategory}
          onCategoryChange={handleCategoryChange}
          onAddCategory={openAddCategory}
          onManageCategories={openCategoryManager}
        />
      </div>
    </section>
  )
}
