import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { AccountMenu } from "@/components/navigation/AccountMenu"
import { HeaderClock } from "./HeaderClock"
import { HeaderDismissLayer } from "./HeaderDismissLayer"
import { NotificationsMenu } from "./HeaderMenus"
import {
  OperationalStatusButton,
  RestaurantBrandButton,
} from "./HeaderBrandStatus"
import { DEFAULT_RESTAURANT_LOGO, EMPTY_NOTIFICATIONS } from "./header.utils"
import type { HeaderProps } from "./header.types"

const Header = ({
  isOperational = true,
  notifications = EMPTY_NOTIFICATIONS,
  restaurantName: restaurantNameProp = null,
  restaurantLogo: restaurantLogoProp = null,
  restaurantSlug = null,
}: HeaderProps) => {
  const navigate = useNavigate()
  const [showNotifications, setShowNotifications] = useState(false)
  const displayStoreName = restaurantNameProp || "Nhà hàng"
  const restaurantDetailPath = restaurantSlug
    ? `/public/restaurants/${restaurantSlug}`
    : "/public/restaurants"
  const [brokenRestaurantLogo, setBrokenRestaurantLogo] = useState<
    string | null
  >(null)

  const originalRestaurantLogo = restaurantLogoProp || DEFAULT_RESTAURANT_LOGO
  const restaurantLogo =
    brokenRestaurantLogo === originalRestaurantLogo
      ? DEFAULT_RESTAURANT_LOGO
      : originalRestaurantLogo

  useEffect(() => {
    if (!showNotifications) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setShowNotifications(false)
    }

    window.addEventListener("keydown", handleEscape)
    return () => window.removeEventListener("keydown", handleEscape)
  }, [showNotifications])

  return (
    <header className="fixed inset-x-0 top-0 z-[1100] h-[calc(4rem+env(safe-area-inset-top))] border-b border-border bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1920px] items-center justify-between pr-[calc(0.5rem+env(safe-area-inset-right))] pl-[calc(0.5rem+env(safe-area-inset-left))] sm:pr-[calc(1rem+env(safe-area-inset-right))] sm:pl-[calc(1rem+env(safe-area-inset-left))] lg:pr-[calc(2rem+env(safe-area-inset-right))] lg:pl-[calc(2rem+env(safe-area-inset-left))] xl:pr-[calc(4rem+env(safe-area-inset-right))] xl:pl-[calc(4rem+env(safe-area-inset-left))]">
        <RestaurantBrandButton
          displayStoreName={displayStoreName}
          restaurantLogo={restaurantLogo}
          originalRestaurantLogo={originalRestaurantLogo}
          onNavigate={() => navigate(restaurantDetailPath)}
          onRestaurantLogoError={setBrokenRestaurantLogo}
        />

        {/* Right Section - Status, Notifications, User */}
        <div className="flex items-center gap-1 sm:gap-3">
          <HeaderClock />
          <OperationalStatusButton isOperational={isOperational} />

          <NotificationsMenu
            notifications={notifications}
            showNotifications={showNotifications}
            onToggle={() => setShowNotifications((isShown) => !isShown)}
          />

          <AccountMenu showName />
        </div>
      </div>
      <HeaderDismissLayer
        show={showNotifications}
        onDismiss={() => setShowNotifications(false)}
      />
    </header>
  )
}

export default Header
