import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import Button from "@/components/ui/ordering-button"
import type { Membership } from "@/features/workspace/workspace.types"
import { getInitials } from "@/lib/avatar"
import { staffAction, staffStatuses } from "./staff"

const dateTime = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

const dots = {
  active: "bg-success",
  pending: "bg-warning",
  inactive: "bg-muted-foreground",
  declined: "bg-destructive",
}

interface Props {
  members: Membership[]
  showTable: boolean
  blocked: boolean
  onSelect: (member: Membership) => void
}

export function StaffList({ members, showTable, blocked, onSelect }: Props) {
  const rows = members.map((member) => {
    const { user, status, updated_at } = member
    const identity = (
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-10" aria-hidden="true">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">
            {getInitials(user.full_name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold">{user.full_name}</p>
          <p className="text-sm font-normal text-muted-foreground">
            {user.email}
          </p>
        </div>
      </div>
    )
    const badge = (
      <span className="inline-flex items-center gap-2 text-sm">
        <span
          className={`size-2 shrink-0 rounded-full ${dots[status]}`}
          aria-hidden="true"
        />
        {status === "inactive"
          ? member.accepted_at
            ? "Đã ngừng truy cập"
            : "Đã rút lời mời"
          : staffStatuses.find((option) => option.value === status)?.label}
      </span>
    )
    const date = (
      <time dateTime={updated_at}>{dateTime.format(new Date(updated_at))}</time>
    )
    const action = (
      <Button
        variant="outline"
        size="sm"
        className="border-muted-foreground/70"
        fullWidth={!showTable}
        disabled={blocked}
        aria-haspopup="dialog"
        onClick={() => onSelect(member)}
      >
        {staffAction(member).label}
      </Button>
    )

    if (showTable)
      return (
        <tr key={member.id} className="border-t">
          <th scope="row" className="p-4">
            {identity}
          </th>
          <td className="px-2 py-4">{badge}</td>
          <td className="px-2 py-4 text-muted-foreground">{date}</td>
          <td className="p-4 text-right">{action}</td>
        </tr>
      )
    return (
      <article
        key={member.id}
        aria-label={user.full_name}
        className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4"
      >
        {identity}
        <div className="mt-auto space-y-1 border-t pt-3">
          {badge}
          <p className="text-sm text-muted-foreground">Cập nhật {date}</p>
        </div>
        {action}
      </article>
    )
  })
  if (!showTable)
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-6">
        {rows}
      </div>
    )

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <table
        className="w-full table-fixed text-left text-sm"
        aria-label="Danh sách nhân viên"
      >
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="p-4">
              Nhân viên
            </th>
            <th scope="col" className="w-40 px-2">
              Trạng thái
            </th>
            <th scope="col" className="w-32 px-2">
              Cập nhật
            </th>
            <th scope="col" className="w-52 p-4 text-right">
              Thao tác
            </th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  )
}
