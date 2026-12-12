import { Archive, Utensils } from "lucide-react"
import Image from "@/components/AppImage"
import Button from "@/components/ui/ordering-button"
import { formatMoney } from "@/lib/format"
import type { MenuController } from "../hooks/useMenu"
import type { MenuItem } from "../menu.types"

interface Props {
  menu: MenuController
  grid: boolean
  edit: (item: MenuItem) => void
  archive: (item: MenuItem) => void
}

function Name({ item }: { item: MenuItem }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <Utensils
            className="size-5 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </div>
      <div className="min-w-0">
        <p className="line-clamp-2 font-medium wrap-anywhere" title={item.name}>
          {item.name}
        </p>
        {item.description && (
          <p
            className="line-clamp-2 text-xs wrap-anywhere text-foreground"
            title={item.description}
          >
            {item.description}
          </p>
        )}
      </div>
    </div>
  )
}

function Availability({ item, hidden }: { item: MenuItem; hidden: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-1 text-xs font-medium whitespace-nowrap">
      {item.deleted_at ? (
        <>
          <Archive size={14} aria-hidden="true" />
          Đã lưu trữ
        </>
      ) : (
        <>
          <span
            className={
              hidden
                ? "size-2 rounded-full bg-muted-foreground"
                : item.is_available
                  ? "size-2 rounded-full bg-success"
                  : "size-2 rounded-full bg-warning"
            }
            aria-hidden="true"
          />
          {!item.is_available
            ? "Tạm ngưng"
            : hidden
              ? "Ẩn theo danh mục"
              : "Đã bật"}
        </>
      )}
    </span>
  )
}

function Actions({
  menu,
  edit,
  archive,
  item,
}: Omit<Props, "grid"> & { item: MenuItem }) {
  if (item.deleted_at) return null
  const label = item.is_available ? "Tạm ngưng" : "Kích hoạt"
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <Button
        variant={item.is_available ? "outline" : "default"}
        size="sm"
        title={label}
        aria-label={label + " món " + item.name}
        onClick={() => void menu.save({ kind: "availability", item })}
      >
        {label}
      </Button>
      {menu.canManage && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => edit(item)}
            title="Chỉnh sửa"
            aria-label={"Chỉnh sửa món " + item.name}
            iconName="Edit"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => archive(item)}
            title="Lưu trữ"
            aria-label={"Lưu trữ món " + item.name}
          >
            <Archive className="size-4" aria-hidden="true" />
          </Button>
        </>
      )}
    </div>
  )
}

export function MenuItems({ grid, ...props }: Props) {
  const { items, categories, query, canManage } = props.menu
  const archived = query.status === "archived"
  const byId = new Map(categories.map((c) => [c.id, c]))
  function categoryName(id: string) {
    const category = byId.get(id)
    if (!category) return "Danh mục đã xóa"
    return category.is_active ? category.name : category.name + " (đang ẩn)"
  }
  if (!items.length)
    return (
      <div className="rounded-lg border bg-card p-6 text-center">
        {query.q || query.category !== "all" || query.status !== "all"
          ? "Không có món phù hợp với bộ lọc."
          : canManage && categories.length
            ? "Thêm món ăn đầu tiên để bắt đầu quản lý thực đơn."
            : "Chưa có món ăn nào."}
      </div>
    )
  if (grid)
    return (
      <ul
        aria-label="Danh sách món ăn"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        {items.map((item) => (
          <li
            key={item.id}
            className="flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 text-sm"
          >
            <Name item={item} />
            <p className="wrap-anywhere">{categoryName(item.category_id)}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-primary tabular-nums">
                {formatMoney(item.base_price)}
              </span>
              <Availability
                item={item}
                hidden={byId.get(item.category_id)?.is_active === false}
              />
            </div>
            {!archived && (
              <div className="border-t pt-2">
                <Actions {...props} item={item} />
              </div>
            )}
          </li>
        ))}
      </ul>
    )

  return (
    <div
      className="overflow-x-auto overscroll-x-contain rounded-lg border bg-card"
      role="region"
      tabIndex={0}
      aria-label="Bảng món ăn"
    >
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">Danh sách món ăn</caption>
        <thead className="border-b bg-muted/50">
          <tr className="[&>th]:p-3 [&>th]:font-medium">
            <th scope="col">Món ăn</th>
            <th scope="col">Danh mục</th>
            <th scope="col">Giá</th>
            <th scope="col">Trạng thái</th>
            <th className="max-xl:hidden" scope="col">
              Cập nhật
            </th>
            {!archived && (
              <th className="text-right" scope="col">
                Thao tác
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-muted/30 [&>td]:p-3">
              <td className="max-w-72 min-w-48">
                <Name item={item} />
              </td>
              <td className="max-w-44 min-w-24 wrap-anywhere">
                {categoryName(item.category_id)}
              </td>
              <td className="font-semibold whitespace-nowrap text-primary tabular-nums">
                {formatMoney(item.base_price)}
              </td>
              <td>
                <Availability
                  item={item}
                  hidden={byId.get(item.category_id)?.is_active === false}
                />
              </td>
              <td className="whitespace-nowrap max-xl:hidden">
                {new Date(item.updated_at).toLocaleDateString("vi-VN")}
              </td>
              {!archived && (
                <td className={canManage ? "min-w-56" : "min-w-32"}>
                  <Actions {...props} item={item} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
