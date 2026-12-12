import { lazy } from "react"
import { useParams } from "react-router-dom"
import {
  usePosContext,
  useRequiredPosData,
} from "@/features/pos/contexts/usePosContext"

const TableSection = lazy(() => import("@/features/tables/TableSection"))
const PaymentSection = lazy(
  () => import("@/features/pos/sections/payment/PaymentSection")
)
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
  return <PaymentSection orderId={orderId ?? null} />
}
