import { RegistrationForm } from "@/features/restaurant-onboarding/RegistrationForm"
import { SettingsHeader } from "@/layouts/settings/SettingsHeader"
import { useSessionStore } from "@/stores/session-store"

export default function RestaurantOnboardingPage() {
  const userId = useSessionStore((state) => state.user?.id)
  if (!userId) return null

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#create-restaurant-form"
        className="sr-only z-50 rounded-md bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:ring-2 focus:ring-ring"
      >
        Đến biểu mẫu tạo nhà hàng
      </a>
      <SettingsHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:border-x sm:px-8 sm:pt-8">
        <div>
          <h1 className="text-xl font-semibold">Tạo nhà hàng</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Nhà hàng mới chưa công khai và chưa nhận đơn. Bạn có thể tiếp tục
            cấu hình sau khi tạo.
          </p>
        </div>
        <RegistrationForm userId={userId} />
      </main>
    </div>
  )
}
