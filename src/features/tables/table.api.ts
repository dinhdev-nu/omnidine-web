import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import type { DiningTable, TableFields, TableFilter } from "./table.types"

type TableResponse = ApiSuccessResponse<DiningTable>

const tablesPath = (restaurantId: string) =>
  `/restaurants/${restaurantId}/tables`

export async function listTables(
  restaurantId: string,
  page: number,
  filter: TableFilter,
  signal: AbortSignal
) {
  const params = {
    page,
    limit: 24,
    is_active: filter === "all" ? undefined : filter !== "inactive",
    status:
      filter === "available" || filter === "occupied" ? filter : undefined,
  }
  const response = await apiClient.get<ApiSuccessResponse<Page<DiningTable>>>(
    tablesPath(restaurantId),
    { params, signal }
  )
  return unwrapResponseData(response)
}

export async function createTable(restaurantId: string, fields: TableFields) {
  const response = await apiClient.post<TableResponse>(
    tablesPath(restaurantId),
    fields
  )
  return unwrapResponseData(response)
}

export async function updateTable(
  restaurantId: string,
  id: string,
  patch: Partial<TableFields>
) {
  const response = await apiClient.patch<TableResponse>(
    `${tablesPath(restaurantId)}/${id}`,
    patch
  )
  return unwrapResponseData(response)
}

export async function setTableActive(
  restaurantId: string,
  id: string,
  active: boolean
) {
  const response = await apiClient.patch<TableResponse>(
    `${tablesPath(restaurantId)}/${id}/toggle`,
    { is_active: active }
  )
  return unwrapResponseData(response)
}

export async function rotateTableQr(
  restaurantId: string,
  id: string,
  expectedCode: string
) {
  const response = await apiClient.post<TableResponse>(
    `${tablesPath(restaurantId)}/${id}/qr`,
    { expected_qr_code: expectedCode }
  )
  return unwrapResponseData(response)
}
