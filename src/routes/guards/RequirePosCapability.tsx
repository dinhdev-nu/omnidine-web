import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"
import { useRequiredPosData } from "@/features/pos/contexts/usePosContext"
import type { PosCapability } from "@/features/pos/pos.types"
import { posPath } from "../paths"

export function RequirePosCapability({
  capability,
  children,
}: {
  capability: PosCapability
  children: ReactNode
}) {
  const { capabilities, restaurant } = useRequiredPosData()
  return capabilities.includes(capability) ? (
    children
  ) : (
    <Navigate to={posPath(restaurant.slug)} replace />
  )
}
