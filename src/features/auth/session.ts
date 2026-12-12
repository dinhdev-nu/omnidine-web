import { refreshSession } from "@/services/core/client"
import { toAppError } from "@/services/core/error"
import {
  acceptSession,
  clearSession,
  isCurrentSession,
  useSessionStore,
} from "@/stores/session-store"
import * as auth from "./auth.api"
import type { LoginInput } from "./auth.types"

export async function restoreSession() {
  const { sessionGeneration } = useSessionStore.getState()
  useSessionStore.setState({ status: "initializing" })
  try {
    await refreshSession(sessionGeneration)
  } catch {
    // The refresh handler sets anonymous or unavailable. A stale attempt has no effect.
  }
}

export async function login(input: LoginInput) {
  const { sessionGeneration, status } = useSessionStore.getState()
  // A second form must not start a competing Set-Cookie while login is pending.
  if (status !== "anonymous") return
  useSessionStore.setState({ status: "signing-in" })
  try {
    const session = await auth.login(input)
    acceptSession(session, sessionGeneration)
  } catch (error) {
    if (isCurrentSession(sessionGeneration))
      useSessionStore.setState({ status: "anonymous" })
    throw error
  }
}

export async function logout() {
  const { sessionGeneration } = useSessionStore.getState()
  const generation = sessionGeneration + 1
  useSessionStore.setState({
    sessionGeneration: generation,
    status: "initializing",
    accessToken: null,
    user: null,
  })
  try {
    await auth.logout()
    if (isCurrentSession(generation))
      useSessionStore.setState({ status: "anonymous" })
  } catch (error) {
    if (isCurrentSession(generation))
      useSessionStore.setState({
        status: "logout-failed",
        retryAfter: toAppError(error).retryAfter,
      })
  }
}

export async function changePassword(
  input: Parameters<typeof auth.changePassword>[0]
) {
  const { sessionGeneration } = useSessionStore.getState()
  try {
    await auth.changePassword(input)
  } catch (error) {
    if (toAppError(error).reason === "CREDENTIALS_CHANGED")
      clearSession(sessionGeneration)
    throw error
  }
  clearSession(sessionGeneration)
}

export async function resetPassword(
  input: Parameters<typeof auth.resetPassword>[0]
) {
  // Recovery runs signed out. A login may already be waiting for this response.
  if (useSessionStore.getState().status !== "anonymous")
    throw new Error("Phiên đăng nhập đã thay đổi.")
  await auth.resetPassword(input)
}
