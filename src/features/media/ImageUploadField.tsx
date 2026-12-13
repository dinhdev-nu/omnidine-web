import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { ImageIcon, Upload } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toAppError } from "@/services/core/error"

export interface ImageSelection {
  file: File
  replaces: string | null
}

interface Props {
  label: string
  src: string | null
  selection?: ImageSelection
  onSelect: (selection?: ImageSelection) => void
  disabled: boolean
  onUpload: (file: File) => Promise<boolean>
  onRefresh: () => void
}

const uncertain =
  "Chưa xác nhận được kết quả. Hãy kiểm tra ảnh hiện tại trước khi thử lại."
const accepted = ["image/jpeg", "image/png", "image/webp"]
const invalidImage = "Chọn ảnh JPEG, PNG hoặc WebP hợp lệ."
const tooLarge = "Ảnh quá lớn. Vui lòng chọn ảnh tối đa 5 MiB."

function uploadError(cause: unknown, previous: string | null) {
  const { status, reason } = toAppError(cause)
  if (status === 413) return tooLarge
  if (status === 400) return invalidImage
  if (status === 403 || status === 404)
    return "Không còn quyền cập nhật ảnh hoặc mục này đã được lưu trữ."
  if (reason === "IMAGE_CHANGED")
    return "Ảnh đã thay đổi. Hãy kiểm tra ảnh hiện tại trước khi chọn lại."
  if (reason === "DEPENDENCY_UNAVAILABLE")
    return "Dịch vụ tải ảnh hiện không khả dụng. Vui lòng thử lại sau."
  return { previous }
}

export function ImageUploadField({
  label,
  src,
  selection,
  onSelect,
  disabled,
  onUpload,
  onRefresh,
}: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const preview = useRef<HTMLImageElement>(null)
  const [issue, setIssue] = useState<string | { previous: string | null }>("")
  const recheck = typeof issue !== "string" && issue.previous === src
  const error = typeof issue === "string" ? issue : recheck ? uncertain : ""
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const changed = !sending && selection && selection.replaces !== src
  const description =
    id + "-hint" + (error || changed ? " " + id + "-error" : "")

  // Removing the picker leaves focus on the body or the Radix dialog.
  // Never override a control the user has focused while the image loads.
  useLayoutEffect(() => {
    if (!restoreFocus.current) return
    const focused = document.activeElement
    if (
      !document.hasFocus() ||
      (focused !== document.body &&
        focused !== action.current?.closest('[role="dialog"]'))
    ) {
      restoreFocus.current = false
      return
    }
    if (!action.current || action.current.matches(":disabled")) return
    restoreFocus.current = false
    action.current.focus()
  }, [selection, ready, disabled, sending])

  useEffect(() => {
    if (!preview.current || !selection) return
    const url = URL.createObjectURL(selection.file)
    preview.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [selection])

  function choose(file?: File) {
    setReady(false)
    if (file && (!file.size || !accepted.includes(file.type)))
      return setIssue(invalidImage)
    if (file && file.size > 5 * 1024 * 1024) return setIssue(tooLarge)
    setIssue("")
    restoreFocus.current = true
    onSelect(file ? { file, replaces: src } : undefined)
  }

  async function confirm() {
    if (!selection || !ready || changed || disabled || sending) return
    setSending(true)
    try {
      if (await onUpload(selection.file)) choose()
    } catch (cause) {
      choose()
      setIssue(uploadError(cause, selection.replaces))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-w-0 space-y-2 text-sm" aria-busy={sending}>
      <label id={id + "-label"} htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-14 rounded-lg after:rounded-lg">
          <AvatarImage
            className="rounded-lg"
            src={src ?? undefined}
            alt={label + " hiện tại"}
          />
          <AvatarFallback className="rounded-lg">
            <ImageIcon className="size-5" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 space-y-1">
          <input
            ref={input}
            id={id}
            name="file"
            type="file"
            hidden
            accept={accepted.join(",")}
            disabled={disabled || !!selection}
            aria-describedby={description}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ""
              if (file) choose(file)
            }}
          />
          {!selection && (
            <Button
              ref={action}
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-describedby={id + "-label " + description}
              onClick={() => input.current?.click()}
            >
              <Upload aria-hidden="true" />
              {src ? "Đổi ảnh" : "Chọn ảnh"}
            </Button>
          )}
          <p id={id + "-hint"} className="text-xs text-muted-foreground">
            JPEG, PNG hoặc WebP, tối đa 5 MiB.
          </p>
        </div>
      </div>
      {selection && (
        <>
          <div className="flex items-center gap-3">
            <img
              ref={preview}
              alt="Ảnh đã chọn"
              className="size-14 shrink-0 rounded-lg object-cover"
              onLoad={() => setReady(true)}
              onError={() => {
                choose()
                setIssue(invalidImage)
              }}
            />
            <div className="min-w-0">
              <p className="truncate">{selection.file.name}</p>
              <p className="text-xs text-muted-foreground">
                Tải ảnh lên hoặc hủy chọn trước khi lưu thông tin.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={action}
              type="button"
              size="sm"
              disabled={disabled || !ready || changed || sending}
              onClick={() => void confirm()}
            >
              {sending && <Spinner />}
              {sending ? "Đang tải ảnh…" : "Tải ảnh lên"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={sending}
              onClick={() => choose()}
            >
              Hủy chọn
            </Button>
          </div>
        </>
      )}
      {(changed || error) && (
        <p id={id + "-error"} role="alert" className="text-destructive">
          {changed
            ? "Ảnh hiện tại đã thay đổi. Hãy hủy chọn và kiểm tra lại ảnh."
            : error}
        </p>
      )}
      {typeof issue !== "string" && !recheck && (
        <p role="status" className="text-muted-foreground">
          Ảnh hiện tại đã thay đổi. Hãy kiểm tra trước khi tải ảnh khác.
        </p>
      )}
      {recheck && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            restoreFocus.current = true
            onRefresh()
          }}
        >
          Kiểm tra lại ảnh
        </Button>
      )}
    </div>
  )
}
