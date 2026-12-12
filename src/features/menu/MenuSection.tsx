import { useState } from "react"
import Button from "@/components/ui/ordering-button"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import { Spinner } from "@/components/ui/spinner"
import ConfirmationDialog from "@/components/ui/confirmation-dialog"
import { useDesktop } from "@/hooks/useDesktop"
import { CategoryManager } from "./components/CategoryManager"
import { MenuForm, type Editor } from "./components/MenuForm"
import { MenuItems } from "./components/MenuItems"
import { useMenu, type MenuController, type MenuProps } from "./hooks/useMenu"
import type { MenuItem } from "./menu.types"

function Filters({ menu }: { menu: MenuController }) {
  const { query, filter, categories, canManage } = menu
  const [search, setSearch] = useState("")
  return (
    <form
      role="search"
      className="grid min-w-0 grid-cols-2 items-end gap-3 rounded-lg border bg-card p-3 sm:grid-cols-3 sm:p-4 xl:grid-cols-[1.5fr_1fr_1fr_auto]"
      onSubmit={(event) => {
        event.preventDefault()
        filter({ q: search.trim() })
      }}
    >
      <div className="flex min-w-0 items-end gap-1 max-xl:col-span-full">
        <TextField
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            if (!event.target.value && query.q) filter({ q: "" })
          }}
          label="Tìm món theo tên"
          maxLength={100}
          name="q"
          autoComplete="off"
          placeholder="Nhập tên món"
          wrapperClassName="min-w-0 flex-1"
        />
        <Button
          variant="outline"
          size="icon"
          type="submit"
          aria-label="Tìm món"
          title="Tìm món"
          iconName="Search"
        />
      </div>
      <NativeSelect
        name="availabilityFilter"
        label="Trạng thái bán"
        value={query.status}
        wrapperClassName="min-w-0"
        onChange={(e) => {
          const status = e.target.value
          if (
            status === "all" ||
            status === "available" ||
            status === "unavailable" ||
            (canManage && status === "archived")
          )
            filter({ status })
        }}
      >
        <option value="all">Tất cả</option>
        <option value="available">Đang bán</option>
        <option value="unavailable">Tạm ngưng</option>
        {canManage && <option value="archived">Đã lưu trữ</option>}
      </NativeSelect>
      <NativeSelect
        name="categoryFilter"
        label="Danh mục"
        value={query.category}
        wrapperClassName="min-w-0"
        onChange={(e) => filter({ category: e.target.value })}
      >
        <option value="all">Tất cả</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
            {!c.is_active && " (đang ẩn)"}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        name="pageSize"
        label="Số món mỗi trang"
        value={query.limit}
        wrapperClassName="hidden min-w-0 sm:block"
        onChange={(e) => filter({ limit: Number(e.target.value) })}
      >
        {[10, 25, 50, 100].map((size) => (
          <option value={size} key={size}>
            {size} món
          </option>
        ))}
      </NativeSelect>
    </form>
  )
}

export default function MenuSection(props: MenuProps) {
  const menu = useMenu(props)
  const desktop = useDesktop()
  const [grid, setGrid] = useState(false)
  const [editor, setEditor] = useState<Editor>()
  const [archive, setArchive] = useState<MenuItem>()
  const {
    categories,
    canManage,
    items,
    pagination,
    query,
    filter,
    saving,
    blocked,
    save,
    error,
    retryIn,
    loading,
    message,
    clearMessage,
  } = menu
  const available = items.filter((item) => item.is_available).length
  function edit(next?: Editor) {
    clearMessage()
    setEditor(next)
  }
  function confirmArchive(item?: MenuItem) {
    clearMessage()
    setArchive(item)
  }
  return (
    <div className="mx-auto max-w-7xl p-3 sm:p-6">
      <fieldset className="min-w-0 space-y-3 sm:space-y-4" disabled={saving}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground min-[360px]:text-xl sm:text-2xl">
            {canManage ? "Quản lý thực đơn" : "Tình trạng món"}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            {desktop && (
              <div
                className="flex rounded-lg bg-muted p-1"
                role="group"
                aria-label="Kiểu hiển thị thực đơn"
              >
                <Button
                  variant={grid ? "ghost" : "default"}
                  size="sm"
                  onClick={() => setGrid(false)}
                  iconName="Table"
                  aria-pressed={!grid}
                >
                  Bảng
                </Button>
                <Button
                  variant={grid ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setGrid(true)}
                  iconName="Grid3X3"
                  aria-pressed={grid}
                >
                  Lưới
                </Button>
              </div>
            )}
            {canManage && (
              <Button
                size="sm"
                className="max-[360px]:px-2 max-[360px]:text-xs max-[360px]:[&>svg]:hidden"
                disabled={blocked || !categories.length}
                iconName="Plus"
                onClick={() => edit({ kind: "item" })}
              >
                Thêm món mới
              </Button>
            )}
          </div>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={categories.length ? "outline" : "default"}
              className="max-[360px]:flex-1 max-[360px]:px-2 max-[360px]:text-xs max-[360px]:[&>svg]:hidden"
              size="sm"
              iconName="Plus"
              disabled={blocked}
              onClick={() => edit({ kind: "category" })}
            >
              Thêm danh mục
            </Button>
            <CategoryManager menu={menu} />
          </div>
        )}
        <Filters menu={menu} />
        {error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-card p-4"
          >
            <p>
              {error.status === 403
                ? "Bạn không còn quyền xem thực đơn."
                : "Không thể tải thực đơn. Hãy thử lại."}
            </p>
            <Button
              variant="outline"
              iconName="RefreshCw"
              disabled={loading || !!retryIn}
              onClick={menu.retry}
            >
              {retryIn ? "Thử lại sau " + retryIn + "s" : "Thử lại"}
            </Button>
          </div>
        ) : !pagination || (!categories.length && loading) ? (
          <div role="status" className="flex items-center gap-2 p-4">
            <Spinner />
            Đang tải thực đơn…
          </div>
        ) : (
          <>
            <div
              className="flex flex-wrap items-center justify-between gap-2 text-sm"
              role="status"
            >
              <span className="min-w-0 wrap-anywhere">
                {pagination.total} món{query.q && " khớp “" + query.q + "”"}
              </span>
              {query.status !== "archived" && items.length > 0 && (
                <span>
                  Trang này · {available} đang bán · {items.length - available}{" "}
                  tạm ngưng
                </span>
              )}
            </div>
            <fieldset className="min-w-0" disabled={blocked}>
              <MenuItems
                menu={menu}
                grid={grid || !desktop}
                edit={(original) => edit({ kind: "item", original })}
                archive={confirmArchive}
              />
            </fieldset>
            {pagination.total_pages > 1 && (
              <nav
                className="flex flex-wrap items-center justify-center gap-2 sm:justify-end"
                aria-label="Phân trang thực đơn"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={query.page <= 1}
                  aria-label="Đến trang trước"
                  onClick={() => filter({ page: query.page - 1 })}
                >
                  Trước
                </Button>
                <span className="text-sm">
                  Trang {query.page}/{pagination.total_pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={query.page >= pagination.total_pages}
                  aria-label="Đến trang sau"
                  onClick={() => filter({ page: query.page + 1 })}
                >
                  Sau
                </Button>
              </nav>
            )}
          </>
        )}
        {message && !editor && !archive && (
          <p role="alert" className="text-sm">
            {message}
          </p>
        )}
      </fieldset>
      {canManage && editor && (
        <MenuForm editor={editor} menu={menu} close={() => edit()} />
      )}
      {canManage && archive && (
        <ConfirmationDialog
          className="pos"
          isOpen
          title="Lưu trữ món ăn"
          variant="danger"
          icon="Package"
          confirmText="Lưu trữ"
          message={
            "Gỡ “" +
            archive.name +
            "” khỏi thực đơn. Đơn đã nhận vẫn giữ nguyên thông tin món."
          }
          isLoading={saving}
          onClose={() => confirmArchive()}
          onConfirm={async () => {
            if (!blocked && (await save({ kind: "archive", item: archive })))
              confirmArchive()
          }}
        >
          {message && (
            <p role="alert" className="mt-2 font-medium">
              {message}
            </p>
          )}
        </ConfirmationDialog>
      )}
    </div>
  )
}
