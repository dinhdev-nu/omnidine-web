import type { PropsWithChildren } from "react"

import LandingFooter from "@/features/home/LandingFooter"
import LandingHeader from "@/features/home/LandingHeader"
import LandingNewsletter from "@/features/home/LandingNewsletter"
import "@/features/home/landing.css"

export function HomeLayout({ children }: PropsWithChildren) {
  return (
    <div className="landing">
      <a
        href="#main-content"
        className="fixed top-2 -left-[10000px] z-200 flex min-h-11 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background focus:left-2"
      >
        Chuyển đến nội dung chính
      </a>
      <LandingHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-[calc(100svh-var(--header-height))] outline-none"
      >
        {children}
      </main>
      <LandingNewsletter />
      <LandingFooter />
    </div>
  )
}
