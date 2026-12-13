import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { getRetryIn, recordRateLimit, watchReadLimit } from "@/hooks/read-limit"
import { useCooldown } from "@/hooks/useCooldown"
import { isOutcomeUnknown, toAppError } from "@/services/core/error"
import type { AppError } from "@/services/core/types"

export interface StatusChange {
  label: string
  target: string
  danger: boolean
  description: string
  submit: (reason: string) => Promise<string>
}

function failureMessage(error: AppError) {
  if (error.reason === "ADMIN_TARGET_FORBIDDEN")
    return "Không thể thay đổi trạng thái tài khoản quản trị viên."
  if (error.reason === "USER_STATUS_CHANGED")
    return "Trạng thái tài khoản đã thay đổi. Hãy kiểm tra lại."
  if (error.status === 403) return "Bạn không còn quyền thay đổi trạng thái."
  if (error.status === 404)
    return "Không tìm thấy bản ghi. Hãy kiểm tra lại danh sách."
  if (isOutcomeUnknown(error))
    return "Chưa xác định được kết quả. Kiểm tra lại trạng thái trước khi thao tác tiếp."
  return "Chưa thể cập nhật trạng thái. Hãy kiểm tra lại danh sách."
}

export function AdminStatusDialog({
  action,
  trigger,
  heading,
  stale,
  loading,
  isCurrent,
  rateKey,
  generation,
  close,
  finish,
}: {
  action: StatusChange
  trigger: HTMLButtonElement
  heading: RefObject<HTMLHeadingElement | null>
  stale: boolean
  loading: boolean
  isCurrent: () => boolean
  rateKey: string
  generation: number
  close: () => void
  finish: (success: boolean, message: string) => void
}) {
  const id = useId()
  const [reason, setReason] = useState("")
  const [saving, setSaving] = useState(false)
  const sending = useRef(false)
  const [initialCooldown] = useState(() => getRetryIn(rateKey, generation))
  const { seconds, start } = useCooldown(initialCooldown)
  useLayoutEffect(
    () => watchReadLimit(rateKey, generation, start),
    [rateKey, generation, start]
  )
  const size = [...reason.trim()].length
  const invalid = size > 500 || (reason.length > 0 && !size)
  const blocked = !size || invalid || saving || !!seconds || stale || loading

  async function submit() {
    if (
      blocked ||
      sending.current ||
      !isCurrent() ||
      getRetryIn(rateKey, generation)
    )
      return
    sending.current = true
    setSaving(true)
    try {
      const message = await action.submit(reason.trim())
      if (isCurrent()) finish(true, message)
    } catch (cause) {
      const error = toAppError(cause)
      if (error.status === 429) {
        // The quota belongs to the original admin and operation, even after navigation.
        recordRateLimit(rateKey, error.retryAfter ?? 60, generation)
        if (!isCurrent()) return
        sending.current = false
        setSaving(false)
      } else if (isCurrent()) {
        finish(false, failureMessage(error))
      }
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !sending.current) close()
      }}
    >
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (trigger.isConnected && !trigger.disabled) trigger.focus()
          else heading.current?.focus()
        }}
      >
        <DialogTitle>{action.label}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          <strong className="mb-1 block text-foreground">
            {action.target}
          </strong>
          {action.description}
        </DialogDescription>
        <form
          className="min-w-0 space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <label htmlFor={id} className="font-medium">
            Lý do
          </label>
          <Textarea
            id={id}
            name="reason"
            required
            className="mt-2 max-h-44 border-muted-foreground"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            readOnly={saving}
            aria-invalid={invalid}
            aria-describedby={id + "-hint"}
          />
          <p id={id + "-hint"} className="text-sm">
            {invalid
              ? "Nhập lý do từ 1 đến 500 ký tự, bỏ qua khoảng trắng ở hai đầu."
              : size + "/500 ký tự"}
          </p>
          {stale && !saving && (
            <p role="alert">
              Dữ liệu đã thay đổi hoặc không còn khả dụng. Hãy đóng hộp thoại và
              kiểm tra lại.
            </p>
          )}
          {!!seconds && (
            <p role="status">Vui lòng thử lại sau {seconds} giây.</p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={close}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant={action.danger ? "error" : "default"}
              disabled={blocked}
            >
              {saving ? "Đang cập nhật…" : "Xác nhận"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
