import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import Button from "@/components/ui/ordering-button"
import ConfirmationDialog from "@/components/ui/confirmation-dialog"
import type { MenuController } from "../hooks/useMenu"
import type { MenuCategory } from "../menu.types"
import { MenuFeedback } from "./MenuFeedback"
import { MenuForm } from "./MenuForm"

type Action = { kind: "edit" | "remove" | "visibility"; category: MenuCategory }

export function CategoryManager({ menu }: { menu: MenuController }) {
  const { categories, saving, blocked, save, clearMessage } = menu
  const [action, setAction] = useState<Action>()
  const [open, setOpen] = useState(false)
  function select(next?: Action) {
    clearMessage()
    setAction(next)
  }
  const stale =
    !!action &&
    !menu.loading &&
    !menu.error &&
    !categories.some(
      (c) =>
        c.id === action.category.id &&
        c.updated_at === action.category.updated_at
    )
  async function confirm() {
    if (!action || action.kind === "edit" || blocked || stale) return
    if (await save({ kind: action.kind, category: action.category })) select()
  }
  const remove = action?.kind === "remove"
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!saving) {
          setOpen(value)
          select()
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          iconName="Settings"
          className="max-[360px]:flex-1 max-[360px]:px-2 max-[360px]:text-xs max-[360px]:[&>svg]:hidden"
        >
          Quản lý danh mục
        </Button>
      </DialogTrigger>
      <DialogContent
        className="pos flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-lg bg-card p-0 sm:max-w-xl"
        overlayClassName="bg-black/50"
      >
        <div className="border-b p-4 pr-12">
          <DialogTitle className="text-lg font-semibold">
            Quản lý danh mục
          </DialogTitle>
          <DialogDescription>
            Danh mục ẩn không nhận đặt món mới.
          </DialogDescription>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4">
          {!action && <MenuFeedback menu={menu} />}
          {!menu.error && categories.length === 0 && (
            <p>{menu.loading ? "Đang tải danh mục…" : "Chưa có danh mục."}</p>
          )}
          <fieldset disabled={blocked} className="min-w-0">
            <ul className="divide-y">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="flex flex-wrap items-center gap-2 py-3"
                >
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="font-semibold wrap-anywhere">
                      {category.name}
                    </p>
                    {category.description && (
                      <p className="line-clamp-2 text-sm wrap-anywhere">
                        {category.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-foreground">
                      {category.is_active ? "Đang bật" : "Đang ẩn"} · Thứ tự{" "}
                      {category.sort_order}
                    </p>
                  </div>
                  <div className="ml-auto flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Chỉnh sửa"
                      aria-label={"Chỉnh sửa danh mục " + category.name}
                      iconName="Edit"
                      onClick={() => select({ kind: "edit", category })}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      title={
                        category.is_active ? "Ẩn danh mục" : "Hiện danh mục"
                      }
                      aria-label={
                        (category.is_active
                          ? "Ẩn danh mục "
                          : "Hiện danh mục ") + category.name
                      }
                      iconName={category.is_active ? "EyeOff" : "Eye"}
                      onClick={() =>
                        category.is_active
                          ? select({ kind: "visibility", category })
                          : void save({ kind: "visibility", category })
                      }
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Xóa"
                      aria-label={"Xóa danh mục " + category.name}
                      iconName="Trash2"
                      className="text-red-700"
                      onClick={() => select({ kind: "remove", category })}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </fieldset>
        </div>
        {action?.kind === "edit" ? (
          <MenuForm
            menu={menu}
            editor={{ kind: "category", original: action.category }}
            close={() => select()}
          />
        ) : (
          action && (
            <ConfirmationDialog
              isOpen
              className="pos"
              isLoading={saving}
              confirmDisabled={blocked || stale}
              title={remove ? "Xóa danh mục" : "Ẩn danh mục"}
              message={
                remove
                  ? "Chỉ có thể xóa “" +
                    action.category.name +
                    "” khi không còn món chưa lưu trữ."
                  : "Danh mục “" +
                    action.category.name +
                    "” và các món bên trong sẽ không còn hiển thị để đặt mới."
              }
              onConfirm={confirm}
              onClose={() => select()}
              variant={remove ? "danger" : "warning"}
              icon={remove ? "Trash2" : "EyeOff"}
              confirmText={remove ? "Xóa" : "Vẫn ẩn"}
            >
              <MenuFeedback menu={menu} />
              {stale && (
                <p role="alert" className="text-sm text-red-700">
                  Danh mục đã thay đổi. Hãy kiểm tra lại trước khi tiếp tục.
                </p>
              )}
            </ConfirmationDialog>
          )
        )}
      </DialogContent>
    </Dialog>
  )
}
