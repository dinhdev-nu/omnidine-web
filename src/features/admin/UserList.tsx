import { Link } from "react-router-dom"
import { ADMIN_PATHS } from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"
import { AdminList } from "./AdminList"
import { listUsers, setUserStatus } from "./admin.api"
import type { AdminUser } from "./admin.types"

const statuses = {
  active: "Đang hoạt động",
  pending: "Chờ xác minh",
  inactive: "Đã khóa",
}

const dateTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
})

function accountAction(user: AdminUser) {
  const unlock = user.status === "inactive"
  return {
    label: unlock ? "Mở khóa" : "Khóa tài khoản",
    target: user.email,
    danger: !unlock,
    description: unlock
      ? "Người dùng cần đăng nhập lại. Nếu chưa xác minh email, tài khoản sẽ trở về trạng thái chờ xác minh."
      : "Người dùng sẽ bị đăng xuất trên mọi thiết bị. Nhà hàng và tài khoản nhân viên khác vẫn giữ nguyên trạng thái.",
    async submit(reason: string) {
      const result = await setUserStatus(
        user.id,
        unlock ? "unlock" : "lock",
        reason
      )
      if (result.status === "pending")
        return "Đã mở khóa. Tài khoản vẫn cần xác minh email."
      return result.status === "inactive"
        ? "Đã khóa tài khoản."
        : "Đã mở khóa tài khoản."
    },
  }
}

export function UserList() {
  const actorId = useSessionStore((s) => s.user?.id)
  return (
    <AdminList
      resource="users"
      title="Tài khoản người dùng"
      statuses={statuses}
      load={listUsers}
      describe={(user) => ({
        name: user.full_name,
        summary: user.email,
        status: user.status,
        action:
          user.system_role === "user" && user.id !== actorId
            ? accountAction(user)
            : undefined,
        details: (
          <>
            <p>ID tài khoản {user.id}</p>
            <p>
              {user.email_verified_at
                ? "Email đã xác minh"
                : "Email chưa xác minh"}
            </p>
            {user.status_reason && (
              <p className="whitespace-pre-wrap">
                Lý do thay đổi gần nhất · {user.status_reason}
              </p>
            )}
            {user.status_changed_at && (
              <time dateTime={user.status_changed_at}>
                {dateTime.format(new Date(user.status_changed_at))}
              </time>
            )}
            {user.status_changed_by_user_id && (
              <p>ID quản trị viên {user.status_changed_by_user_id}</p>
            )}
            <Link
              className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-2"
              to={ADMIN_PATHS.restaurants + "?owner_id=" + user.id}
            >
              Xem nhà hàng sở hữu
            </Link>
          </>
        ),
      })}
    />
  )
}
