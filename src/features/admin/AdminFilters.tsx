import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import { filterErrors, filterParams } from "./admin-query"

export function AdminFilters({
  scope,
  values,
  statuses,
  statusKey,
  disabled,
}: {
  scope: string
  values: URLSearchParams
  statuses: Record<string, string>
  statusKey: "status" | "platform_status"
  disabled: boolean
}) {
  const [, setParams] = useSearchParams()
  // Back and pagination reset the draft without remounting the active field.
  const applied = {
    scope,
    q: values.get("q") ?? "",
    owner: values.get("owner_id") ?? "",
    status: values.get(statusKey) ?? "",
  }
  const [draft, setDraft] = useState(applied)
  if (draft.scope !== scope) setDraft(applied)
  const { q, owner, status } = draft
  const errors = filterErrors(q, owner)
  const restaurants = statusKey === "platform_status"

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (disabled || errors.q || errors.owner) return
        setParams(filterParams(q, owner, statusKey, status))
      }}
    >
      <TextField
        label="Tìm kiếm"
        name="q"
        type="search"
        placeholder={restaurants ? "Tên hoặc slug" : "Tên hoặc email"}
        wrapperClassName="min-w-0 flex-[1_1_12rem]"
        className="border-muted-foreground"
        value={q}
        onChange={(event) => setDraft({ ...draft, q: event.target.value })}
        error={errors.q}
      />
      <NativeSelect
        label="Trạng thái"
        name={statusKey}
        wrapperClassName={
          restaurants ? "min-w-0 flex-[1_1_14rem]" : "min-w-0 flex-[1_1_11rem]"
        }
        className="border-muted-foreground"
        value={status}
        onChange={(event) => setDraft({ ...draft, status: event.target.value })}
      >
        <option value="">Tất cả</option>
        {Object.entries(statuses).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </NativeSelect>
      {restaurants && (
        <TextField
          label="ID chủ nhà hàng"
          name="owner_id"
          wrapperClassName="min-w-0 flex-[1_1_14rem]"
          className="border-muted-foreground"
          value={owner}
          onChange={(event) =>
            setDraft({ ...draft, owner: event.target.value })
          }
          error={errors.owner}
        />
      )}
      <div className="flex gap-2">
        <Button
          type="submit"
          disabled={disabled || !!errors.q || !!errors.owner}
        >
          Lọc
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || (!q && !owner && !status && !values.size)}
          onClick={() => {
            setDraft({ scope, q: "", owner: "", status: "" })
            setParams({})
          }}
        >
          Xóa bộ lọc
        </Button>
      </div>
    </form>
  )
}
