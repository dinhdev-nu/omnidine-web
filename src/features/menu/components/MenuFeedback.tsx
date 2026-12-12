import Button from "@/components/ui/ordering-button"
import type { MenuController } from "../hooks/useMenu"

export function MenuFeedback({ menu }: { menu: MenuController }) {
  const { error, loading, message, retryIn, retry } = menu
  if (!error)
    return message ? (
      <p role="alert" className="mt-2 text-sm text-red-700">
        {message}
      </p>
    ) : null
  return (
    <div
      role="alert"
      className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-card p-3 text-sm"
    >
      <p>
        {error.status === 403
          ? "Bạn không còn quyền xem thực đơn."
          : "Không thể tải thực đơn. Hãy thử lại."}
      </p>
      <Button
        variant="outline"
        iconName="RefreshCw"
        disabled={loading || !!retryIn}
        onClick={retry}
      >
        {retryIn ? "Thử lại sau " + retryIn + "s" : "Thử lại"}
      </Button>
    </div>
  )
}
