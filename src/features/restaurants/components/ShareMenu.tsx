import { Copy, QrCode } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { cn } from "@/lib/utils"
import { GUEST_RESTAURANTS_ROUTE_PATH } from "@/routes/paths"
import type { Restaurant } from "../restaurant.types"

export function ShareMenu({
  restaurant,
  pos,
}: {
  restaurant: Restaurant
  pos?: boolean
}) {
  const url = `${window.location.origin}${GUEST_RESTAURANTS_ROUTE_PATH}/${restaurant.slug}/menu`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Đã sao chép liên kết thực đơn.")
    } catch {
      toast.error("Hãy chọn và sao chép liên kết bên dưới.")
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Chia sẻ thực đơn ${restaurant.name}`}
        >
          <QrCode />
        </Button>
      </DialogTrigger>
      <DialogContent
        overlayClassName="z-[1500]"
        className={cn(
          "z-[1501] max-h-[90dvh] overflow-y-auto sm:max-w-md",
          pos && "pos"
        )}
      >
        <DialogHeader className="pr-9">
          <DialogTitle>Chia sẻ thực đơn</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            Khách có thể xem thực đơn của {restaurant.name}. Để gọi món, hãy
            quét mã QR tại bàn.
          </DialogDescription>
        </DialogHeader>
        <QRCodeSVG
          value={url}
          size={176}
          marginSize={4}
          className="mx-auto max-w-full"
          aria-label="Mã QR xem thực đơn"
        />
        <Input
          aria-label="Liên kết xem thực đơn"
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
        />
        <Button type="button" onClick={copyLink}>
          <Copy /> Sao chép liên kết
        </Button>
      </DialogContent>
    </Dialog>
  )
}
