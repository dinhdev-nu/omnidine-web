import { useRef } from "react"

import Icon from "@/components/AppIcon"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import Button from "@/components/ui/ordering-button"
import type { OrderTableDetailItemRowProps } from "./order-table-desktop.types"

const statusActions = [
  { status: "preparing", label: "Báo đang làm" },
  { status: "ready", label: "Báo làm xong" },
  { status: "served", label: "Đã lên món" },
] as const

const itemClassName = "min-h-11 px-3 py-2 focus:bg-muted focus:text-foreground"

export function OrderItemActions({
  order,
  item,
  onUpdateOrderItemStatus,
  onCancelOrderItemClick,
}: Omit<OrderTableDetailItemRowProps, "isActionable">) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemId = item.id || ""

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          variant="ghost"
          size="icon"
          className="ml-1 text-muted-foreground hover:text-foreground"
          aria-label={`Mở thao tác cho ${item.item_name}`}
        >
          <Icon name="MoreVertical" size={14} aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="shadow-modal z-1150 w-36 overscroll-contain border border-border ring-0"
      >
        {statusActions.map(({ status, label }) => (
          <DropdownMenuItem
            key={status}
            className={itemClassName}
            onSelect={() => onUpdateOrderItemStatus?.(order, itemId, status)}
          >
            {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-11 px-3 py-2 text-destructive focus:bg-muted focus:text-destructive"
          onSelect={() =>
            onCancelOrderItemClick?.(order, itemId, triggerRef.current)
          }
        >
          Hủy món
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
