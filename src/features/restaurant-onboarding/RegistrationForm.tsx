import { useState, type FormEvent } from "react"
import { ChevronLeft } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { TextField } from "@/components/ui/form-field"
import { Spinner } from "@/components/ui/spinner"
import { RestaurantProfileFields } from "@/features/restaurants/components/RestaurantProfileFields"
import {
  emptyProfile,
  normalizeProfile,
  profileErrors,
} from "@/features/restaurants/restaurant-form"
import { WORKSPACE_PATH } from "@/routes/paths"
import { useRestaurantOnboarding } from "./useRestaurantOnboarding"
import { isValidSlug, useSlugAvailability } from "./useSlugAvailability"

export function RegistrationForm({ userId }: { userId: string }) {
  const {
    recovery,
    recheck,
    resumeEditing,
    error,
    conflict,
    seconds,
    submitting,
    submit,
  } = useRestaurantOnboarding(userId)
  const [profile, setProfile] = useState(emptyProfile)
  const [slugInput, setSlugInput] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const slug = slugInput.trim()
  const validSlug = isValidSlug(slug)
  const available = useSlugAvailability(!recovery && validSlug ? slug : "")
  const taken = !!slug && (conflict === slug || available === false)
  const checking = validSlug && !taken && available === undefined
  const slugError = taken
    ? "Đường dẫn này đã được sử dụng. Hãy chọn đường dẫn khác."
    : !validSlug && (showErrors || slug)
      ? "Nhập từ 3 đến 80 ký tự, chỉ dùng chữ thường không dấu, số và dấu gạch ngang giữa các từ."
      : undefined

  const errors = profileErrors(profile)
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || checking || seconds || recovery) return
    setShowErrors(true)
    if (!validSlug || taken || Object.keys(errors).length) {
      const invalid = new Set(Object.keys(errors))
      if (!validSlug || taken) invalid.add("slug")
      const first = Array.from(event.currentTarget.elements).find(
        (input) =>
          (input instanceof HTMLInputElement ||
            input instanceof HTMLTextAreaElement) &&
          invalid.has(input.name)
      )
      if (first instanceof HTMLElement) first.focus()
      return
    }
    void submit({ ...normalizeProfile(profile), slug })
  }

  if (recovery) {
    const loading = recovery.status === "checking"
    return (
      <section
        id="create-restaurant-form"
        tabIndex={-1}
        className="space-y-4 rounded-xl border bg-card p-5"
      >
        <div role={loading ? "status" : "alert"} className="space-y-2">
          <h2 className="font-semibold">
            {loading
              ? "Đang kiểm tra nhà hàng đã gửi"
              : "Chưa xác nhận được kết quả tạo nhà hàng"}
          </h2>
          <p className="wrap-anywhere text-muted-foreground">
            {loading
              ? "Đang tìm đường dẫn"
              : recovery.status === "missing"
                ? "Chưa tìm thấy nhà hàng của bạn có đường dẫn"
                : "Không thể tải danh sách để kiểm tra đường dẫn"}{" "}
            <strong className="text-foreground">{recovery.slug}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!loading && (
            <Button type="button" disabled={!!seconds} onClick={recheck}>
              {seconds ? `Thử lại sau ${seconds}s` : "Kiểm tra lại"}
            </Button>
          )}
          {recovery.status === "missing" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSlugInput(recovery.slug)
                resumeEditing()
              }}
            >
              Tiếp tục chỉnh sửa
            </Button>
          )}
          <Button asChild variant="ghost">
            <Link to={WORKSPACE_PATH}>Về danh sách</Link>
          </Button>
        </div>
      </section>
    )
  }

  return (
    <form
      id="create-restaurant-form"
      tabIndex={-1}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={submitting}
      className="scroll-mt-20 space-y-5 [&_input]:scroll-my-24 [&_textarea]:scroll-my-24"
    >
      <RestaurantProfileFields
        values={profile}
        onChange={(field, value) =>
          setProfile((current) => ({ ...current, [field]: value }))
        }
        errors={showErrors ? errors : undefined}
        disabled={submitting}
      >
        <TextField
          required
          label="Đường dẫn nhà hàng"
          name="slug"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="pho-ha-noi"
          value={slugInput}
          onChange={(event) => setSlugInput(event.target.value)}
          disabled={submitting}
          className="aria-[invalid=false]:border-muted-foreground/80 aria-[invalid=false]:focus:border-foreground"
          error={slugError}
          description={
            <span aria-live="polite">
              {checking
                ? "Đang kiểm tra đường dẫn…"
                : available === true
                  ? "Có thể sử dụng. Đường dẫn sẽ cố định sau khi tạo."
                  : available === null
                    ? "Chưa kiểm tra được đường dẫn. Hệ thống sẽ kiểm tra khi tạo."
                    : "Dùng 3–80 ký tự gồm chữ thường không dấu, số và dấu gạch ngang. Không thể đổi sau khi tạo."}
            </span>
          }
        />
      </RestaurantProfileFields>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-8 sm:px-8 [@media(max-height:500px)]:static">
        <Button variant="ghost" asChild>
          <Link to={WORKSPACE_PATH}>
            <ChevronLeft />
            {submitting ? "Về danh sách" : "Hủy bỏ"}
          </Link>
        </Button>
        <Button
          type="submit"
          disabled={submitting || checking || !!seconds}
          className="min-w-0 max-sm:grow sm:px-8"
        >
          {submitting && <Spinner />}
          {submitting
            ? "Đang tạo…"
            : seconds
              ? `Thử lại sau ${seconds}s`
              : "Tạo nhà hàng"}
        </Button>
      </div>
    </form>
  )
}
