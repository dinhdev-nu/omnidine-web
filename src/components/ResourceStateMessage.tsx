import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { ResourceState } from "@/hooks/useResource"

export function ResourceStateMessage({
  label,
  resource,
}: {
  label: string
  resource: Omit<ResourceState<unknown>, "data">
}) {
  const { error, retryable, retryIn, refresh, loading } = resource
  if (!error)
    return (
      <output className="flex items-center justify-center gap-2 py-12">
        <Spinner />
        Đang tải {label}…
      </output>
    )
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 text-sm"
    >
      <span>
        {error.status === 404
          ? "Không tìm thấy " + label + "."
          : error.status === 403
            ? "Bạn không còn quyền xem " + label + "."
            : "Chưa thể cập nhật " + label + "."}
      </span>
      {retryable && (
        <Button
          type="button"
          variant="outline"
          disabled={loading || !!retryIn}
          onClick={() => void refresh()}
        >
          {retryIn ? "Thử lại sau " + retryIn + "s" : "Thử lại"}
        </Button>
      )}
    </div>
  )
}
