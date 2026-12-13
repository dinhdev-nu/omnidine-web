import { useState } from "react"
import { Button } from "@/components/ui/button"

export function EndOrderReview({
  onConfirm,
  guest = false,
}: {
  onConfirm: () => void
  guest?: boolean
}) {
  const [verified, setVerified] = useState(false)
  return (
    <div className="space-y-2 border-t pt-3 text-sm">
      <label className="flex min-h-11 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-primary"
          checked={verified}
          onChange={(event) => setVerified(event.target.checked)}
        />
        {guest
          ? "Tôi đã kiểm tra đơn với nhân viên."
          : "Tôi đã đối chiếu với danh sách đơn và khách hàng."}
      </label>
      <p className="text-xs">
        Thao tác này chỉ xóa bản lưu trên thiết bị. Đơn đã gửi đến nhà hàng vẫn
        được giữ nguyên.
      </p>
      <Button
        variant="outline"
        type="button"
        disabled={!verified}
        onClick={onConfirm}
      >
        {guest ? "Xóa bản lưu" : "Kết thúc đối soát"}
      </Button>
    </div>
  )
}
