import { useId, type ChangeEvent, type ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TextField } from "@/components/ui/form-field"
import { Textarea } from "@/components/ui/textarea"
import type { ProfileValues } from "../restaurant-form"

interface Props {
  values: ProfileValues
  onChange: (field: keyof ProfileValues, value: string) => void
  errors?: Partial<Record<keyof ProfileValues, string>>
  disabled?: boolean
  children?: ReactNode
}

export function RestaurantProfileFields({
  values,
  onChange,
  errors = {},
  disabled,
  children,
}: Props) {
  const descriptionId = useId()

  function control(field: keyof ProfileValues) {
    return {
      name: field,
      value: values[field],
      disabled,
      error: errors[field],
      className:
        "aria-[invalid=false]:border-muted-foreground/80 aria-[invalid=false]:focus:border-foreground",
      onChange: (event: ChangeEvent<HTMLInputElement>) =>
        onChange(field, event.target.value),
    }
  }

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Thông tin nhà hàng</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <TextField
            {...control("name")}
            label="Tên nhà hàng"
            autoComplete="organization"
            required
          />
          {children}
          <div className="space-y-2">
            <label htmlFor={descriptionId} className="font-medium">
              Mô tả
            </label>
            <Textarea
              id={descriptionId}
              name="description"
              value={values.description}
              disabled={disabled}
              onChange={(event) => onChange("description", event.target.value)}
              placeholder="Giới thiệu ngắn về nhà hàng"
              className="min-h-24 border-muted-foreground/80 bg-background focus-visible:border-foreground"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? `${descriptionId}-error` : undefined
              }
            />
            {errors.description && (
              <p
                id={`${descriptionId}-error`}
                className="text-destructive"
                role="alert"
              >
                {errors.description}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Địa chỉ và liên hệ</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <TextField
            {...control("address")}
            label="Địa chỉ"
            autoComplete="street-address"
            required
          />
          <TextField
            {...control("city")}
            label="Tỉnh/thành phố"
            autoComplete="address-level1"
            required
          />
          <TextField
            {...control("phone")}
            label="Số điện thoại"
            type="tel"
            autoComplete="tel"
          />
        </CardContent>
      </Card>
    </div>
  )
}
