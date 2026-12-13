import { create } from "zustand"
import { redactOtherAttempts } from "@/lib/pending-attempt"
import type { SessionResult, UserProfile } from "@/services/core/types"

interface SessionState {
  status:
    | "initializing"
    | "anonymous"
    | "signing-in"
    | "authenticated"
    | "unavailable"
    | "logout-failed"
  retryAfter?: number
  sessionGeneration: number
  accessToken: string | null
  user: UserProfile | null
  setUser: (user: UserProfile, generation: number) => void
}

export const useSessionStore = create<SessionState>((set) => ({
  status: "initializing",
  sessionGeneration: 0,
  accessToken: null,
  user: null,
  setUser: (user, generation) =>
    set((state) => {
      if (
        generation !== state.sessionGeneration ||
        state.user?.id !== user.id ||
        state.user.updated_at > user.updated_at
      )
        return state
      return { user }
    }),
}))

// Reconcile by request ID after logout. Never restore another account's payload.
useSessionStore.subscribe((state, previous) => {
  if (state.sessionGeneration !== previous.sessionGeneration)
    redactOtherAttempts(state.user?.id)
})

export function isCurrentSession(generation: number) {
  return useSessionStore.getState().sessionGeneration === generation
}

// Rotate the token in place only for a refresh of the same identity.
export function acceptSession(
  session: SessionResult,
  generation: number,
  refresh = false
) {
  const current = useSessionStore.getState()
  if (!isCurrentSession(generation)) return
  if (!session.access_token || !session.user?.id)
    throw new Error("Phiên đăng nhập không hợp lệ.")
  const sameUser = refresh && current.user?.id === session.user.id
  useSessionStore.setState({
    status: "authenticated",
    accessToken: session.access_token,
    user:
      sameUser &&
      current.user &&
      current.user.updated_at > session.user.updated_at
        ? current.user
        : session.user,
    sessionGeneration: sameUser ? generation : generation + 1,
  })
}

export function clearSession(generation: number) {
  if (!isCurrentSession(generation)) return
  useSessionStore.setState({
    status: "anonymous",
    accessToken: null,
    user: null,
    sessionGeneration: generation + 1,
  })
}
