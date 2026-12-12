import { Dialog, DialogContent } from "@/components/ui/dialog"
import { MenuItemDetailsFields } from "./MenuItemDetailsFields"
import { MenuItemModalFooter } from "./MenuItemModalFooter"
import { MenuItemModalHeader } from "./MenuItemModalHeader"
import type { MenuItemModalProps } from "./menu-item-modal.types"

function MenuItemModal({
  isOpen,
  isLoading,
  isEditing,
  item,
  categories,
  errors,
  onClose,
  onSave,
  onFieldChange,
  returnFocusRef,
}: MenuItemModalProps) {
  const categoryOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.is_active ? cat.name : `${cat.name} (đang ẩn)`,
  }))

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/50"
        className="pos flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg flex-col gap-0 overflow-hidden rounded-lg border border-border bg-card p-0 shadow-xl sm:max-w-lg"
        aria-busy={isLoading}
        onEscapeKeyDown={(event) => {
          if (isLoading) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (isLoading) event.preventDefault()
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
            if (!isLoading) onSave()
          }}
        >
          <MenuItemModalHeader isEditing={isEditing} isLoading={isLoading} />

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <MenuItemDetailsFields
              formData={item}
              categoryOptions={categoryOptions}
              errors={errors}
              onFieldChange={onFieldChange}
            />
          </div>

          <MenuItemModalFooter isLoading={isLoading} isEditing={isEditing} />
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default MenuItemModal
