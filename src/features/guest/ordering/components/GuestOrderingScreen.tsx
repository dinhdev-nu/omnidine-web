import { useState } from "react"
import { RouteLoadError } from "@/components/navigation/RouteLoadError"
import { Spinner } from "@/components/ui/spinner"
import { useSessionStore } from "@/stores/session-store"

import "@/styles/ordering.css"

import { GuestOrderingView } from "./GuestOrderingView"
import {
  useGuestOrderingController,
  type GuestOrderingProps,
} from "../hooks/useGuestOrderingController"

function GuestOrderingContent(props: GuestOrderingProps) {
  const controller = useGuestOrderingController(props)

  if (controller.isLoading) {
    return (
      <output
        aria-label="Đang tải thực đơn"
        className="pos flex min-h-dvh items-center justify-center gap-3 bg-background p-6 text-sm text-muted-foreground"
      >
        <Spinner className="size-5 motion-reduce:animate-none" />
        <span>Đang tải thực đơn...</span>
      </output>
    )
  }

  if (controller.tableError || controller.menuError) {
    return <RouteLoadError />
  }

  return <GuestOrderingView controller={controller} />
}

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

  return <GuestOrderingContent key={scope} {...props} />
}
