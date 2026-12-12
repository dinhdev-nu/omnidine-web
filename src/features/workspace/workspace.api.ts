import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page, PageQuery } from "@/services/core/types"
import type {
  Invitation,
  InvitationAction,
  Membership,
  Workspace,
} from "./workspace.types"

export async function getWorkspaces(
  params: PageQuery = {},
  signal?: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<Page<Workspace>>>(
    "/users/me/restaurants",
    { params, signal }
  )
  return unwrapResponseData(response)
}

export async function getInvitations(
  params: PageQuery = {},
  signal?: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<Page<Invitation>>>(
    "/users/me/invitations",
    { params, signal }
  )
  return unwrapResponseData(response)
}

export async function respondToInvitation(
  membershipId: string,
  input: { action: InvitationAction; expected_version: number }
) {
  const response = await apiClient.post<ApiSuccessResponse<Membership>>(
    `/users/me/invitations/${membershipId}/respond`,
    input
  )
  return unwrapResponseData(response)
}
