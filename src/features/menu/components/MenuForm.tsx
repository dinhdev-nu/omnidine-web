import { useRef, useState, type FormEvent } from "react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { Pencil, Plus } from "lucide-react"
import type { MenuController } from "../hooks/useMenu"
import type { MenuItem, MenuCategory } from "../menu.types"

export type Editor =
  | { kind: "item"; original?: MenuItem }
  | { kind: "category"; original?: MenuCategory }

interface Props {
  editor: Editor
  menu: MenuController
  close: () => void
}

type Errors = Partial<
  Record<"name" | "price" | "category" | "sortOrder" | "description", string>
>

export function MenuForm({ editor, menu, close }: Props) {
  const item = editor.kind === "item"
  const original = editor.original
  const prefix = item ? "menu-item" : "category"
  const noun = item ? "món ăn" : "danh mục"
  const [errors, setErrors] = useState<Errors>({})
  const trigger = useRef<Element | null>(null)
  const [category, setCategory] = useState(
    editor.kind === "item"
      ? (editor.original?.category_id ??
          (menu.query.category !== "all" ? menu.query.category : ""))
      : ""
  )
  const { categories, save, saving, blocked, message } = menu
  const Icon = original ? Pencil : Plus

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked) return
    const form = event.currentTarget
    const data = new FormData(form)
    const field = (key: string) => String(data.get(key) ?? "").trim()
    const name = field("name")
    const description = field("description") || null
    const order = field("sortOrder")
    const sort_order = order ? Number(order) : undefined
    const category_id = field("category")
    const base_price = Number(field("price"))
    const problems: Errors = {}
    const limit = item ? 150 : 120
    if (!name) problems.name = "Vui lòng nhập tên " + noun + "."
    else if (Array.from(name).length > limit)
      problems.name = "Tên quá " + limit + " ký tự."
    if (description && Array.from(description).length > 2000)
      problems.description = "Mô tả tối đa 2.000 ký tự."
    if (item) {
      if (!Number.isSafeInteger(base_price) || base_price <= 0)
        problems.price = "Giá phải là số nguyên lớn hơn 0."
      if (!categories.some((c) => c.id === category_id))
        problems.category = "Vui lòng chọn danh mục."
    }
    if (
      sort_order !== undefined &&
      (!Number.isInteger(sort_order) || sort_order < 0 || sort_order > 99999)
    )
      problems.sortOrder = "Nhập số nguyên từ 0 đến 99999."
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      const control = form.elements.namedItem(first)
      if (control instanceof HTMLElement) control.focus()
      return
    }
    const shared = { name, description, sort_order }
    const ok =
      editor.kind === "item"
        ? await save({
            kind: "item",
            original: editor.original,
            input: {
              ...shared,
              category_id,
              base_price,
              is_available: field("status") === "available",
            },
          })
        : await save({
            kind: "category",
            original: editor.original,
            input: shared,
          })
    if (ok) close()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) close()
      }}
    >
      <DialogContent
        className="pos flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-lg bg-card p-0 sm:max-w-lg"
        overlayClassName="bg-black/50"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          if (
            trigger.current instanceof HTMLElement &&
            trigger.current.isConnected
          ) {
            event.preventDefault()
            trigger.current.focus()
          }
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          trigger.current = document.activeElement
          document.getElementById(prefix + "-name")?.focus()
        }}
      >
        <form
          noValidate
          onSubmit={submit}
          aria-busy={saving}
          className="flex min-h-0 flex-col"
        >
          <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-6 [@media(max-height:500px)]:py-1">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Icon size={20} aria-hidden="true" />
            </span>
            <DialogTitle className="flex-1 text-lg font-semibold">
              {original
                ? "Cập nhật " + noun
                : item
                  ? "Thêm món mới"
                  : "Thêm danh mục mới"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Nhập thông tin {noun} và lưu thay đổi.
            </DialogDescription>
            <DialogClose asChild>
              <Button
                size="icon"
                variant="ghost"
                iconName="X"
                disabled={saving}
                aria-label="Đóng hộp thoại"
              />
            </DialogClose>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:px-6">
            <fieldset
              disabled={saving}
              onChange={(event) => {
                const field = event.target
                if (
                  (field instanceof HTMLInputElement ||
                    field instanceof HTMLSelectElement) &&
                  field.name in errors
                )
                  setErrors({ ...errors, [field.name]: undefined })
              }}
              className="grid min-w-0 gap-4"
            >
              <TextField
                id={prefix + "-name"}
                name="name"
                label={item ? "Tên món ăn" : "Tên danh mục"}
                required
                autoComplete="off"
                defaultValue={original?.name}
                error={errors.name}
                placeholder={"Nhập tên " + noun}
              />
              <TextField
                id={prefix + "-description"}
                name="description"
                label="Mô tả"
                autoComplete="off"
                defaultValue={original?.description ?? ""}
                error={errors.description}
                placeholder={"Mô tả " + noun}
              />
              {editor.kind === "item" && (
                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <TextField
                    id="menu-item-price"
                    name="price"
                    label="Giá (VNĐ)"
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    step={1}
                    defaultValue={editor.original?.base_price}
                    error={errors.price}
                    placeholder="0"
                  />
                  <NativeSelect
                    id="menu-item-category"
                    name="category"
                    label="Danh mục"
                    required
                    wrapperClassName="min-w-0"
                    options={categories.map((c) => ({
                      value: c.id,
                      label: c.is_active ? c.name : c.name + " (đang ẩn)",
                    }))}
                    placeholder="Chọn danh mục"
                    value={
                      categories.some((c) => c.id === category) ? category : ""
                    }
                    onChange={(event) => setCategory(event.target.value)}
                    error={errors.category}
                  />
                </div>
              )}
              <div
                className={
                  item ? "grid min-w-0 gap-4 sm:grid-cols-2" : undefined
                }
              >
                <TextField
                  id={prefix + "-sort-order"}
                  type="number"
                  name="sortOrder"
                  label="Thứ tự hiển thị"
                  inputMode="numeric"
                  min={0}
                  max={99999}
                  step={1}
                  defaultValue={original?.sort_order}
                  placeholder="Ví dụ 0"
                  error={errors.sortOrder}
                />
                {editor.kind === "item" && (
                  <NativeSelect
                    id="menu-item-status"
                    name="status"
                    label="Trạng thái"
                    defaultValue={
                      editor.original?.is_available === false
                        ? "unavailable"
                        : "available"
                    }
                  >
                    <option value="available">Đang bán</option>
                    <option value="unavailable">Tạm ngưng</option>
                  </NativeSelect>
                )}
              </div>
              {message && (
                <p role="alert" className="text-sm font-medium">
                  {message}
                </p>
              )}
              {menu.error && (
                <p role="alert">
                  Chưa thể tải lại dữ liệu. Hãy đóng hộp thoại để thử lại.
                </p>
              )}
            </fieldset>
          </div>
          <DialogFooter className="mx-0 mb-0 shrink-0 flex-row justify-end rounded-none bg-card p-4 [@media(max-height:500px)]:py-1">
            <DialogClose asChild>
              <Button variant="outline" disabled={saving}>
                Hủy
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={blocked}
              iconName={saving ? undefined : original ? "Save" : "Plus"}
            >
              {saving
                ? "Đang lưu…"
                : original
                  ? "Cập nhật"
                  : item
                    ? "Thêm mới"
                    : "Thêm danh mục"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
