import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { NativeSelect, TextField } from "@/components/ui/form-field"
import { filterErrors, filterParams } from "./admin-query"

export function AdminFilters({
  values,
  statuses,
  statusKey,
  disabled,
}: {
  values: URLSearchParams
  statuses: Record<string, string>
  statusKey: "status" | "platform_status"
  disabled: boolean
}) {
  const [, setParams] = useSearchParams()
  const [q, setQ] = useState(values.get("q") ?? "")
  const [owner, setOwner] = useState(values.get("owner_id") ?? "")
  const [status, setStatus] = useState(values.get(statusKey) ?? "")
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
        onChange={(event) => setQ(event.target.value)}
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
        onChange={(event) => setStatus(event.target.value)}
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
          onChange={(event) => setOwner(event.target.value)}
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
            setQ("")
            setOwner("")
            setStatus("")
            setParams({})
          }}
        >
          Xóa bộ lọc
        </Button>
      </div>
    </form>
  )
}
