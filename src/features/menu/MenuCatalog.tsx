import { useMemo, type ReactNode } from "react"
import Icon from "@/components/AppIcon"
import Image from "@/components/AppImage"
import { TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { formatMoney } from "@/lib/format"
import { buildSearchTarget, matchesLooseSearch } from "@/lib/search-utils"
import type { MenuCatalogData, CatalogItem } from "./menu.types"

interface Props {
  catalog: MenuCatalogData
  activeCategory: string
  searchQuery: string
  onSearchQueryChange: (value: string) => void
  onActiveCategoryChange: (value: string) => void
  onAddToCart?: (item: CatalogItem) => void
  disabled?: boolean
  emptyAction?: ReactNode
}

export function MenuCatalog({
  catalog,
  activeCategory,
  searchQuery,
  onSearchQueryChange,
  onActiveCategoryChange,
  onAddToCart,
  disabled,
  emptyAction,
}: Props) {
  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of catalog.items)
      counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1)
    return [
      {
        id: "all",
        name: "Tất cả",
        description: "Hiển thị toàn bộ món ăn",
        itemCount: catalog.items.length,
      },
      ...catalog.categories.map((category) => ({
        ...category,
        itemCount: counts.get(category.id) ?? 0,
      })),
    ]
  }, [catalog])
  const items = useMemo(
    () =>
      catalog.items
        .filter(
          (item) =>
            (activeCategory === "all" || activeCategory === item.category_id) &&
            matchesLooseSearch(
              buildSearchTarget(item.name, item.description),
              searchQuery
            )
        )
        .sort(
          (a, b) =>
            Number(b.is_available) - Number(a.is_available) ||
            a.sort_order - b.sort_order
        ),
    [catalog.items, activeCategory, searchQuery]
  )
  return (
    <section className="flex min-w-0 flex-1 flex-col overflow-hidden border-r border-border bg-card">
      <div className="border-b border-border p-3 sm:p-4">
        <h2 className="mb-4 text-xl font-semibold text-balance text-foreground">
          Thực đơn
        </h2>

        <div className="relative mb-4">
          <TextField
            type="search"
            name="menu-search"
            aria-label="Tìm món theo tên"
            autoComplete="off"
            placeholder="Tìm món theo tên…"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            className="w-full pr-10"
          />
          <Icon
            name="Search"
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
          />
        </div>

        <nav aria-label="Danh mục món ăn">
          <p className="mb-2 text-sm font-medium text-foreground">Danh mục</p>
          <div className="scrollbar-hide flex gap-2 overflow-x-auto overscroll-x-contain pb-2">
            {categories.map((category) => (
              <Button
                key={category.id}
                variant={activeCategory === category.id ? "default" : "outline"}
                size="sm"
                aria-pressed={activeCategory === category.id}
                onClick={() => onActiveCategoryChange(category.id)}
                className="h-auto w-50 shrink-0 flex-col items-stretch gap-1.5 overflow-hidden px-3 py-2.5 text-left"
              >
                <span className="flex min-w-0 items-center justify-between gap-2">
                  {category.id === "all" && (
                    <Icon name="LayoutGrid" size={14} aria-hidden="true" />
                  )}
                  <span className="flex-1 truncate font-medium">
                    {category.name}
                  </span>
                  <span className="shrink-0 text-xs">
                    {category.itemCount} món
                  </span>
                </span>
                {category.description && (
                  <span className="truncate text-xs">
                    {category.description}
                  </span>
                )}
              </Button>
            ))}
          </div>
        </nav>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-24 sm:p-4 sm:pb-24 lg:pb-4">
        {items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center p-4 text-center">
            <div className="mb-6 flex size-24 items-center justify-center rounded-full bg-muted/30 sm:size-32">
              <Icon
                name="UtensilsCrossed"
                size={56}
                aria-hidden="true"
                className="text-muted-foreground/50"
              />
            </div>
            <h2 className="mb-2 text-xl font-semibold text-foreground">
              Không có món nào
            </h2>
            <p className="mb-6 max-w-md text-sm text-pretty text-muted-foreground">
              Hãy chọn danh mục khác hoặc thay đổi từ khóa tìm kiếm.
            </p>
            {emptyAction}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11.25rem),1fr))] gap-3 sm:gap-4">
            {items.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                disabled={disabled}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function MenuItemCard({
  item,
  disabled,
  onAddToCart,
}: Pick<Props, "disabled" | "onAddToCart"> & { item: CatalogItem }) {
  return (
    <article
      className={`min-w-0 overflow-hidden rounded-lg border border-border bg-card transition-[opacity,transform,box-shadow] duration-150 motion-reduce:transition-none ${
        item.is_available ? "hover-scale" : ""
      }`}
    >
      <div className="relative">
        <div className="grid h-32 place-items-center overflow-hidden bg-muted sm:h-36">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              width={360}
              height={144}
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <Icon
              name="Utensils"
              size={32}
              aria-hidden="true"
              className="text-muted-foreground"
            />
          )}
        </div>
        <span className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-card px-2 py-1 text-xs font-medium text-card-foreground">
          <span
            aria-hidden="true"
            className={
              item.is_available
                ? "size-2 rounded-full bg-success"
                : "size-2 rounded-full bg-destructive"
            }
          />
          {item.is_available ? "Còn bán" : "Hết món"}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-2 p-3">
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-sm font-medium text-card-foreground">
            {item.name}
          </h2>
          {item.description ? (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {item.description}
            </p>
          ) : null}
        </div>
        <div className="mt-auto flex min-w-0 flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 font-semibold wrap-anywhere text-primary tabular-nums">
            {formatMoney(item.base_price)}
          </span>
          {onAddToCart && (
            <Button
              variant="default"
              size="sm"
              iconName="Plus"
              iconPosition="left"
              aria-label={`Thêm ${item.name} vào giỏ hàng`}
              onClick={() => onAddToCart(item)}
              disabled={!item.is_available || disabled}
              className="hover-scale shrink-0"
            >
              Thêm
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
