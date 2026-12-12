import type { PropsWithChildren } from "react"
import { Link, useLocation } from "react-router-dom"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AUTH_ROUTE_PATHS } from "@/routes/paths"

export function AuthLayout({
  registering,
  children,
}: PropsWithChildren<{ registering: boolean }>) {
  const { state } = useLocation()
  const active = registering ? "register" : "login"
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background pt-[calc(1.5rem+env(safe-area-inset-top))] pr-[calc(1rem+env(safe-area-inset-right))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pl-[calc(1rem+env(safe-area-inset-left))]">
      <Card className="w-full max-w-md min-w-0">
        <CardContent className="p-3 min-[375px]:p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <nav
              aria-label="Tài khoản"
              className="flex flex-1 gap-1 rounded-xl border border-border bg-secondary p-1"
            >
              {(["register", "login"] as const).map((tab) => (
                <Link
                  key={tab}
                  to={AUTH_ROUTE_PATHS[tab]}
                  state={state}
                  aria-current={active === tab ? "page" : undefined}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg font-medium text-foreground/75 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
                >
                  {tab === "register" ? "Đăng ký" : "Đăng nhập"}
                </Link>
              ))}
            </nav>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <Link to="/" aria-label="Đóng">
                <X />
              </Link>
            </Button>
          </div>
          {children}
        </CardContent>
      </Card>
    </main>
  )
}
