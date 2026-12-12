import { Moon, Sun } from "lucide-react"
import { Link } from "react-router-dom"

import { AccountMenu } from "@/components/navigation/AccountMenu"
import { useTheme } from "@/components/theme-context"
import { Button } from "@/components/ui/button"

export function SettingsHeader() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-border bg-background/80 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-sm sm:px-6">
      <Link
        to="/"
        className="flex min-h-11 touch-manipulation items-center rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label="OmniDine - Trang chủ"
      >
        <img
          src="/assets/home/brand-logo.png"
          alt="OmniDine"
          className="h-6 w-auto object-contain dark:invert"
        />
      </Link>
      <div className="flex items-center gap-2 sm:gap-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="text-muted-foreground hover:text-foreground"
          aria-label={
            isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
          }
        >
          {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </Button>
        <AccountMenu />
      </div>
    </header>
  )
}
