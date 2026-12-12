import { Plus } from "lucide-react"
import { Link, Outlet, useMatch } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  ACCOUNT_SECTION_PATHS,
  RESTAURANT_ONBOARDING_ROUTE_PATH,
  WORKSPACE_PATH,
} from "@/routes/paths"

import { SettingsHeader } from "./SettingsHeader"
import { SettingsSidebar } from "./SettingsSidebar"

export default function SettingsLayout() {
  const workspace = !!useMatch(WORKSPACE_PATH)
  const security = useMatch(ACCOUNT_SECTION_PATHS.security)
  const sectionTitle = workspace ? "Nhà hàng" : security ? "Bảo mật" : "Hồ sơ"
  const sectionDescription = workspace
    ? "Chọn nơi làm việc, quản lý nhà hàng của bạn và phản hồi lời mời."
    : security
      ? "Sau khi đổi mật khẩu, bạn cần đăng nhập lại trên tất cả thiết bị."
      : "Cập nhật tên hiển thị và số điện thoại liên hệ của bạn."
  return (
    <div className="flex min-h-dvh flex-col bg-background pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <a
        href="#settings-main"
        className="fixed -top-16 left-4 z-50 flex min-h-11 touch-manipulation items-center justify-center rounded-md bg-background px-4 text-sm font-medium text-foreground shadow-lg transition-[top] focus:top-4 focus:ring-3 focus:ring-ring/50 focus:outline-none motion-reduce:transition-none"
      >
        Bỏ qua đến nội dung chính
      </a>
      <SettingsHeader />

      <div className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-6">
          <aside>
            <SettingsSidebar workspace={workspace} />
          </aside>

          <main
            id="settings-main"
            tabIndex={-1}
            className="mx-auto w-full max-w-5xl min-w-0 outline-none lg:max-w-none"
          >
            <header
              className={cn(
                "mb-4 flex flex-wrap items-center justify-between gap-3",
                !workspace && "rounded-2xl border bg-card p-4 sm:mb-6 sm:px-6"
              )}
            >
              <div className="space-y-1">
                <p
                  className={cn(
                    "text-xs font-semibold tracking-[0.22em] text-muted-foreground uppercase",
                    workspace && "hidden lg:block"
                  )}
                >
                  Cài đặt / {workspace ? "Quản lý" : "Tài khoản"}
                </p>
                <h1 className="text-xl font-semibold text-foreground">
                  {sectionTitle}
                </h1>
                <p
                  className={cn(
                    "text-sm text-muted-foreground",
                    workspace && "hidden lg:block"
                  )}
                >
                  {sectionDescription}
                </p>
              </div>
              {workspace && (
                <Button asChild>
                  <Link to={RESTAURANT_ONBOARDING_ROUTE_PATH}>
                    <Plus aria-hidden="true" /> Tạo nhà hàng
                  </Link>
                </Button>
              )}
            </header>

            <div
              className={
                workspace
                  ? undefined
                  : "rounded-2xl border border-border bg-card/40 p-3 min-[375px]:p-4 sm:p-6"
              }
            >
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
