import { useState } from "react"
import { useSessionStore } from "@/stores/session-store"

import "@/styles/ordering.css"

import { GuestOrderingView } from "./GuestOrderingView"
import type { GuestOrderingProps } from "../hooks/useGuestOrderingController"

export default function GuestOrderingScreen(props: GuestOrderingProps) {
  const generation = useSessionStore((state) => state.sessionGeneration)
  const restoring = useSessionStore(
    (state) =>
      !state.user &&
      (state.status === "initializing" || state.status === "unavailable")
  )
  // Bind the existing public draft on first resolution. Later session changes reset it.
  const [firstSession, setFirstSession] = useState(
    restoring ? undefined : generation
  )
  if (firstSession === undefined && !restoring) setFirstSession(generation)

  const scope = JSON.stringify([
    firstSession === undefined || generation === firstSession
      ? null
      : generation,
    props.restaurantSlug,
    props.tableQrCode,
  ])

  return <GuestOrderingView key={scope} {...props} />
}
