import { NativeSelect, TextField } from "@/components/ui/form-field"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { statusLabels } from "../order-query"
import type { ListOrdersQuery } from "../order.types"

export interface TableOption {
  id: string
  table_number: string
  name: string | null
}

export function OrderFilters({
  query,
  tables,
  disabled,
  update,
  reset,
}: {
  query: ListOrdersQuery
  tables?: TableOption[]
  disabled: boolean
  update: (key: string, value: string) => void
  reset: () => void
}) {
  const hasFilter = !!(
    query.status ||
    query.order_type ||
    query.date ||
    query.table_id
  )
  return (
    <fieldset
      disabled={disabled}
      className={cn(
        "grid min-w-0 grid-cols-2 items-end gap-3 rounded-lg border bg-card p-3 sm:p-4",
        tables
          ? "lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
          : "max-sm:grid-cols-1 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] [&_input]:border-muted-foreground [&_select]:border-muted-foreground"
      )}
    >
      <legend className="sr-only">Bộ lọc đơn hàng</legend>
      <NativeSelect
        label="Trạng thái đơn"
        name="status"
        value={query.status ?? ""}
        onChange={(e) => update("status", e.target.value)}
      >
        <option value="">Tất cả</option>
        {Object.entries(statusLabels).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        label="Loại đơn"
        name="order_type"
        value={query.order_type ?? ""}
        onChange={(e) => update("order_type", e.target.value)}
      >
        <option value="">Tất cả</option>
        <option value="dine_in">Tại bàn</option>
        <option value="takeaway">Mang về</option>
      </NativeSelect>
      {tables && (
        <NativeSelect
          label="Bàn"
          name="table_id"
          disabled={query.order_type === "takeaway"}
          value={query.table_id ?? ""}
          onChange={(e) => update("table_id", e.target.value)}
        >
          <option value="">Tất cả</option>
          {query.table_id && !tables.some((t) => t.id === query.table_id) && (
            <option value={query.table_id}>Bàn đã chọn</option>
          )}
          {tables.map((t) => (
            <option value={t.id} key={t.id}>
              {t.table_number}
              {t.name && " · " + t.name}
            </option>
          ))}
        </NativeSelect>
      )}
      <TextField
        label="Ngày tạo"
        name="date"
        type="date"
        className="min-w-0 px-2"
        value={query.date ?? ""}
        onChange={(e) => update("date", e.target.value)}
      />
      <Button
        type="button"
        variant="ghost"
        disabled={!hasFilter}
        onClick={reset}
        className={tables ? "col-span-full lg:col-auto" : "min-h-11"}
      >
        Xóa bộ lọc
      </Button>
    </fieldset>
  )
}
