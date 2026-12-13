import { useState, type FormEvent } from "react"
import {
  ImageUploadField,
  type ImageSelection,
} from "@/features/media/ImageUploadField"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { TextField } from "@/components/ui/form-field"
import { Spinner } from "@/components/ui/spinner"
import { RestaurantProfileFields } from "./components/RestaurantProfileFields"
import { OperatingHours } from "./components/OperatingHours"
import {
  reconcileSettings,
  restaurantFieldLabels,
  settingsForm,
  type SettingsDraft,
  type SettingsEdits,
} from "./restaurant-form"
import type { Restaurant, RestaurantPatch } from "./restaurant.types"

interface Props {
  restaurant: Restaurant
  disabled: boolean
  saving: boolean
  onUpload: (file: File) => Promise<boolean>
  onRefresh: () => void
  onSave: (changes: RestaurantPatch) => Promise<boolean>
}

export function RestaurantSettings({
  restaurant,
  disabled,
  saving,
  onSave,
  onUpload,
  onRefresh,
}: Props) {
  const [image, setImage] = useState<ImageSelection>()
  const [edits, setEdits] = useState<SettingsEdits>()
  if (edits && edits.base !== restaurant) {
    setEdits(reconcileSettings(restaurant, edits))
  }
  const archived = !!restaurant.deleted_at
  const blocked = disabled || archived
  const draft = edits?.values ?? {}
  const { profile, rates, hours, errors, invalidDays, patch, canSave, dirty } =
    settingsForm(restaurant, draft)
  const conflicts =
    edits?.conflicts.filter((field) => dirty.includes(field)) ?? []

  function change<K extends keyof SettingsDraft>(
    field: K,
    value: SettingsDraft[K]
  ) {
    setEdits({
      base: restaurant,
      values: { ...draft, [field]: value },
      conflicts,
    })
  }

  function resolveConflicts(keepDraft: boolean) {
    const values = { ...draft }
    if (!keepDraft) {
      for (const field of conflicts) delete values[field]
    }
    setEdits({ base: restaurant, values, conflicts: [] })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked || image || !canSave || conflicts.length) return
    if (await onSave(patch)) setEdits(undefined)
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-busy={saving}
      aria-label="Hồ sơ nhà hàng"
    >
      <fieldset
        disabled={blocked}
        className="min-w-0 space-y-5 disabled:[&_:disabled]:opacity-100"
      >
        <RestaurantProfileFields
          values={profile}
          onChange={change}
          errors={errors}
        >
          {!archived && (
            <ImageUploadField
              label="Ảnh nhà hàng"
              src={restaurant.logo_url}
              disabled={blocked}
              selection={image}
              onSelect={setImage}
              onUpload={onUpload}
              onRefresh={onRefresh}
            />
          )}
        </RestaurantProfileFields>
        <Card id="restaurant-rates" tabIndex={-1} className="scroll-mt-24">
          <CardHeader>
            <CardTitle>
              <h2>Thuế và phí dịch vụ</h2>
            </CardTitle>
            <CardDescription>
              Chỉ áp dụng cho đơn mới. Đơn vị tiền tệ là {restaurant.currency}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {(["tax_rate", "service_charge_rate"] as const).map((field) => (
              <TextField
                key={field}
                name={field}
                label={restaurantFieldLabels[field]}
                inputMode="decimal"
                required
                value={rates[field]}
                onChange={(event) => change(field, event.target.value)}
                className="aria-[invalid=false]:border-muted-foreground/80 aria-[invalid=false]:focus:border-foreground"
                error={errors[field]}
              />
            ))}
          </CardContent>
        </Card>
        <OperatingHours
          hours={hours}
          invalidDays={invalidDays}
          readOnly={archived}
          onChange={(value) => change("operating_hours", value)}
        />
        {conflicts.length > 0 && (
          <div className="space-y-3 rounded-xl border bg-card p-4 text-sm">
            <p role="alert">
              Dữ liệu đã thay đổi ở nơi khác cho các trường{" "}
              {conflicts
                .map((field) => restaurantFieldLabels[field])
                .join(", ")}
              . Nếu giữ bản nháp, lần lưu tiếp theo sẽ ghi đè các trường này.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => resolveConflicts(false)}
              >
                Dùng dữ liệu đã lưu
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => resolveConflicts(true)}
              >
                Giữ bản nháp
              </Button>
            </div>
          </div>
        )}
        {!archived && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={!dirty.length && !image}
              onClick={() => {
                setImage(undefined)
                setEdits(undefined)
              }}
            >
              Hủy thay đổi
            </Button>
            <Button
              type="submit"
              className="sm:px-5"
              disabled={!!image || !canSave || conflicts.length > 0}
            >
              {saving && <Spinner />}
              {saving ? "Đang lưu…" : "Lưu thay đổi"}
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  )
}
