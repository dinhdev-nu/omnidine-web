import { Suspense, useEffect } from "react"
import {
  Link,
  Outlet,
  useMatch,
  useParams,
  useSearchParams,
} from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { isPendingPage, parseFilters } from "@/features/orders/order-query"
import {
  pendingCountQuery,
  pendingQuery,
  useOrders,
} from "@/features/orders/hooks/useOrders"
import { PosContext } from "@/features/pos/contexts/usePosContext"
import { usePosInit } from "@/features/pos/hooks/usePosInit"
import PosLayout from "@/layouts/pos/PosLayout"
import { POS_SECTIONS } from "@/layouts/pos/pos-sections"
import { POS_BASE_PATH, WORKSPACE_PATH } from "@/routes/paths"

function Loading() {
  return (
    <output
      aria-label="Đang tải POS"
      className="flex min-h-64 items-center justify-center"
    >
      <Spinner className="size-5" />
    </output>
  )
}

export default function PosPage() {
  const { slug = "" } = useParams()
  return <PosWorkspace key={slug} slug={slug} />
}

function PosWorkspace({ slug }: { slug: string }) {
  const sales = useMatch(`${POS_BASE_PATH}/:slug`)
  const tables = useMatch(`${POS_BASE_PATH}/:slug/tables`)
  const { data, loading, error, refresh, retryIn, retryable, receivingAction } =
    usePosInit(slug, !!sales, !tables)
  const canOperate =
    data?.restaurant.slug === slug &&
    data.capabilities.includes("operate_orders")
  const orders = useMatch(`${POS_BASE_PATH}/:slug/orders`)
  const [params] = useSearchParams()
  const showQueue =
    orders && !params.has("orderId") && isPendingPage(parseFilters(params))
  const queue = useOrders(
    canOperate ? data.restaurant.id : undefined,
    slug,
    showQueue ? pendingQuery : pendingCountQuery
  )
  // A revoked membership can surface first in the background QR read.
  const denied = queue.error?.status === 403 || queue.error?.status === 404
  useEffect(() => {
    if (denied) void refresh()
  }, [denied, refresh])

  if (!data && loading) return <Loading />
  const actions = (
    <>
      <Button asChild variant="outline">
        <Link to={WORKSPACE_PATH}>Đổi nhà hàng</Link>
      </Button>
      {retryable && (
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
      )}
    </>
  )

  if (!canOperate) {
    return (
      <main
        role="alert"
        className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center"
      >
        <h1 className="text-lg font-semibold">
          {retryable
            ? "Không thể tải dữ liệu POS"
            : "Không thể truy cập POS của nhà hàng này"}
        </h1>
        <div className="flex flex-wrap justify-center gap-2">{actions}</div>
      </main>
    )
  }
  const sections = POS_SECTIONS.filter((item) =>
    data.capabilities.includes(item.capability)
  )

  return (
    <PosContext
      key={data.restaurant.id}
      value={{ data, refresh, refreshing: loading, receivingAction, queue }}
    >
      <PosLayout sections={sections}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </PosLayout>
      {error && (
        <Dialog open>
          <DialogContent
            role="alertdialog"
            showCloseButton={false}
            overlayClassName="z-[1500] bg-black/45"
            className="pos z-[1501]"
          >
            <DialogTitle>Chưa thể cập nhật dữ liệu POS</DialogTitle>
            <DialogDescription>
              Các thao tác đang tạm khóa. Hãy thử lại để tiếp tục. Giỏ hàng sẽ
              mất nếu bạn đổi nhà hàng.
            </DialogDescription>
            <DialogFooter>{actions}</DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </PosContext>
  )
}
