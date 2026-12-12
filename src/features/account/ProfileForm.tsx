import { useState, type FormEvent } from "react"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TextField } from "@/components/ui/form-field"
import { Spinner } from "@/components/ui/spinner"
import { useCooldown } from "@/hooks/useCooldown"
import { getInitials } from "@/lib/avatar"
import { toAppError } from "@/services/core/error"
import type { UserProfile } from "@/services/core/types"
import { isCurrentSession, useSessionStore } from "@/stores/session-store"
import { updateMe, type ProfilePatch } from "./account.api"

export function ProfileForm({ user }: { user: UserProfile }) {
  const [draft, setDraft] = useState<ProfilePatch>({})
  const [isSaving, setIsSaving] = useState(false)
  const { seconds, onRateLimit } = useCooldown()
  const [saveError, setSaveError] = useState("")

  const fullName = draft.full_name ?? user.full_name
  const phone = draft.phone ?? user.phone ?? ""
  const normalizedName = fullName.trim()
  const normalizedPhone = phone.trim() || null
  const nameError = !normalizedName
    ? "Vui lòng nhập họ và tên."
    : [...normalizedName].length > 120
      ? "Họ và tên không được quá 120 ký tự."
      : undefined
  const phoneError =
    normalizedPhone && [...normalizedPhone].length > 30
      ? "Số điện thoại không được quá 30 ký tự."
      : undefined

  const changes: ProfilePatch = {}
  if (draft.full_name !== undefined && normalizedName !== user.full_name) {
    changes.full_name = normalizedName
  }
  if (draft.phone !== undefined && normalizedPhone !== user.phone) {
    changes.phone = normalizedPhone
  }
  const hasEdits = fullName !== user.full_name || phone !== (user.phone ?? "")
  const canSave =
    !seconds && !nameError && !phoneError && Object.keys(changes).length > 0

  function resetDraft() {
    setDraft({})
    setSaveError("")
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || isSaving) return
    const { sessionGeneration, setUser } = useSessionStore.getState()
    setIsSaving(true)
    setSaveError("")
    try {
      const updated = await updateMe(changes)
      if (!isCurrentSession(sessionGeneration)) return
      setUser(updated, sessionGeneration)
      resetDraft()
      toast.success("Đã cập nhật hồ sơ.")
    } catch (error) {
      if (!isCurrentSession(sessionGeneration)) return
      const failure = toAppError(error)
      onRateLimit(failure)
      setSaveError(
        failure.status === 429
          ? "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau."
          : "Chưa lưu được hồ sơ. Vui lòng kiểm tra thông tin và thử lại."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thông tin cá nhân</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar aria-hidden="true" className="size-14 sm:size-16">
            <AvatarFallback className="bg-primary text-xl font-semibold text-primary-foreground">
              {getInitials(user.full_name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1.5">
            <p className="font-medium wrap-anywhere">{user.email}</p>
            <div className="flex flex-wrap items-center gap-2">
              {user.email_verified_at && (
                <Badge variant="secondary">
                  <CheckCircle2 aria-hidden="true" />
                  Đã xác minh email
                </Badge>
              )}
              <Badge variant="outline">
                {user.system_role === "admin" ? "Quản trị viên" : "Thành viên"}
              </Badge>
            </div>
          </div>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          aria-busy={isSaving}
          className="space-y-5"
          onChange={() => setSaveError("")}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              label="Họ và tên"
              name="full_name"
              autoComplete="name"
              required
              disabled={isSaving}
              value={fullName}
              className="aria-[invalid=false]:border-muted-foreground/80 aria-[invalid=false]:focus:border-foreground"
              error={nameError}
              onChange={(event) =>
                setDraft({ ...draft, full_name: event.target.value })
              }
            />
            <TextField
              label="Số điện thoại"
              name="phone"
              type="tel"
              autoComplete="tel"
              description={
                user.phone
                  ? "Để trống nếu muốn xóa số đã lưu."
                  : "Không bắt buộc."
              }
              disabled={isSaving}
              value={phone}
              className="aria-[invalid=false]:border-muted-foreground/80 aria-[invalid=false]:focus:border-foreground"
              error={phoneError}
              onChange={(event) =>
                setDraft({ ...draft, phone: event.target.value })
              }
            />
          </div>
          {saveError && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={resetDraft}
              disabled={isSaving || !hasEdits}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={!canSave || isSaving}
              className="sm:px-5"
            >
              {isSaving && <Spinner />}
              {seconds
                ? `Thử lại sau ${seconds}s`
                : isSaving
                  ? "Đang lưu…"
                  : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
