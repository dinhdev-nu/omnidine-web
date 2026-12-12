import { Archive, Globe, ReceiptText } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import ConfirmationDialog from "@/components/ui/confirmation-dialog"
import { Spinner } from "@/components/ui/spinner"
import type { Restaurant } from "./restaurant.types"

interface Props {
  restaurant: Restaurant
  disabled: boolean
  action: string | null
  publish: (value: boolean) => Promise<boolean>
  receive: (value: boolean) => Promise<boolean>
}

export function RestaurantChannels({
  restaurant,
  disabled,
  action,
  publish,
  receive,
}: Props) {
  const controls = [
    {
      key: "publish",
      title: "Thực đơn công khai",
      icon: Globe,
      active: restaurant.is_published,
      help: "Khách có thể xem thực đơn qua liên kết hoặc mã QR.",
      enable: "Công khai thực đơn",
      disable: "Ẩn thực đơn",
      run: publish,
    },
    {
      key: "receiving",
      title: "Nhận đơn mới",
      icon: ReceiptText,
      active: restaurant.accepts_orders,
      help: "Áp dụng cho POS và mã QR tại bàn. Khi tắt, bạn vẫn có thể xử lý đơn đang mở.",
      enable: "Bật nhận đơn",
      disable: "Tắt nhận đơn",
      run: receive,
    },
  ]
  return (
    <section
      id="restaurant-channels"
      tabIndex={-1}
      aria-label="Trạng thái vận hành"
      className="scroll-mt-24 border-y"
    >
      {!restaurant.is_published && !restaurant.accepts_orders && (
        <p className="pt-4 text-sm text-muted-foreground">
          Bạn có thể bật từng tùy chọn riêng khi có ít nhất một món đang bán.
        </p>
      )}
      {controls.map(
        ({ key, icon: Icon, title, active, help, enable, disable, run }) => (
          <div
            key={key}
            className="flex min-w-0 flex-col gap-3 border-b py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h2 className="flex items-center gap-2 text-base font-medium">
                  <Icon className="size-4" aria-hidden="true" />
                  {title}
                </h2>
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={
                      active
                        ? "size-2 rounded-full bg-success"
                        : "size-2 rounded-full bg-muted-foreground"
                    }
                  />
                  {active ? "Đang bật" : "Đang tắt"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground sm:pl-6">{help}</p>
            </div>
            <Button
              type="button"
              className="w-full sm:w-auto sm:min-w-44 sm:px-4"
              variant={active ? "outline" : "default"}
              disabled={disabled}
              onClick={() => void run(!active)}
            >
              {action === key && <Spinner />}
              {active ? disable : enable}
            </Button>
          </div>
        )
      )}
    </section>
  )
}

export function ArchiveRestaurant({
  name,
  disabled,
  saving,
  archive,
}: {
  name: string
  disabled: boolean
  saving: boolean
  archive: () => Promise<boolean>
}) {
  const [open, setOpen] = useState(false)
  async function confirm() {
    if (saving) return
    if (disabled) return setOpen(false)
    await archive()
    setOpen(false)
  }
  return (
    <section
      id="restaurant-archive"
      tabIndex={-1}
      className="flex scroll-mt-24 flex-wrap items-center justify-between gap-4 border-t pt-5"
    >
      <div className="max-w-xl">
        <h2 className="font-semibold">Lưu trữ nhà hàng</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ngừng bán và ẩn thực đơn. Dữ liệu đã lưu vẫn được giữ lại.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        className="text-destructive"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Archive />
        Lưu trữ nhà hàng
      </Button>
      <ConfirmationDialog
        className="analysis-reporting text-foreground"
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={() => void confirm()}
        isLoading={saving}
        variant="danger"
        title="Lưu trữ nhà hàng?"
        message={`Bạn sắp lưu trữ “${name}”. Nhà hàng sẽ ngừng hoạt động và không thể khôi phục. Hãy hoàn tất các đơn đang mở trước khi tiếp tục.`}
        confirmText="Xác nhận lưu trữ"
      />
    </section>
  )
}
