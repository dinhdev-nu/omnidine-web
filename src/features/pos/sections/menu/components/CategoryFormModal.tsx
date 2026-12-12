import React from "react"
import type { RefObject } from "react"

import Icon from "@/components/AppIcon"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import Button from "@/components/ui/ordering-button"
import { TextField } from "@/components/ui/form-field"
import { Spinner } from "@/components/ui/spinner"

interface CategoryFormModalProps {
  isOpen: boolean
  isSubmitting: boolean
  isEditing: boolean
  categoryName: string
  categoryDescription: string
  categorySortOrder: string
  categoryNameError?: string | null
  categorySortOrderError?: string | null
  onClose: () => void
  onSubmit: () => void
  onCategoryNameChange: (value: string) => void
  onCategoryDescriptionChange: (value: string) => void
  onCategorySortOrderChange: (value: string) => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  isSubmitting,
  isEditing,
  categoryName,
  categoryDescription,
  categorySortOrder,
  categoryNameError = null,
  categorySortOrderError = null,
  onClose,
  onSubmit,
  onCategoryNameChange,
  onCategoryDescriptionChange,
  onCategorySortOrderChange,
  returnFocusRef,
}) => {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/50"
        className="pos flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md flex-col gap-0 overflow-hidden rounded-lg border border-border bg-card p-0 shadow-xl sm:max-w-md"
        aria-busy={isSubmitting}
        onEscapeKeyDown={(event) => {
          if (isSubmitting) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (isSubmitting) event.preventDefault()
        }}
        onCloseAutoFocus={(event) => {
          const trigger = returnFocusRef?.current
          if (trigger?.isConnected) {
            event.preventDefault()
            trigger.focus()
          }
        }}
      >
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          onSubmit={(event) => {
            event.preventDefault()
            if (!isSubmitting) onSubmit()
          }}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border p-4 sm:p-6">
            <DialogHeader className="min-w-0 flex-1 flex-row items-center gap-3 text-left">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary">
                <Icon
                  name={isEditing ? "Edit" : "Plus"}
                  size={20}
                  color="white"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-xl leading-tight font-semibold text-pretty text-foreground">
                  {isEditing ? "Cập nhật danh mục" : "Thêm danh mục mới"}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {isEditing
                    ? "Cập nhật tên, mô tả và thứ tự của danh mục."
                    : "Nhập thông tin cho danh mục thực đơn mới."}
                </DialogDescription>
              </div>
            </DialogHeader>

            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={isSubmitting}
                aria-label="Đóng hộp thoại danh mục"
                className="shrink-0"
              >
                <Icon name="X" size={20} aria-hidden="true" />
              </Button>
            </DialogClose>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <TextField
              id="category-name"
              maxLength={120}
              name="categoryName"
              label="Tên danh mục"
              type="text"
              autoComplete="off"
              value={categoryName}
              onChange={(event) => onCategoryNameChange(event.target.value)}
              placeholder="Nhập tên danh mục"
              required
              error={categoryNameError}
            />

            <TextField
              id="category-description"
              maxLength={2000}
              name="categoryDescription"
              label="Mô tả"
              type="text"
              autoComplete="off"
              value={categoryDescription}
              onChange={(event) =>
                onCategoryDescriptionChange(event.target.value)
              }
              placeholder="Mô tả danh mục"
            />

            <TextField
              id="category-sort-order"
              name="categorySortOrder"
              label="Thứ tự hiển thị"
              type="number"
              inputMode="numeric"
              min={0}
              max={99999}
              step={1}
              value={categorySortOrder}
              onChange={(event) =>
                onCategorySortOrderChange(event.target.value)
              }
              placeholder="Ví dụ: 0"
              error={categorySortOrderError}
            />
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0 rounded-none bg-card p-4 sm:p-6">
            <DialogClose asChild>
              <Button
                variant="outline"
                disabled={isSubmitting}
                className="w-full sm:w-auto"
              >
                Hủy
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="default"
              disabled={isSubmitting}
              iconName={isSubmitting ? undefined : isEditing ? "Save" : "Plus"}
              iconPosition="left"
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2" role="status">
                  <Spinner className="size-4" />
                  Đang lưu…
                </span>
              ) : isEditing ? (
                "Cập nhật"
              ) : (
                "Thêm danh mục"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CategoryFormModal
