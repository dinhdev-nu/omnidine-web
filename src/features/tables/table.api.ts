import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse, Page } from "@/services/core/types"
import type { DiningTable, TableFields, TableFilter } from "./table.types"

type TableResponse = ApiSuccessResponse<DiningTable>

export const tablesPath = (restaurantId: string) =>
  `/restaurants/${restaurantId}/tables`

export async function listTables(
  restaurantId: string,
  page: number,
  filter: TableFilter | "active",
  signal: AbortSignal,
  limit = 24
) {
  const params = {
    page,
    limit,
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

// Sales needs every active table. Management displays a single filtered page.
export async function listActiveTables(
  restaurantId: string,
  signal: AbortSignal
) {
  const tables: DiningTable[] = []
  for (let page = 1; ; page++) {
    const { data, pagination } = await listTables(
      restaurantId,
      page,
      "active",
      signal,
      100
    )
    tables.push(...data)
    if (page >= pagination.total_pages) return tables
  }
}

export async function getTable(
  restaurantId: string,
  id: string,
  signal: AbortSignal
) {
  const response = await apiClient.get<TableResponse>(
    `${tablesPath(restaurantId)}/${id}`,
    { signal }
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
