import { createContext, use } from "react"
import type { PosInitData } from "../pos.types"

export const PosContext = createContext<PosInitData | null>(null)

export function useRequiredPosData() {
  const data = use(PosContext)
  if (!data) throw new Error("POS data is required")
  return data
}
