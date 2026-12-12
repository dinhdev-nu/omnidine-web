import {
  CircleHelp,
  CirclePlus,
  Compass,
  LogIn,
  LogOut,
  Shield,
  Store,
  UserPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { Link, useMatch, useNavigate } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UserProfile } from "@/features/account/account.types"
import { logout } from "@/features/auth/session"
import { getInitials } from "@/lib/avatar"
import { cn } from "@/lib/utils"
import {
  ACCOUNT_SECTION_PATHS,
  AUTH_ROUTE_PATHS,
  GUEST_RESTAURANTS_ROUTE_PATH,
  RESTAURANT_ONBOARDING_ROUTE_PATH,
  WORKSPACE_PATH,
} from "@/routes/paths"
import { useSessionStore } from "@/stores/session-store"

const MENU_ITEM_CLASS =
  "min-h-11 cursor-pointer gap-2 rounded-md px-2 py-2 font-medium"
const MENU_LABEL_CLASS = "px-2 py-1 text-xs font-medium text-muted-foreground"

interface AccountMenuLinkProps {
  children: ReactNode
  icon: LucideIcon
  to: string
}

function AccountMenuLink({ children, icon: Icon, to }: AccountMenuLinkProps) {
  return (
    <DropdownMenuItem asChild className={MENU_ITEM_CLASS}>
      <Link to={to}>
        <Icon />
        <span>{children}</span>
      </Link>
    </DropdownMenuItem>
  )
}

function AccountActions({ user }: { user: UserProfile }) {
  const navigate = useNavigate()
  const publicPage = useMatch("/public/*")

  async function handleLogout() {
    // Private pages should not become the next account’s return destination.
    const pending = logout()
    if (!publicPage) navigate(AUTH_ROUTE_PATHS.login, { replace: true })
    await pending
    if (publicPage && useSessionStore.getState().status === "logout-failed")
      navigate(AUTH_ROUTE_PATHS.login, { replace: true })
  }

  return (
    <>
      <DropdownMenuLabel className="flex items-center gap-3 rounded-md px-2 py-2 text-foreground">
        <Avatar className="size-9">
          <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">
            {getInitials(user.full_name)}
          </AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold">
            {user.full_name}
          </span>
          <span className="truncate text-xs font-normal text-muted-foreground">
            {user.email}
          </span>
        </span>
      </DropdownMenuLabel>

      <DropdownMenuSeparator />

      <DropdownMenuGroup>
        <DropdownMenuLabel className={MENU_LABEL_CLASS}>
          Nhà hàng
        </DropdownMenuLabel>
        <AccountMenuLink icon={Compass} to={GUEST_RESTAURANTS_ROUTE_PATH}>
          Khám phá nhà hàng
        </AccountMenuLink>
        <AccountMenuLink icon={Store} to={WORKSPACE_PATH}>
          Nhà hàng của bạn
        </AccountMenuLink>
        <AccountMenuLink
          icon={CirclePlus}
          to={RESTAURANT_ONBOARDING_ROUTE_PATH}
        >
          Đăng ký đối tác
        </AccountMenuLink>
      </DropdownMenuGroup>

      <DropdownMenuSeparator />

      <DropdownMenuGroup>
        <DropdownMenuLabel className={MENU_LABEL_CLASS}>
          Tài khoản
        </DropdownMenuLabel>
        <AccountMenuLink icon={UserRound} to={ACCOUNT_SECTION_PATHS.profile}>
          Hồ sơ
        </AccountMenuLink>
        <AccountMenuLink icon={Shield} to={ACCOUNT_SECTION_PATHS.security}>
          Bảo mật
        </AccountMenuLink>
        <AccountMenuLink icon={CircleHelp} to="/#support">
          Trợ giúp
        </AccountMenuLink>
      </DropdownMenuGroup>

      <DropdownMenuSeparator />

      <DropdownMenuItem
        className={MENU_ITEM_CLASS}
        variant="destructive"
        onSelect={() => void handleLogout()}
      >
        <LogOut />
        Đăng xuất
      </DropdownMenuItem>
    </>
  )
}

export function AccountMenu({ showName = false }: { showName?: boolean }) {
  const user = useSessionStore((state) =>
    state.status === "authenticated" ? state.user : null
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex size-11 touch-manipulation items-center justify-center rounded-full bg-secondary text-foreground ring-1 ring-border/60 transition-[background-color,box-shadow,color] duration-200 hover:bg-secondary/80 hover:ring-border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none data-[state=open]:bg-secondary data-[state=open]:ring-border motion-reduce:transition-none",
            showName &&
              "gap-2 bg-transparent hover:bg-muted md:w-auto md:max-w-44 md:px-2"
          )}
          aria-label="Mở menu tài khoản"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
              {user ? (
                getInitials(user.full_name)
              ) : (
                <UserRound className="size-4" />
              )}
            </AvatarFallback>
          </Avatar>
          {showName && (
            <span className="hidden min-w-0 truncate text-sm font-medium md:block">
              {user?.full_name ?? "Khách"}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="z-[1200] w-64 max-w-[calc(100vw-1rem)] rounded-lg border-border bg-popover p-1.5 shadow-md"
      >
        {user ? (
          <AccountActions user={user} />
        ) : (
          <DropdownMenuGroup>
            <AccountMenuLink icon={Compass} to={GUEST_RESTAURANTS_ROUTE_PATH}>
              Tìm nhà hàng
            </AccountMenuLink>
            <AccountMenuLink icon={LogIn} to={AUTH_ROUTE_PATHS.login}>
              Đăng nhập
            </AccountMenuLink>
            <AccountMenuLink icon={UserPlus} to={AUTH_ROUTE_PATHS.register}>
              Đăng ký
            </AccountMenuLink>
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
