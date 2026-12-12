import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import type { Membership } from "@/features/workspace/workspace.types"

export async function listStaff(
  restaurantId: string,
  page: number,
  status: Membership["status"] | undefined,
  signal: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<Page<Membership>>>(
    `/restaurants/${restaurantId}/staff`,
    { params: { page, limit: 20, status }, signal }
  )
  return unwrapResponseData(response)
}

export async function inviteStaff(restaurantId: string, email: string) {
  const response = await apiClient.post<ApiSuccessResponse<Membership>>(
    `/restaurants/${restaurantId}/staff`,
    { email }
  )
  unwrapResponseData(response)
  return { existing: response.status === 200 }
}

export async function setStaffStatus(
  member: Membership,
  status: "active" | "inactive"
) {
  const response = await apiClient.patch<ApiSuccessResponse<Membership>>(
    `/restaurants/${member.restaurant_id}/staff/${member.id}/status`,
    { status, expected_version: member.version }
  )
  return unwrapResponseData(response)
}
