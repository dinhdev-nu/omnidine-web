import { Bell, Search } from "lucide-react"
import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import { AccountMenu } from "@/components/navigation/AccountMenu"
import { useSessionStore } from "@/stores/session-store"

import LocationSelector from "./LocationSelector"
import PublicHeaderSearch from "./PublicHeaderSearch"
import type { FeedLocationSelection } from "../types"

interface FeedHeaderProps {
  onLocationChange?: (location: FeedLocationSelection) => void
}

export default function FeedHeader({ onLocationChange }: FeedHeaderProps) {
  const isAuthenticated = useSessionStore(
    (state) => state.status === "authenticated"
  )
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const mobileSearchButtonRef = useRef<HTMLButtonElement | null>(null)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="mx-auto max-w-7xl pr-[calc(0.75rem+env(safe-area-inset-right))] pl-[calc(0.75rem+env(safe-area-inset-left))] sm:pr-[calc(1.5rem+env(safe-area-inset-right))] sm:pl-[calc(1.5rem+env(safe-area-inset-left))] lg:pr-[calc(2rem+env(safe-area-inset-right))] lg:pl-[calc(2rem+env(safe-area-inset-left))]">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link
            to="/"
            aria-label="Về trang chủ OmniDine"
            className="flex min-h-11 shrink-0 touch-manipulation items-center rounded-lg focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <img
              src="/assets/home/brand-logo.png"
              alt="OmniDine"
              width="686"
              height="134"
              className="h-5 w-auto object-contain sm:h-6"
            />
          </Link>

          <PublicHeaderSearch
            isOpen={isSearchOpen}
            onOpenChange={setIsSearchOpen}
            returnFocusRef={mobileSearchButtonRef}
          />

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              ref={mobileSearchButtonRef}
              type="button"
              aria-label="Tìm kiếm"
              aria-controls="mobile-public-search"
              aria-expanded={isSearchOpen}
              onClick={() => setIsSearchOpen((previous) => !previous)}
              className="flex size-11 touch-manipulation items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none lg:hidden"
            >
              <Search aria-hidden="true" className="size-5" />
            </button>

            <LocationSelector onLocationChange={onLocationChange} />

            <button
              type="button"
              aria-label="Thông báo chưa khả dụng"
              title="Thông báo chưa khả dụng"
              disabled
              className="relative flex size-11 touch-manipulation items-center justify-center rounded-full text-muted-foreground opacity-50 disabled:cursor-not-allowed"
            >
              <Bell aria-hidden="true" className="size-5" />
            </button>

            {isAuthenticated && <AccountMenu showName />}
          </div>
        </div>
      </div>
    </header>
  )
}
