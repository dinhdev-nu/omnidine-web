import { useState, type MouseEvent } from "react"
import Button from "@/components/ui/ordering-button"
import { OrderSummary } from "./OrderSummary"
import type { OrderItem, OrderItemStatus } from "../order.types"
import {
  OrderActionDialog,
  type DialogState,
  type OrderControls,
} from "./OrderActionDialog"
import type { OrderAction } from "./order-action"

interface Props extends OrderControls {
  paymentPath?: string
}

function nextStep(status: OrderItemStatus, takeaway: boolean) {
  switch (status) {
    case "pending":
      return { status: "preparing", label: "Bắt đầu chế biến" } as const
    case "preparing":
      return { status: "ready", label: "Hoàn tất chế biến" } as const
    case "ready":
      return {
        status: "served",
        label: takeaway ? "Đã giao khách" : "Đã phục vụ",
      } as const
  }
}

export function OrderDetail({ paymentPath, ...controls }: Props) {
  const { order, role, items, suspended, saving, blocked, onChange } = controls
  const [dialog, setDialog] = useState<DialogState>()
  const owner = role === "owner"
  const pending =
    order.payment_status === "unpaid" &&
    order.status === "pending" &&
    order.source === "qr"
  const confirmed =
    order.payment_status === "unpaid" && order.status === "confirmed"
  const takeaway = order.order_type === "takeaway"
  const active = order.items.filter((item) => item.status !== "cancelled")
  const served = active.some((item) => item.status === "served")
  const canAdd =
    confirmed &&
    !suspended &&
    order.items.length < 1000 &&
    items.some((item) => item.is_available)
  const locked = saving || blocked
  function open(action: OrderAction, lineLabel?: string) {
    return (event: MouseEvent<HTMLButtonElement>) =>
      setDialog({
        action,
        lineLabel,
        orderId: order.id,
        version: order.version,
        role,
        trigger: event.currentTarget,
      })
  }
  function renderItemActions(item: OrderItem, label: string) {
    const step = confirmed && nextStep(item.status, takeaway)
    const editable = (pending || confirmed) && item.status === "pending"
    const canCancel =
      (pending || confirmed) &&
      active.length > 1 &&
      (editable ||
        (owner && (item.status === "preparing" || item.status === "ready")))
    if (!step && !editable && !canCancel) return null
    return (
      <div className="flex flex-wrap gap-2">
        {step && (
          <Button
            size="sm"
            disabled={locked}
            aria-label={step.label + " " + label}
            onClick={() =>
              void onChange({
                kind: "progress",
                itemId: item.id,
                status: step.status,
              })
            }
          >
            {step.label}
          </Button>
        )}
        {editable && (
          <Button
            size="sm"
            variant="outline"
            disabled={locked}
            aria-label={"Sửa món " + label}
            onClick={open({ kind: "edit", item }, label)}
          >
            Sửa món
          </Button>
        )}
        {canCancel && (
          <Button
            size="sm"
            variant="ghost"
            className="text-red-700"
            disabled={locked}
            aria-label={"Hủy món " + label}
            onClick={open({ kind: "cancelItem", item }, label)}
          >
            Hủy món
          </Button>
        )}
      </div>
    )
  }
  return (
    <section className="space-y-3 text-sm">
      {pending && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="outline"
            className="text-red-700"
            disabled={locked}
            onClick={open({ kind: "cancel" })}
          >
            Từ chối đơn
          </Button>
          <Button
            iconName="Check"
            disabled={locked}
            onClick={() => void onChange({ kind: "confirm" })}
          >
            Xác nhận đơn
          </Button>
        </div>
      )}
      <OrderSummary
        order={order}
        paymentPath={locked ? undefined : paymentPath}
        addItem={
          canAdd && (
            <Button
              variant="outline"
              size="sm"
              iconName="Plus"
              disabled={locked}
              onClick={open({ kind: "add" })}
            >
              Thêm món
            </Button>
          )
        }
        discount={
          confirmed &&
          owner && (
            <div className="px-3 pb-3">
              <Button
                variant="outline"
                fullWidth
                disabled={locked}
                onClick={open({ kind: "discount" })}
              >
                Giảm giá
              </Button>
            </div>
          )
        }
        renderItemActions={renderItemActions}
      >
        {confirmed && owner && !served && (
          <Button
            variant="outline"
            fullWidth
            className="text-red-700"
            disabled={locked}
            onClick={open({ kind: "cancel" })}
          >
            Hủy đơn
          </Button>
        )}
      </OrderSummary>
      {dialog && (
        <OrderActionDialog
          {...controls}
          dialog={dialog}
          onClose={() => setDialog(undefined)}
        />
      )}
    </section>
  )
}
