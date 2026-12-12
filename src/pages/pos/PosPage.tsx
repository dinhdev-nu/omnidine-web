import { Suspense, lazy } from "react"
import { Link, Navigate, useMatch, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { PosContext } from "@/features/pos/contexts/usePosContext"
import { usePosInit } from "@/features/pos/hooks/usePosInit"
import PosLayout from "@/layouts/pos/PosLayout"
import { POS_SECTIONS } from "@/layouts/pos/pos-sections"
import { POS_BASE_PATH, WORKSPACE_PATH, posPath } from "@/routes/paths"

const MainPosSection = lazy(
  () => import("@/features/pos/sections/main-pos/MainPosSection")
)
const TableSection = lazy(
  () => import("@/features/pos/sections/table/TableSection")
)
const PaymentSection = lazy(
  () => import("@/features/pos/sections/payment/PaymentSection")
)
const OrderSection = lazy(
  () => import("@/features/pos/sections/order/OrderSection")
)
const MenuSection = lazy(
  () => import("@/features/pos/sections/menu/MenuSection")
)
const StaffSection = lazy(
  () => import("@/features/pos/sections/staff/StaffSection")
)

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
  const { "*": section = "" } = useParams()
  const payment = useMatch(`${POS_BASE_PATH}/:slug/payments/:orderId`)
  const { data, loading, error, refresh, retryIn, retryable, receivingAction } =
    usePosInit(slug)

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

  if (
    !data ||
    data.restaurant.slug !== slug ||
    !data.capabilities.includes("operate_orders")
  ) {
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
  const path = payment ? "payments" : section.replace(/\/$/, "")
  const active = sections.find((item) => item.path === path)
  if (!active) return <Navigate to={posPath(slug)} replace />

  const screens = {
    "": <MainPosSection />,
    tables: <TableSection />,
    payments: <PaymentSection orderId={payment?.params.orderId ?? null} />,
    orders: <OrderSection />,
    menu: <MenuSection onMenuChanged={refresh} />,
    staff: <StaffSection />,
  }

  return (
    <PosContext key={data.restaurant.id} value={{ data, receivingAction }}>
      <PosLayout sections={sections} activeSection={active.path}>
        <Suspense fallback={<Loading />}>{screens[active.path]}</Suspense>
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
