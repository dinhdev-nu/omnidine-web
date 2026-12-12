import { useState, type FormEvent, type ReactNode } from "react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import type { StaffSaveResult } from "./useStaff"

interface Props {
  blocked: boolean
  saving: boolean
  invite: (email: string) => Promise<StaffSaveResult>
  children?: ReactNode
}

export function InviteStaffForm({ blocked, saving, invite, children }: Props) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked) return
    const email = String(new FormData(event.currentTarget).get("email")).trim()
    setError(undefined)
    const result = await invite(email)
    if (result === "saved" || result === "denied") setOpen(false)
    else setError(result?.message)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving || (next && blocked)) return
        setError(undefined)
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button
          iconName="UserPlus"
          disabled={blocked}
          size="sm"
          className="max-[360px]:px-2 max-[360px]:text-xs max-[360px]:[&>svg]:hidden"
        >
          Mời nhân viên
        </Button>
      </DialogTrigger>
      <DialogContent
        className="pos z-[1301] sm:max-w-md"
        overlayClassName="z-[1300] bg-black/45"
        showCloseButton={!saving}
      >
        <DialogHeader className="pr-7">
          <DialogTitle>Mời nhân viên</DialogTitle>
          <DialogDescription>
            Nhập email tài khoản OmniDine đã xác minh. Nhân viên cần chấp nhận
            lời mời để truy cập POS.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5 [&_[role=alert]]:text-red-700"
          onSubmit={submit}
        >
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={254}
            disabled={saving}
            error={error}
            onChange={() => setError(undefined)}
            className="border-muted-foreground/80 bg-card"
          />
          {children}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={saving}>
                Hủy
              </Button>
            </DialogClose>
            <Button type="submit" disabled={blocked} aria-busy={saving}>
              {saving ? "Đang gửi…" : "Gửi lời mời"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
