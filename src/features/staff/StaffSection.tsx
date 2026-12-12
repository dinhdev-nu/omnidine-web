import { useState } from "react"
import { Users } from "lucide-react"
import ConfirmationDialog from "@/components/ui/confirmation-dialog"
import { NativeSelect } from "@/components/ui/form-field"
import Button from "@/components/ui/ordering-button"
import { Spinner } from "@/components/ui/spinner"
import { useDesktop } from "@/hooks/useDesktop"
import { InviteStaffForm } from "./InviteStaffForm"
import { StaffList } from "./StaffList"
import { staffAction, staffStatuses } from "./staff"
import { useStaff } from "./useStaff"

interface Props {
  restaurantId: string
  slug: string
}

export default function StaffSection({ restaurantId, slug }: Props) {
  const {
    list,
    inaccessible,
    page,
    setPage,
    status,
    filter,
    blocked,
    saving,
    seconds,
    error,
    selected,
    setSelected,
    save,
  } = useStaff(restaurantId, slug)
  const desktop = useDesktop()
  const [table, setTable] = useState(false)
  const action = selected && staffAction(selected)
  const { data, loading } = list
  const locked = !!list.retryIn || saving
  const feedback = list.error ? (
    <div role="alert" className="space-y-3 text-sm">
      <p>
        {list.retryable
          ? "Không thể tải danh sách nhân viên."
          : "Không thể truy cập danh sách nhân viên của nhà hàng này."}
      </p>
      {list.retryable && (
        <Button
          type="button"
          variant="outline"
          disabled={loading || locked}
          onClick={() => void list.refresh()}
        >
          {list.retryIn ? `Thử lại sau ${list.retryIn}s` : "Thử lại"}
        </Button>
      )}
    </div>
  ) : seconds > 0 ? (
    <p role="alert">Bạn thao tác quá nhanh. Thử lại sau {seconds}s.</p>
  ) : null

  return (
    <section
      aria-labelledby="staff-section-title"
      className="mx-auto max-w-7xl space-y-3 p-3 sm:space-y-4 sm:p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="staff-section-title"
          className="text-lg font-bold text-foreground min-[360px]:text-xl sm:text-2xl"
        >
          Quản lý nhân viên
        </h2>
        {!inaccessible && (
          <InviteStaffForm blocked={blocked} saving={saving} invite={save}>
            {feedback}
          </InviteStaffForm>
        )}
      </header>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3 sm:p-4">
        <NativeSelect
          name="staff_status_filter"
          label="Trạng thái"
          value={status ?? ""}
          disabled={locked}
          options={[
            { value: "", label: "Tất cả trạng thái" },
            ...staffStatuses,
          ]}
          onChange={(event) =>
            filter(
              staffStatuses.find(
                (option) => option.value === event.target.value
              )?.value
            )
          }
          className="border-muted-foreground/80"
          wrapperClassName="min-w-0 flex-1 sm:max-w-64"
        />
        {data && (
          <p role="status" className="py-3 text-sm text-muted-foreground">
            {data.pagination.total} kết quả
          </p>
        )}
        {desktop && (
          <fieldset className="ml-auto">
            <legend className="mb-2 text-sm font-medium">Kiểu hiển thị</legend>
            <div className="flex gap-2">
              <Button
                variant={table ? "outline" : "default"}
                size="sm"
                aria-pressed={!table}
                iconName="Grid3X3"
                onClick={() => setTable(false)}
              >
                Thẻ
              </Button>
              <Button
                variant={table ? "default" : "outline"}
                size="sm"
                aria-pressed={table}
                iconName="List"
                onClick={() => setTable(true)}
              >
                Bảng
              </Button>
            </div>
          </fieldset>
        )}
      </div>

      {feedback}
      {error && <p role="alert">{error}</p>}
      {list.error ? null : !data ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 py-10"
        >
          <Spinner />
          Đang tải danh sách nhân viên…
        </div>
      ) : data.data.length > 0 ? (
        <StaffList
          members={data.data}
          showTable={desktop && table}
          blocked={blocked}
          onSelect={setSelected}
        />
      ) : (
        <div role="status" className="space-y-3 py-10 text-center">
          <Users
            className="mx-auto size-10 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="font-medium">
            {status
              ? "Không có nhân viên ở trạng thái này."
              : "Chưa có nhân viên nào."}
          </p>
          {status && (
            <Button variant="outline" onClick={() => filter()}>
              Xóa bộ lọc
            </Button>
          )}
        </div>
      )}
      {data && data.pagination.total_pages > 1 && (
        <nav
          aria-label="Phân trang nhân viên"
          className="flex flex-wrap items-center justify-between gap-2 sm:justify-end"
        >
          <Button
            variant="outline"
            size="icon"
            iconName="ChevronLeft"
            aria-label="Trang trước"
            disabled={page <= 1 || locked}
            onClick={() => setPage(page - 1)}
          />
          <span aria-live="polite" className="text-sm">
            Trang {page} / {data.pagination.total_pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            iconName="ChevronRight"
            aria-label="Trang sau"
            disabled={page >= data.pagination.total_pages || locked}
            onClick={() => setPage(page + 1)}
          />
        </nav>
      )}
      {selected && action && (
        <ConfirmationDialog
          className="pos wrap-anywhere"
          isOpen
          title={action.label}
          message={`${selected.user.full_name} (${selected.user.email}). ${action.message}`}
          variant={action.target === "inactive" ? "danger" : "default"}
          isLoading={saving}
          confirmDisabled={blocked}
          onClose={() => setSelected(null)}
          onConfirm={() => void save(selected)}
        >
          {feedback}
        </ConfirmationDialog>
      )}
    </section>
  )
}
