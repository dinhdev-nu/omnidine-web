import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { AppError } from "@/services/core/types"

interface Props {
  label: string
  resource: {
    error: AppError | null
    loading: boolean
    retryIn: number
    refresh: () => Promise<unknown>
  }
}

export function PublicLoadState({ label, resource }: Props) {
  const { error, loading, retryIn, refresh } = resource
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground">
      {error ? (
        <>
          <div role="alert">
            <h1 className="text-xl font-semibold">
              {error.status === 404 || error.status === 400
                ? `Không tìm thấy ${label} công khai.`
                : `Không thể tải ${label}.`}
            </h1>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline">
              <Link to="/">Về trang chủ</Link>
            </Button>
            <Button
              type="button"
              onClick={() => void refresh()}
              disabled={loading || !!retryIn}
            >
              {loading
                ? "Đang tải…"
                : retryIn
                  ? `Thử lại sau ${retryIn}s`
                  : "Thử lại"}
            </Button>
          </div>
        </>
      ) : (
        <output className="flex items-center gap-3 text-sm">
          <Spinner aria-hidden="true" /> Đang tải {label}…
        </output>
      )}
    </main>
  )
}
