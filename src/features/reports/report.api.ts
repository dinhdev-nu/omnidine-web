import { apiClient, unwrapResponseData } from "@/services/core/client"
import type { ApiSuccessResponse } from "@/services/core/types"

export const businessTimezone = "Asia/Ho_Chi_Minh"

export interface DailyReport {
  restaurant_id: string
  date: string
  timezone: typeof businessTimezone
  currency: "VND"
  total_collected: number
  cash_collected: number
  bank_collected: number
  paid_order_count: number
  discount_total: number
  cancelled_order_count: number
}

export async function getDailyReport(
  restaurantId: string,
  date: string,
  signal: AbortSignal
) {
  const response = await apiClient.get<ApiSuccessResponse<DailyReport>>(
    `/restaurants/${restaurantId}/reports/daily`,
    { params: { date }, signal }
  )
  const report = unwrapResponseData(response)
  const metrics = [
    report.total_collected,
    report.cash_collected,
    report.bank_collected,
    report.paid_order_count,
    report.discount_total,
    report.cancelled_order_count,
  ]
  if (
    report.restaurant_id !== restaurantId ||
    report.date !== date ||
    report.timezone !== businessTimezone ||
    report.currency !== "VND" ||
    metrics.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    report.cash_collected + report.bank_collected !== report.total_collected
  )
    throw new Error("Không thể xác minh số liệu báo cáo.")
  return report
}
