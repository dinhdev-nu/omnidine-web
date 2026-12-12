import type { Membership } from "@/features/workspace/workspace.types"
import { isOutcomeUnknown } from "@/services/core/error"
import type { AppError } from "@/services/core/types"

export const staffStatuses = [
  { value: "pending", label: "Chờ chấp nhận" },
  { value: "active", label: "Đang hoạt động" },
  { value: "inactive", label: "Đã ngừng hoặc rút lời mời" },
  { value: "declined", label: "Đã từ chối" },
] as const

export function staffAction(member: Membership): {
  label: string
  target: "pending" | "active" | "inactive"
  message: string
} {
  if (member.status === "pending") {
    return {
      label: "Rút lời mời",
      target: "inactive",
      message: "Người nhận sẽ không thể chấp nhận lời mời này nữa.",
    }
  }
  if (member.status === "active") {
    return {
      label: "Ngừng quyền truy cập",
      target: "inactive",
      message: "Nhân viên sẽ mất quyền truy cập POS của nhà hàng này.",
    }
  }
  if (member.status === "inactive" && member.accepted_at) {
    return {
      label: "Kích hoạt lại",
      target: "active",
      message:
        "Nhân viên đã từng chấp nhận lời mời và sẽ được truy cập POS ngay.",
    }
  }
  return {
    label: "Mời lại",
    target: "pending",
    message:
      "Nhân viên chỉ có quyền truy cập POS sau khi chấp nhận lời mời mới.",
  }
}

export function staffError(error: AppError, inviting: boolean) {
  switch (error.reason) {
    case "SELF_INVITATION":
      return "Bạn không thể mời chính mình làm nhân viên."
    case "INVITEE_NOT_READY":
      return "Tài khoản chưa sẵn sàng để nhận lời mời."
    case "RESTAURANT_ARCHIVED":
      return "Nhà hàng đã được lưu trữ."
    case "INVALID_TRANSITION":
      if (inviting)
        return "Tài khoản đã tham gia nhà hàng. Nếu đã ngừng quyền truy cập, hãy chọn Kích hoạt lại."
  }
  if (error.status === 400 && inviting)
    return "Vui lòng kiểm tra lại địa chỉ email."
  if (error.status === 409 || error.status === 404)
    return "Trạng thái nhân viên đã thay đổi. Hãy kiểm tra lại danh sách trước khi tiếp tục."
  if (error.status === 403)
    return "Bạn không có quyền quản lý nhân viên tại nhà hàng này."
  if (isOutcomeUnknown(error))
    return "Chưa xác nhận được kết quả. Hãy kiểm tra danh sách trước khi thử lại."
  return "Không thể cập nhật nhân viên. Vui lòng thử lại."
}
