import type { AppError } from "@/services/core/types"

const reasons: Record<string, string> = {
  INSUFFICIENT_CASH: "Tiền khách đưa chưa đủ để thanh toán.",
  ITEMS_NOT_SERVED: "Cần phục vụ hết các món chưa hủy trước khi thu tiền.",
  ORDER_STATUS_INVALID: "Chỉ có thể thu tiền khi đơn đã xác nhận.",
  STALE_VERSION: "Đơn đã thay đổi. Hãy kiểm tra lại trước khi thu tiền.",
  TOTAL_CHANGED: "Tổng tiền đã thay đổi. Hãy xác nhận lại số tiền cần thu.",
  INVALID_TOTAL: "Tổng tiền của đơn không hợp lệ.",
  ORDER_TOTAL_MISMATCH:
    "Tổng tiền không khớp với chi tiết đơn. Hãy liên hệ quản lý.",
  TABLE_ORDER_MISMATCH: "Bàn không còn gắn với đơn này. Hãy kiểm tra lại.",
  ORDER_CLOSED: "Đơn đã kết thúc. Hãy kiểm tra lại trạng thái thanh toán.",
  ORDER_PAID: "Đơn đã thanh toán. Không thu thêm tiền.",
  PAYMENT_ORDER_MISMATCH:
    "Thanh toán và đơn hàng không khớp. Hãy liên hệ quản lý.",
  IDEMPOTENCY_KEY_REUSED:
    "Mã yêu cầu đã được sử dụng. Hãy đối chiếu giao dịch trước đó.",
  RESTAURANT_ARCHIVED: "Nhà hàng đã được lưu trữ. Chỉ có thể xem lịch sử.",
  RESULT_UNKNOWN:
    "Chưa xác định được kết quả. Hãy kiểm tra giao dịch trước khi thu tiền.",
}

export function explainPaymentError({ reason, status }: AppError): string {
  if (reason && Object.hasOwn(reasons, reason)) return reasons[reason]
  switch (status) {
    case 400:
      return "Dữ liệu thanh toán chưa hợp lệ. Hãy kiểm tra lại."
    case 401:
      return "Phiên đăng nhập đã hết hạn."
    case 403:
      return "Bạn không có quyền thực hiện thao tác này."
    case 404:
      return "Không tìm thấy đơn hàng hoặc giao dịch."
    case 409:
      return "Dữ liệu đã thay đổi. Hãy kiểm tra lại giao dịch."
    case 429:
      return "Thao tác quá nhanh. Vui lòng chờ trước khi thử lại."
    default:
      return "Không thể xác minh thông tin thanh toán. Hãy kiểm tra lại giao dịch."
  }
}
