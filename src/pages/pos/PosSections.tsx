import { lazy } from "react"
import { Navigate, useParams } from "react-router-dom"
import {
  usePosContext,
  useRequiredPosData,
} from "@/features/pos/contexts/usePosContext"
import { posOrderPath, posOrdersPath } from "@/routes/paths"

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

// Route old checkout links to the corresponding order until F5.
export function PosPaymentRedirect() {
  const { orderId } = useParams()
  const {
    restaurant: { slug },
  } = useRequiredPosData()
  return (
    <Navigate
      replace
      to={orderId ? posOrderPath(slug, orderId) : posOrdersPath(slug)}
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
