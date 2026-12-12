import { useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { tableQrPath } from "@/routes/paths"
import type { DiningTable } from "../table.types"

interface Props {
  table: DiningTable
  isPublished: boolean
  onRotate: (expectedCode: string) => Promise<void> | undefined
  saving: boolean
  disabled: boolean
  issue: string
}

export function TableQrDialog({
  table,
  isPublished,
  onRotate,
  saving,
  disabled,
  issue,
}: Props) {
  const url = window.location.origin + tableQrPath(table.qr_code)
  const [message, setMessage] = useState("")
  const [expectedCode, setExpectedCode] = useState<string>()
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage("Đã sao chép liên kết.")
    } catch {
      setMessage("Hãy chọn liên kết phía trên và sao chép thủ công.")
    }
  }
  async function confirm() {
    if (!expectedCode) return
    await onRotate(expectedCode)
    setExpectedCode(undefined)
  }
  return (
    <>
      <DialogHeader className="min-w-0 pr-11">
        <DialogTitle className="text-lg font-semibold wrap-anywhere">
          Mã QR bàn {table.table_number}
        </DialogTitle>
        <DialogDescription>
          {expectedCode
            ? "Mã cũ sẽ hết hiệu lực. Hãy thay mã đã in tại bàn. Đơn đang mở vẫn được giữ nguyên."
            : !isPublished
              ? "Thực đơn chưa công khai. Bạn có thể chuẩn bị mã QR trước, nhưng cần công khai thực đơn để khách quét được mã."
              : !table.is_active
                ? "Bàn đã ngừng dùng. Bật lại bàn trước khi nhận đơn."
                : "Khách quét mã này để mở thực đơn tại bàn."}
        </DialogDescription>
      </DialogHeader>
      {!expectedCode && !issue && (
        <>
          <QRCodeSVG
            value={url}
            size={208}
            level="M"
            marginSize={4}
            aria-label={`Mã QR bàn ${table.table_number}`}
            className="mx-auto h-auto max-w-full"
          />
          <TextField
            aria-label="Liên kết QR bàn"
            value={url}
            readOnly
            onFocus={(event) => event.target.select()}
            className="border-muted-foreground"
          />
          {message && <p role="status">{message}</p>}
        </>
      )}
      {issue && (
        <p role="alert" className="text-red-700">
          {issue}
        </p>
      )}
      {expectedCode ? (
        <DialogFooter>
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => setExpectedCode(undefined)}
          >
            Hủy
          </Button>
          <Button disabled={disabled} variant="error" onClick={confirm}>
            {saving ? "Đang đổi…" : "Xác nhận đổi mã"}
          </Button>
        </DialogFooter>
      ) : (
        <DialogFooter>
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() => {
              setMessage("")
              setExpectedCode(table.qr_code)
            }}
          >
            Đổi mã QR
          </Button>
          <Button iconName="Copy" disabled={disabled || !!issue} onClick={copy}>
            Sao chép
          </Button>
        </DialogFooter>
      )}
    </>
  )
}
