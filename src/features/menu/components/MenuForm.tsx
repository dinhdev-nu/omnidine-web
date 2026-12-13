import { useRef, useState, type FormEvent } from "react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  ImageUploadField,
  type ImageSelection,
} from "@/features/media/ImageUploadField"
import { Textarea } from "@/components/ui/textarea"
import { formatMoney } from "@/lib/format"
import { menuFieldLabels, useMenuDraft } from "../hooks/useMenuDraft"
import { MenuFeedback } from "./MenuFeedback"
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
  const [image, setImage] = useState<ImageSelection>()
  const [errors, setErrors] = useState<Errors>({})
  const trigger = useRef<Element | null>(null)
  const { categories, save, saving, blocked, editingItem: currentItem } = menu
  const imageItem =
    currentItem ?? (editor.kind === "item" ? editor.original : undefined)
  const currentCategory = !item
    ? categories.find((c) => c.id === original?.id)
    : undefined
  const latest = currentItem ?? currentCategory
  const missing =
    !!currentItem?.deleted_at ||
    (!!original && !latest && !menu.loading && !menu.error)
  const { bind, field, conflicts, resolve, description } = useMenuDraft(
    latest ?? original,
    menu.query.category === "all" ? "" : menu.query.category
  )
  const category = bind("category")
  const cannotSave = blocked || missing || !!image || conflicts.length > 0
  const Icon = original ? Pencil : Plus

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (cannotSave) return
    const form = event.currentTarget
    const name = field("name").trim()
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
            original: currentItem,
            input: {
              ...shared,
              category_id,
              base_price,
              is_available: field("status") === "available",
            },
          })
        : await save({
            kind: "category",
            original: currentCategory,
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
                    field instanceof HTMLTextAreaElement ||
                    field instanceof HTMLSelectElement) &&
                  field.name in errors
                )
                  setErrors({ ...errors, [field.name]: undefined })
              }}
              className="grid min-w-0 gap-4 [&_[role=alert]]:text-red-700"
            >
              <TextField
                id={prefix + "-name"}
                {...bind("name")}
                label={item ? "Tên món ăn" : "Tên danh mục"}
                required
                autoComplete="off"
                error={errors.name}
                placeholder={"Nhập tên " + noun}
              />
              <div className="space-y-2">
                <label
                  htmlFor={prefix + "-description"}
                  className="text-sm font-medium"
                >
                  Mô tả
                </label>
                <Textarea
                  id={prefix + "-description"}
                  {...bind("description")}
                  rows={2}
                  className="max-h-36 border-border bg-background text-sm"
                  aria-invalid={!!errors.description}
                  aria-describedby={
                    errors.description
                      ? prefix + "-description-error"
                      : undefined
                  }
                  placeholder={"Mô tả " + noun}
                />
                {errors.description && (
                  <p
                    id={prefix + "-description-error"}
                    role="alert"
                    className="text-sm"
                  >
                    {errors.description}
                  </p>
                )}
              </div>
              {editor.kind === "item" && (
                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <TextField
                    id="menu-item-price"
                    {...bind("price")}
                    label="Giá (VNĐ)"
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    step={1}
                    error={errors.price}
                    placeholder="0"
                  />
                  <NativeSelect
                    id="menu-item-category"
                    {...category}
                    label="Danh mục"
                    required
                    wrapperClassName="min-w-0"
                    options={categories.map((c) => ({
                      value: c.id,
                      label: c.is_active ? c.name : c.name + " (đang ẩn)",
                    }))}
                    placeholder="Chọn danh mục"
                    value={
                      categories.some((c) => c.id === category.value)
                        ? category.value
                        : ""
                    }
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
                  {...bind("sortOrder")}
                  label="Thứ tự hiển thị"
                  inputMode="numeric"
                  min={0}
                  max={99999}
                  step={1}
                  placeholder="Ví dụ 0"
                  error={errors.sortOrder}
                />
                {editor.kind === "item" && (
                  <NativeSelect
                    id="menu-item-status"
                    {...bind("status")}
                    label="Trạng thái"
                  >
                    <option value="available">Đã bật</option>
                    <option value="unavailable">Tạm ngưng</option>
                  </NativeSelect>
                )}
              </div>
              {menu.canManage && imageItem && !imageItem.deleted_at && (
                <ImageUploadField
                  label="Ảnh món ăn"
                  src={imageItem.image_url}
                  disabled={blocked || !currentItem}
                  selection={image}
                  onSelect={setImage}
                  onUpload={(file) => menu.uploadImage(imageItem, file)}
                  onRefresh={menu.refreshImage}
                />
              )}
              <MenuFeedback menu={menu} />
              {missing ? (
                <p role="alert">
                  Không tìm thấy {noun} trong danh sách mới. Đóng hộp thoại và
                  kiểm tra lại thực đơn.
                </p>
              ) : (
                conflicts.length > 0 && (
                  <div className="space-y-2 rounded-lg border p-3 text-sm">
                    <p role="alert">
                      {conflicts.map((key) => menuFieldLabels[key]).join(", ")}{" "}
                      đã thay đổi ở nơi khác.
                      {conflicts.includes("price") &&
                        currentItem &&
                        " Giá đã lưu " +
                          formatMoney(currentItem.base_price) +
                          "."}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => resolve(false)}>
                        Dùng dữ liệu đã lưu
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resolve(true)}
                      >
                        Giữ bản nháp
                      </Button>
                    </div>
                  </div>
                )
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
              disabled={cannotSave}
              iconName={saving ? undefined : original ? "Save" : "Plus"}
            >
              {saving && !image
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
