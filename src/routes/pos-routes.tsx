import { lazy, type ReactElement } from "react"
import { Navigate, Route } from "react-router-dom"
import { POS_SECTIONS, type PosSection } from "@/layouts/pos/pos-sections"
import {
  PosOrders,
  PosMenu,
  PosTables,
  PosStaff,
  PosPayments,
} from "@/pages/pos/PosSections"
import { RequirePosCapability } from "./guards/RequirePosCapability"
import { POS_BASE_PATH, WORKSPACE_PATH } from "./paths"

const PosPage = lazy(() => import("@/pages/pos/PosPage"))
const MainPosSection = lazy(() => import("@/features/pos/MainPosSection"))

const screens = {
  "": <MainPosSection />,
  tables: <PosTables />,
  orders: <PosOrders />,
  payments: <PosPayments />,
  menu: <PosMenu />,
  staff: <PosStaff />,
} satisfies Record<PosSection["path"], ReactElement>

export const posRoutes = (
  <Route path={POS_BASE_PATH}>
    <Route index element={<Navigate to={WORKSPACE_PATH} replace />} />
    <Route path=":slug" element={<PosPage />}>
      {POS_SECTIONS.map(({ path, capability }) => {
        const element = (
          <RequirePosCapability capability={capability}>
            {screens[path]}
          </RequirePosCapability>
        )
        if (!path) return <Route key="sales" index element={element} />
        const route = path === "payments" ? "payments/:orderId?" : path
        return <Route key={path} path={route} element={element} />
      })}
      <Route path="*" element={<Navigate to=".." replace />} />
    </Route>
  </Route>
)
