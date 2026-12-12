import type { ReactNode } from "react"
import { useDesktop } from "@/hooks/useDesktop"
import "@/styles/ordering.css"
import PosHeader from "./PosHeader"
import { PosSidebar, MobileNavigation } from "./PosSidebar"
import type { PosSection } from "./pos-sections"

interface LayoutProps {
  children: ReactNode
  sections: PosSection[]
  activeSection: string
}

export default function PosLayout({
  children,
  sections,
  activeSection,
}: LayoutProps) {
  const desktop = useDesktop()
  const navigation = { sections, activeSection }

  return (
    <div className="pos isolate flex h-dvh min-h-0 w-full flex-col bg-background pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <a
        href="#pos-main-content"
        className="fixed top-[calc(0.5rem+env(safe-area-inset-top))] left-[calc(0.5rem+env(safe-area-inset-left))] z-[1400] -translate-y-[calc(100%+1rem)] rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-transform focus-visible:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none"
      >
        Bỏ qua điều hướng POS
      </a>
      <PosHeader
        navigation={!desktop && <MobileNavigation {...navigation} />}
      />
      <div className="flex min-h-0 min-w-0 flex-1">
        {desktop && <PosSidebar {...navigation} />}
        <main
          id="pos-main-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
