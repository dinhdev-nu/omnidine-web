import { useRef, type ReactNode, type RefObject } from "react"

import Icon, { type AppIconName } from "@/components/AppIcon"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

import Button from "@/components/ui/ordering-button"
import { Spinner } from "@/components/ui/spinner"

interface ConfirmationDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: "default" | "danger" | "warning" | "success"
  icon?: AppIconName
  isLoading?: boolean
  confirmDisabled?: boolean
  children?: ReactNode
  className?: string
  returnFocusRef?: RefObject<HTMLElement | null>
}

const variantStyles = {
  success: {
    iconWrapper: "bg-success text-slate-950",
    confirmButton: "success" as const,
  },
  danger: {
    iconWrapper: "bg-destructive/10 text-destructive",
    confirmButton: "error" as const,
  },
  warning: {
    iconWrapper: "bg-warning text-slate-950",
    confirmButton: "warning" as const,
  },
  default: {
    iconWrapper: "bg-primary text-primary-foreground",
    confirmButton: "default" as const,
  },
}

const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  variant = "default",
  icon = "AlertCircle",
  isLoading = false,
  confirmDisabled = false,
  children,
  className,
  returnFocusRef,
}: ConfirmationDialogProps) => {
  const styles = variantStyles[variant]
  const fallbackReturnFocusRef = useRef<HTMLElement | null>(null)
  const handleClose = () => {
    if (!isLoading) onClose()
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        overlayClassName="z-[1300] bg-black/50 backdrop-blur-sm"
        className={cn(
          "z-[1301] w-[calc(100%-2rem)] max-w-md gap-0 overflow-x-hidden overflow-y-auto p-0 sm:max-w-md",
          className
        )}
        onEscapeKeyDown={(event) => {
          if (isLoading) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (isLoading) event.preventDefault()
        }}
        onOpenAutoFocus={() => {
          const active = document.activeElement
          fallbackReturnFocusRef.current =
            active instanceof HTMLElement ? active : null
        }}
        onCloseAutoFocus={(event) => {
          const trigger =
            returnFocusRef?.current ?? fallbackReturnFocusRef.current
          if (trigger?.isConnected) {
            event.preventDefault()
            trigger.focus()
          }
        }}
      >
        <div className="flex min-w-0 items-center justify-between gap-3 border-b border-border p-4 sm:p-6">
          <div className="flex min-w-0 items-center gap-3">
            <div
              aria-hidden="true"
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg",
                styles.iconWrapper
              )}
            >
              <Icon name={icon} size={20} aria-hidden="true" />
            </div>
            <DialogTitle className="min-w-0 text-xl text-pretty text-foreground">
              {title}
            </DialogTitle>
          </div>

          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Đóng hộp thoại"
              disabled={isLoading}
              className="hover-scale shrink-0"
            >
              <Icon name="X" size={20} aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>

        <div className="p-4 sm:p-6">
          <DialogDescription className="leading-relaxed break-words">
            {message}
          </DialogDescription>
          {children}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-border bg-card p-4 sm:flex-row sm:justify-end sm:p-6">
          <DialogClose asChild>
            <Button
              variant="outline"
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              {cancelText}
            </Button>
          </DialogClose>
          <Button
            variant={styles.confirmButton}
            onClick={onConfirm}
            disabled={isLoading || confirmDisabled}
            aria-busy={isLoading}
            className="w-full sm:w-auto"
          >
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <Spinner className="size-4" />
                Đang xử lý…
              </span>
            ) : (
              confirmText
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ConfirmationDialog
