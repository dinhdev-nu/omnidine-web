import type { AppError } from "@/services/core/types"

function feedback(error: AppError) {
  if (error.reason === "ACCOUNT_STATUS" || error.errorCode === "AUTH_004")
    return "Tài khoản chưa thể đăng nhập. Nếu bạn mới đăng ký, hãy xác minh email."
  if (error.errorCode === "AUTH_006" || error.status === 401)
    return "Email hoặc mật khẩu không đúng."
  if (error.reason === "INVALID_CHALLENGE")
    return "Mã không đúng hoặc đã hết hạn."
  if (error.reason === "ATTEMPTS_EXCEEDED")
    return "Đã hết lượt nhập mã. Hãy yêu cầu mã mới."
  if (error.status === 429)
    return "Bạn thao tác quá nhanh. Vui lòng thử lại sau."
  if (error.status === 409)
    return "Email đã được đăng ký. Hãy đăng nhập hoặc tiếp tục xác minh email."
  if (error.status === 400)
    return "Thông tin chưa hợp lệ. Kiểm tra các trường đã nhập."
  if (error.status === 403)
    return "Yêu cầu bị từ chối. Vui lòng tải lại trang và thử lại."
  return "Chưa thể hoàn tất yêu cầu. Kiểm tra kết nối rồi thử lại."
}

export function AuthError({ error }: { error?: AppError }) {
  return error ? (
    <p role="alert" className="text-sm text-destructive">
      {feedback(error)}
    </p>
  ) : null
}
