import { useState } from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { Link } from "react-router-dom"
import Icon from "@/components/AppIcon"
import Button from "@/components/ui/ordering-button"
import { useRequiredPosData } from "@/features/pos/contexts/usePosContext"
import { cn } from "@/lib/utils"
import { posPath } from "@/routes/paths"
import type { PosSection } from "./pos-sections"

interface NavigationProps {
  sections: PosSection[]
  activeSection: string
}

function Links({
  sections,
  activeSection,
  collapsed,
  mobile,
}: NavigationProps & { collapsed?: boolean; mobile?: boolean }) {
  const { restaurant } = useRequiredPosData()
  const base = posPath(restaurant.slug)
  return (
    <nav
      aria-label="Các khu vực POS"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain",
        collapsed ? "flex flex-col items-center gap-2 p-2" : "space-y-2 p-4"
      )}
    >
      {sections.map((item) => {
        const active = item.path === activeSection
        const link = (
          <Link
            key={item.path}
            to={item.path ? base + "/" + item.path : base}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex min-h-11 w-full touch-manipulation items-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none",
              collapsed ? "size-11 shrink-0 justify-center" : "gap-3 px-4",
              active
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted"
            )}
          >
            <Icon
              name={item.icon}
              size={20}
              aria-hidden="true"
              className="shrink-0"
            />
            {!collapsed && (
              <span className="min-w-0 flex-1 py-2 text-left">
                <span className="block truncate text-sm font-medium">
                  {item.label}
                </span>
                <span
                  className={cn(
                    "block truncate text-xs",
                    !active && "text-muted-foreground"
                  )}
                >
                  {item.description}
                </span>
              </span>
            )}
          </Link>
        )
        return mobile ? (
          <DialogPrimitive.Close key={item.path} asChild>
            {link}
          </DialogPrimitive.Close>
        ) : (
          link
        )
      })}
    </nav>
  )
}

export function PosSidebar(props: NavigationProps) {
  const [isCollapsed, setCollapsed] = useState(false)
  return (
    <aside
      aria-label="Điều hướng POS"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-card transition-[width] duration-300 motion-reduce:transition-none",
        isCollapsed ? "w-16" : "w-60"
      )}
    >
      <div className="border-b border-border p-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed((value) => !value)}
          className="hover-scale w-full"
          aria-label={
            isCollapsed
              ? "Mở rộng thanh điều hướng"
              : "Thu gọn thanh điều hướng"
          }
          aria-expanded={!isCollapsed}
        >
          <Icon
            name={isCollapsed ? "ChevronRight" : "ChevronLeft"}
            size={20}
            aria-hidden="true"
          />
        </Button>
      </div>

      <Links {...props} collapsed={isCollapsed} />
    </aside>
  )
}

export function MobileNavigation(props: NavigationProps) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Mở menu điều hướng"
          className="shrink-0"
        >
          <Icon name="Menu" size={20} aria-hidden="true" />
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[1200] bg-black/50 backdrop-blur-sm transition-opacity duration-200 data-[state=closed]:opacity-0 data-[state=open]:opacity-100 motion-reduce:transition-none" />
        <DialogPrimitive.Content className="pos fixed top-0 left-[env(safe-area-inset-left)] z-[1201] flex h-dvh w-80 max-w-[calc(100vw_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)_-_1rem)] flex-col border-r border-border bg-card shadow-2xl transition-transform duration-300 focus:outline-none data-[state=closed]:-translate-x-full data-[state=open]:translate-x-0 motion-reduce:transition-none">
          <DialogPrimitive.Description className="sr-only">
            Chọn khu vực cần thao tác trong hệ thống POS.
          </DialogPrimitive.Description>

          <div className="flex items-center justify-between border-b border-border p-4 pt-[calc(1rem+env(safe-area-inset-top))]">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary">
                <Icon name="Store" size={20} color="white" aria-hidden="true" />
              </span>
              <DialogPrimitive.Title className="truncate font-semibold text-foreground">
                Điều hướng POS
              </DialogPrimitive.Title>
            </div>

            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Đóng menu điều hướng"
              >
                <Icon name="X" size={20} aria-hidden="true" />
              </Button>
            </DialogPrimitive.Close>
          </div>

          <Links {...props} mobile />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
