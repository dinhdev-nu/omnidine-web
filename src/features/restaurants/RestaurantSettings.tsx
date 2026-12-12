import { useState, type FormEvent } from "react"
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
import { settingsForm, type SettingsDraft } from "./restaurant-form"
import type { Restaurant, RestaurantPatch } from "./restaurant.types"

interface Props {
  restaurant: Restaurant
  disabled: boolean
  saving: boolean
  onSave: (changes: RestaurantPatch) => Promise<boolean>
}

export function RestaurantSettings({
  restaurant,
  disabled,
  saving,
  onSave,
}: Props) {
  const [draft, setDraft] = useState<SettingsDraft>({})
  const archived = !!restaurant.deleted_at
  const blocked = disabled || archived
  const { profile, rates, hours, errors, invalidDays, patch, canSave } =
    settingsForm(restaurant, archived ? {} : draft)

  function change<K extends keyof SettingsDraft>(
    field: K,
    value: SettingsDraft[K]
  ) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked || !canSave) return
    if (await onSave(patch)) setDraft({})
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
        />
        <Card>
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
                label={field === "tax_rate" ? "Thuế (%)" : "Phí dịch vụ (%)"}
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
        {!archived && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={!Object.keys(draft).length}
              onClick={() => setDraft({})}
            >
              Hủy thay đổi
            </Button>
            <Button type="submit" className="sm:px-5" disabled={!canSave}>
              {saving && <Spinner />}
              {saving ? "Đang lưu…" : "Lưu thay đổi"}
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  )
}
