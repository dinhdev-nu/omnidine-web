import { createContext, use } from "react"
import type { OrderFeed } from "@/features/orders/order.types"
import type { usePosInit } from "../hooks/usePosInit"
import type { PosInitData } from "../pos.types"

interface PosContextValue {
  data: PosInitData
  queue: OrderFeed
  refresh: () => void
  refreshing: boolean
  receivingAction: ReturnType<typeof usePosInit>["receivingAction"]
}

export const PosContext = createContext<PosContextValue | null>(null)

export function usePosContext() {
  const context = use(PosContext)
  if (!context) throw new Error("POS data is required")
  return context
}

export function useRequiredPosData() {
  return usePosContext().data
}
