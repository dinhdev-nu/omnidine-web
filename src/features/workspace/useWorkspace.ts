import { useCallback } from "react"
import {
  getOwnerRestaurants,
  waitForRestaurantChanges,
} from "@/features/restaurants/restaurant.api"
import { useResource } from "@/hooks/useResource"
import { useInvitationResponse } from "./useInvitationResponse"
import { getInvitations, getWorkspaces } from "./workspace.api"

// Owned and archived are filters on the same endpoint.
const rateKeys = {
  all: "workspaces",
  owned: "owner-restaurants",
  archived: "owner-restaurants",
  invitations: "invitations",
}

type View = keyof typeof rateKeys

async function loadPage(view: View, page: number, signal: AbortSignal) {
  const query = { page, limit: 10 }
  if (view === "invitations") {
    return {
      kind: "invitations" as const,
      ...(await getInvitations(query, signal)),
    }
  }
  await waitForRestaurantChanges(signal)
  const result =
    view === "all"
      ? await getWorkspaces(query, signal)
      : await getOwnerRestaurants(
          {
            ...query,
            archived: view === "archived" ? "only" : "exclude",
          },
          signal
        )
  return { kind: "restaurants" as const, ...result }
}

export function useWorkspace(view: View, page: number) {
  const load = useCallback(
    (signal: AbortSignal) => loadPage(view, page, signal),
    [view, page]
  )
  const { data, loading, error, refresh, retryIn } = useResource(
    load,
    false,
    "session",
    {
      rateKey: rateKeys[view],
    }
  )
  const response = useInvitationResponse(
    view === "all" || view === "invitations" ? refresh : null
  )

  return { data, loading, error, refresh, retryIn, response }
}
