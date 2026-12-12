import { useState, type FormEvent } from "react"
import {
  DialogClose,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog"
import { TextField } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { Textarea } from "@/components/ui/textarea"
import type { TableFields } from "../table.types"

interface Props {
  table?: TableFields
  onSave: (fields: TableFields) => void
  saving: boolean
  disabled: boolean
  issue: string
  outsidePage: boolean
  retry?: () => void
}

export function TableForm({
  table,
  onSave,
  saving,
  disabled,
  issue,
  outsidePage,
  retry,
}: Props) {
  const [errors, setErrors] = useState<
    Partial<Record<keyof TableFields, string>>
  >({})
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    const form = event.currentTarget
    const data = new FormData(form)
    const read = (name: keyof TableFields) =>
      String(data.get(name) ?? "").trim()
    const number = read("table_number")
    const capacity = read("capacity")
    const name = read("name")
    const notes = read("notes")
    const invalid: typeof errors = {}
    if (!number || [...number].length > 30)
      invalid.table_number = "Nhập số bàn từ 1 đến 30 ký tự."
    if (
      !/^\d+$/.test(capacity) ||
      Number(capacity) < 1 ||
      Number(capacity) > 100
    )
      invalid.capacity = "Nhập số chỗ từ 1 đến 100."
    if ([...name].length > 100) invalid.name = "Tên bàn tối đa 100 ký tự."
    if ([...notes].length > 2000) invalid.notes = "Ghi chú tối đa 2.000 ký tự."
    setErrors(invalid)
    const [first] = Object.keys(invalid)
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    onSave({
      table_number: number,
      capacity: Number(capacity),
      name: name || null,
      notes: notes || null,
    })
  }

  return (
    <form noValidate onSubmit={submit} className="min-w-0 space-y-4">
      <DialogHeader className="pr-11">
        <DialogTitle className="text-lg font-semibold">
          {table ? "Sửa thông tin bàn" : "Thêm bàn"}
        </DialogTitle>
        <DialogDescription>
          {table
            ? "Thay đổi không ảnh hưởng đến đơn đã tạo."
            : "Mã QR sẽ được tạo tự động khi thêm bàn."}
        </DialogDescription>
      </DialogHeader>
      {outsidePage && (
        <p role="status" className="rounded-md border bg-card p-3 text-sm">
          Bàn không còn trong danh sách hiện tại. Bạn vẫn có thể lưu thông tin
          bàn.
        </p>
      )}
      <fieldset disabled={saving} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <TextField
          label="Số bàn"
          name="table_number"
          required
          defaultValue={table?.table_number}
          placeholder="Ví dụ A1"
          error={errors.table_number}
          className="border-muted-foreground"
        />
        <TextField
          label="Sức chứa"
          name="capacity"
          inputMode="numeric"
          required
          defaultValue={table?.capacity ?? 4}
          error={errors.capacity}
          className="border-muted-foreground"
        />
        <TextField
          label="Tên bàn"
          name="name"
          defaultValue={table?.name ?? ""}
          placeholder="Ví dụ Cửa sổ"
          error={errors.name}
          wrapperClassName="sm:col-span-2"
          className="border-muted-foreground"
        />
        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="table-notes" className="font-medium">
            Ghi chú
          </label>
          <Textarea
            id="table-notes"
            name="notes"
            rows={3}
            defaultValue={table?.notes ?? ""}
            className="max-h-32 border-muted-foreground"
            aria-invalid={!!errors.notes}
            aria-describedby={errors.notes ? "table-notes-error" : undefined}
          />
          {errors.notes && (
            <p role="alert" id="table-notes-error" className="text-red-700">
              {errors.notes}
            </p>
          )}
        </div>
      </fieldset>
      {issue && (
        <p role="alert" className="text-red-700">
          {issue}
        </p>
      )}
      {retry && (
        <Button type="button" variant="outline" onClick={retry}>
          Thử lại
        </Button>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button disabled={saving} variant="outline">
            Hủy
          </Button>
        </DialogClose>
        <Button type="submit" disabled={disabled}>
          {saving ? "Đang lưu…" : table ? "Lưu thay đổi" : "Tạo bàn"}
        </Button>
      </DialogFooter>
    </form>
  )
}
