import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { NativeSelect } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import type { HoursSlot } from "../restaurant.types"

const days = [
  "Chủ nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
]

interface Props {
  hours: HoursSlot[] | null
  invalidDays: number[]
  onChange: (hours: HoursSlot[] | null) => void
  readOnly: boolean
}

export function OperatingHours({
  hours,
  invalidDays,
  onChange,
  readOnly,
}: Props) {
  const id = useId()
  function setDay(day: number, replacement?: HoursSlot) {
    const next = hours?.filter((slot) => slot.day !== day) ?? []
    if (replacement) next.push(replacement)
    onChange(next.length ? next : null)
  }

  return (
    <Card id="restaurant-hours" tabIndex={-1} className="scroll-mt-24">
      <CardHeader>
        <CardTitle>
          <h2>Giờ hoạt động</h2>
        </CardTitle>
        <CardDescription>
          Giờ hiển thị theo múi giờ Việt Nam. Lịch này không tự bật hoặc tắt
          nhận đơn.
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        {[1, 2, 3, 4, 5, 6, 0].map((day) => {
          const label = days[day]
          const slot = hours?.find((item) => item.day === day)
          const invalid = invalidDays.includes(day)
          const fieldId = `${id}-${day}`

          return (
            <div
              key={day}
              className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-2 py-2 first:pt-0 last:pb-0 md:grid-cols-[6rem_10rem_minmax(0,1fr)] md:gap-4"
            >
              <label htmlFor={fieldId} className="font-medium">
                {label}
              </label>
              <NativeSelect
                id={fieldId}
                name={`hours-${day}`}
                className="border-muted-foreground/80 focus:border-foreground"
                value={!slot ? "unset" : slot.is_closed ? "closed" : "open"}
                onChange={(event) => {
                  const status = event.target.value
                  setDay(
                    day,
                    status === "unset"
                      ? undefined
                      : { day, is_closed: status === "closed" }
                  )
                }}
              >
                <option value="unset">Chưa đặt</option>
                <option value="open">Mở cửa</option>
                <option value="closed">Đóng cửa</option>
              </NativeSelect>
              {slot && !slot.is_closed && (
                <div className="col-span-2 grid min-w-0 gap-2 md:col-span-1">
                  <div className="grid min-w-0 gap-2 min-[375px]:grid-cols-2">
                    {(["open_time", "close_time"] as const).map((field) => (
                      <label
                        key={field}
                        className="min-w-0 space-y-1 text-xs text-muted-foreground"
                      >
                        <span>
                          {field === "open_time"
                            ? "Giờ mở cửa"
                            : "Giờ đóng cửa"}
                          <span className="sr-only"> {label}</span>
                        </span>
                        <Input
                          type="time"
                          name={`${field}-${day}`}
                          className="border-muted-foreground/80 text-foreground focus-visible:border-foreground dark:scheme-dark"
                          required
                          value={slot[field] ?? ""}
                          aria-invalid={invalid}
                          aria-describedby={
                            invalid ? `${fieldId}-error` : undefined
                          }
                          onChange={(event) =>
                            setDay(day, {
                              ...slot,
                              [field]: event.target.value,
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  {invalid && (
                    <p
                      role="alert"
                      id={`${fieldId}-error`}
                      className="text-destructive"
                    >
                      {!slot.open_time || !slot.close_time
                        ? "Nhập đủ giờ mở và đóng cửa."
                        : "Giờ đóng cửa phải sau giờ mở cửa trong cùng ngày."}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
        {!readOnly && hours !== null && (
          <div className="pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onChange(null)}
            >
              Xóa giờ hoạt động
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
