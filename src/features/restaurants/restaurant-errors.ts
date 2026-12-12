import type { AppError } from "@/services/core/types"
import { restaurantFieldLabels } from "./restaurant-form"

function invalidFields(details: unknown) {
  if (!details || typeof details !== "object" || !("field_errors" in details))
    return
  const errors = details.field_errors
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return
  const fields = new Set(Object.keys(errors).map((key) => key.split(".")[0]))
  return Object.entries(restaurantFieldLabels)
    .filter(([field]) => fields.has(field))
    .map(([, label]) => label)
    .join(", ")
}

export function explainFailure(error: AppError) {
  switch (error.reason) {
    case "NO_SALEABLE_ITEMS":
      return "Cần ít nhất một món đang bán trong danh mục hoạt động. Hãy kiểm tra thực đơn rồi thử lại."
    case "OPEN_ORDERS":
      return "Nhà hàng vẫn còn đơn đang xử lý. Hãy hoàn tất hoặc hủy các đơn đó trước khi lưu trữ."
    case "RESTAURANT_ARCHIVED":
      return "Nhà hàng đã được lưu trữ và chỉ có thể xem."
  }
  if (error.status === 429) return "Bạn đã gửi quá nhiều yêu cầu."
  if (error.status === 400) {
    const fields = invalidFields(error.details)
    return fields
      ? `Vui lòng kiểm tra lại ${fields}.`
      : "Thông tin nhà hàng chưa hợp lệ. Vui lòng kiểm tra lại các trường đã nhập."
  }
  if (error.status === 403 || error.status === 404)
    return "Không thể cập nhật nhà hàng với quyền hiện tại."
  return "Chưa xác nhận được thay đổi. Hãy kiểm tra lại dữ liệu trước khi tiếp tục."
}
