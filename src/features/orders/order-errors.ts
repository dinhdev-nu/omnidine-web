import type { AppError } from "@/services/core/types"

const reasons: Record<string, string> = {
  STALE_VERSION:
    "Đơn đã thay đổi. Kiểm tra dữ liệu mới trước khi thao tác tiếp.",
  TABLE_BUSY:
    "Bàn đang có đơn. Vui lòng liên hệ nhân viên nếu cần gọi thêm món.",
  TABLE_INACTIVE: "Bàn này đã ngừng phục vụ.",
  TABLE_ORDER_MISMATCH: "Bàn không còn gắn với đơn này. Vui lòng kiểm tra lại.",
  QR_INVALID: "Mã QR không còn hiệu lực. Vui lòng quét lại mã tại bàn.",
  IDEMPOTENCY_KEY_REUSED:
    "Mã yêu cầu đã được dùng cho đơn khác. Cần đối chiếu yêu cầu trước đó.",
  ORDER_CLOSED: "Đơn đã kết thúc, không thể thay đổi.",
  ORDER_PAID: "Đơn đã thanh toán, không thể thay đổi.",
  INVALID_TRANSITION: "Trạng thái đơn hoặc món đã thay đổi. Hãy kiểm tra lại.",
  ITEM_UNAVAILABLE: "Một số món đã ngừng bán. Vui lòng kiểm tra lại thực đơn.",
  ITEM_ALREADY_SERVED: "Không thể hủy đơn đã có món được phục vụ.",
  ITEM_LIMIT_EXCEEDED: "Đơn không được vượt quá 1.000 dòng món.",
  LAST_ITEM: "Không thể hủy món cuối cùng. Hãy kiểm tra việc hủy cả đơn.",
  DISCOUNT_INVALID: "Khoản giảm giá phải nhỏ hơn tạm tính sau khi cập nhật.",
  INVALID_DISCOUNT: "Vui lòng kiểm tra loại và giá trị giảm giá.",
  INVALID_QUANTITY: "Số lượng mỗi dòng phải từ 1 đến 99.",
  NO_CHARGEABLE_ITEMS: "Đơn cần có ít nhất một món chưa hủy.",
  INVALID_UNIT_PRICE: "Giá món không hợp lệ. Hãy kiểm tra lại thực đơn.",
  UNSAFE_AMOUNT: "Giá trị đơn vượt giới hạn cho phép.",
  OWNER_CLOSED: "Nhà hàng đã ngừng nhận đơn mới.",
  RESTAURANT_SUSPENDED: "Nhà hàng đang tạm ngưng hoạt động.",
  RESTAURANT_ARCHIVED: "Nhà hàng đã được lưu trữ.",
  RESULT_UNKNOWN:
    "Chưa xác định được kết quả. Hãy kiểm tra lại trước khi tiếp tục.",
  REFRESH_CONFLICT: "Phiên đang được làm mới. Vui lòng thử lại sau.",
}

export function explainOrderError({ reason, status }: AppError) {
  if (reason && Object.hasOwn(reasons, reason)) return reasons[reason]
  switch (status) {
    case 400:
      return "Dữ liệu đơn chưa hợp lệ. Vui lòng kiểm tra lại."
    case 401:
      return "Phiên đăng nhập đã hết hạn."
    case 403:
      return "Bạn không có quyền thực hiện thao tác này."
    case 404:
      return "Không tìm thấy đơn, bàn hoặc món tương ứng."
    case 409:
      return "Dữ liệu đã thay đổi. Vui lòng kiểm tra lại."
    case 413:
      return "Dữ liệu đơn quá lớn. Hãy giảm số món hoặc rút gọn ghi chú."
    case 429:
      return "Thao tác quá nhanh. Vui lòng chờ trước khi thử lại."
    default:
      return "Không thể kết nối với dịch vụ đơn hàng. Vui lòng kiểm tra lại."
  }
}
