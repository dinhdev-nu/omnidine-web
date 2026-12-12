import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"
import type { UserProfile } from "./account.types"

type ProfileResponse = ApiSuccessResponse<UserProfile>
export type ProfilePatch = Partial<Pick<UserProfile, "full_name" | "phone">>

export async function getMe() {
  return unwrapResponseData(await apiClient.get<ProfileResponse>("/users/me"))
}

export async function updateMe(changes: ProfilePatch) {
  return unwrapResponseData(
    await apiClient.patch<ProfileResponse>("/users/me", changes)
  )
}
