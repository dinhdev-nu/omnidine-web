import { lazy } from "react"
import { Navigate, useParams } from "react-router-dom"
import {
  usePosContext,
  useRequiredPosData,
} from "@/features/pos/contexts/usePosContext"
import { useOrderDetail } from "@/features/orders/hooks/useOrderDetail"
import { parseObjectId } from "@/lib/query"
import { posPaymentsPath } from "@/routes/paths"

const PaymentSection = lazy(() => import("@/features/payments/PaymentSection"))
const OrderSection = lazy(() => import("@/features/orders/OrderSection"))
const TableSection = lazy(() => import("@/features/tables/TableSection"))
const MenuSection = lazy(() => import("@/features/menu/MenuSection"))
const StaffSection = lazy(() => import("@/features/staff/StaffSection"))

export function PosTables() {
  const {
    data: { restaurant, capabilities },
    refresh,
  } = usePosContext()
  return (
    <TableSection
      restaurantId={restaurant.id}
      slug={restaurant.slug}
      isPublished={restaurant.is_published}
      canManage={capabilities.includes("manage_tables")}
      onTablesChanged={refresh}
    />
  )
}

export function PosMenu() {
  const {
    data: { restaurant, capabilities },
    refresh,
  } = usePosContext()
  return (
    <MenuSection
      restaurantId={restaurant.id}
      slug={restaurant.slug}
      canManage={capabilities.includes("manage_menu")}
      onMenuChanged={refresh}
    />
  )
}

export function PosStaff() {
  const { restaurant } = useRequiredPosData()
  return <StaffSection restaurantId={restaurant.id} slug={restaurant.slug} />
}

export function PosPayments() {
  const { orderId } = useParams()
  const {
    data: { restaurant },
    refresh,
    refreshing,
  } = usePosContext()
  const id = parseObjectId(orderId ?? null)
  const detail = useOrderDetail(restaurant.id, restaurant.slug, id)
  if (orderId && !id)
    return <Navigate replace to={posPaymentsPath(restaurant.slug)} />
  return (
    <PaymentSection
      key={id}
      restaurantId={restaurant.id}
      slug={restaurant.slug}
      orderId={id}
      detail={detail}
      refreshPos={refresh}
      refreshing={refreshing}
    />
  )
}

export function PosOrders() {
  const { data, refresh, refreshing, queue } = usePosContext()
  return (
    <OrderSection
      restaurant={data.restaurant}
      role={data.role}
      tables={data.tables}
      categories={data.categories}
      items={data.items}
      canCreate={data.receiving.can_order}
      canCheckout={data.capabilities.includes("checkout")}
      queue={queue}
      refreshPos={refresh}
      refreshing={refreshing}
    />
  )
}
