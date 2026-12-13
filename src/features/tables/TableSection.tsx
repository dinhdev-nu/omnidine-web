import { useRef } from "react"
import { Link } from "react-router-dom"
import { Users } from "lucide-react"
import ConfirmationDialog from "@/components/ui/confirmation-dialog"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import Button from "@/components/ui/ordering-button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { posOrderPath } from "@/routes/paths"
import { TableForm } from "./components/TableForm"
import { TableQrDialog } from "./components/TableQrDialog"
import { useTables } from "./hooks/useTables"
import type { TableFilter, TableSectionProps } from "./table.types"

const filters = [
  { value: "all", label: "Tất cả" },
  { value: "available", label: "Trống", dot: "bg-success" },
  { value: "occupied", label: "Có khách", dot: "bg-warning" },
  { value: "inactive", label: "Ngừng dùng", dot: "bg-muted-foreground" },
] satisfies { value: TableFilter; label: string; dot?: string }[]

export default function TableSection(props: TableSectionProps) {
  const {
    list,
    filter,
    chooseFilter,
    page,
    setPage,
    dialog,
    openDialog,
    current,
    saving,
    disabled,
    issue,
    outsidePage,
    retry,
    saveFields,
    toggle,
    rotate,
  } = useTables(props)
  const trigger = useRef<HTMLElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { data, error, loading, retryIn, retryable, refresh } = list
  const pagination = data?.pagination
  function open(button: HTMLElement, next: NonNullable<typeof dialog>) {
    trigger.current = button
    openDialog(next)
  }

  return (
    <section
      className="mx-auto max-w-7xl min-w-0 space-y-3 p-3 sm:space-y-4 sm:p-6"
      aria-labelledby="table-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="table-heading"
          ref={heading}
          tabIndex={-1}
          className="text-lg font-bold text-foreground min-[360px]:text-xl sm:text-2xl"
        >
          Bàn ăn{" "}
          {pagination && (
            <span className="text-sm font-normal text-muted-foreground">
              ({pagination.total})
            </span>
          )}
        </h2>
        {props.canManage && (
          <Button
            size="sm"
            iconName="Plus"
            disabled={disabled}
            onClick={(event) => open(event.currentTarget, { kind: "create" })}
          >
            Thêm bàn
          </Button>
        )}
      </div>

      <div
        role="group"
        aria-label="Lọc theo trạng thái bàn"
        className="grid grid-cols-2 gap-2 border-b border-border pb-3 sm:flex sm:flex-wrap"
      >
        {filters.map(({ value, label, dot }) => (
          <Button
            key={value}
            size="sm"
            variant={filter === value ? "default" : "outline"}
            className="gap-2 px-3"
            aria-pressed={filter === value}
            disabled={saving || retryIn > 0}
            onClick={() => chooseFilter(value)}
          >
            {dot && (
              <span
                aria-hidden="true"
                className={cn("size-2 shrink-0 rounded-full", dot)}
              />
            )}
            {label}
          </Button>
        ))}
      </div>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 text-sm"
        >
          <p>
            {error.status === 403 || error.status === 404
              ? "Bạn không còn quyền xem bàn của nhà hàng này."
              : data
                ? "Chưa thể cập nhật. Danh sách đang hiển thị dữ liệu lần trước."
                : "Không thể tải danh sách bàn."}
          </p>
          {retryable && (
            <Button
              variant="outline"
              disabled={loading || !!retryIn}
              onClick={() => void refresh()}
            >
              {retryIn ? `Thử lại sau ${retryIn}s` : "Thử lại"}
            </Button>
          )}
        </div>
      )}
      {!data && loading && (
        <output className="flex items-center justify-center gap-2 py-14 text-sm">
          <Spinner />
          Đang tải bàn…
        </output>
      )}
      {data && (
        <>
          {data.data.length === 0 && (
            <p className="py-14 text-center text-sm text-muted-foreground">
              {filter === "all" && page === 1
                ? "Nhà hàng chưa có bàn."
                : "Không có bàn phù hợp."}
            </p>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3 sm:gap-4">
            {data.data.map((table) => {
              const number = table.table_number
              const busy =
                table.status === "occupied" || table.active_order_id !== null
              const toggleLabel = table.is_active ? "Ngừng dùng" : "Bật lại"
              return (
                <article
                  key={table.id}
                  aria-label={`Bàn ${number}`}
                  className="flex min-w-0 flex-col rounded-lg border border-border bg-card text-sm"
                >
                  <div className="flex-1 space-y-2 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold wrap-anywhere">
                        Bàn {number}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2 rounded-full",
                            !table.is_active
                              ? "bg-muted-foreground"
                              : busy
                                ? "bg-warning"
                                : "bg-success"
                          )}
                        />
                        {!table.is_active
                          ? "Ngừng dùng"
                          : busy
                            ? "Có khách"
                            : "Trống"}
                      </span>
                    </div>
                    {table.name && (
                      <p className="wrap-anywhere">{table.name}</p>
                    )}
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Users aria-hidden="true" className="size-4" />
                      {table.capacity} chỗ
                    </p>
                    {table.active_order_id && (
                      <Link
                        className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
                        to={posOrderPath(props.slug, table.active_order_id)}
                        aria-label={"Xem đơn bàn " + number}
                      >
                        Xem đơn hàng
                      </Link>
                    )}
                    {table.notes && (
                      <details>
                        <summary className="cursor-pointer text-sm text-primary">
                          Ghi chú
                        </summary>
                        <p className="mt-1 wrap-anywhere whitespace-pre-wrap">
                          {table.notes}
                        </p>
                      </details>
                    )}
                  </div>
                  {props.canManage && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-border p-2">
                      <Button
                        size="icon"
                        variant="outline"
                        disabled={disabled}
                        aria-label={`Sửa bàn ${number}`}
                        title="Sửa bàn"
                        iconName="Edit2"
                        onClick={(event) =>
                          open(event.currentTarget, { kind: "edit", table })
                        }
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        disabled={disabled}
                        aria-label={`Mã QR bàn ${number}`}
                        title="Mã QR"
                        iconName="QrCode"
                        onClick={(event) =>
                          open(event.currentTarget, { kind: "qr", table })
                        }
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="ml-auto"
                        disabled={disabled || busy}
                        aria-label={`${toggleLabel} bàn ${number}`}
                        title={
                          busy
                            ? "Hãy hoàn tất đơn trước khi ngừng dùng bàn."
                            : undefined
                        }
                        onClick={(event) =>
                          open(event.currentTarget, { kind: "toggle", table })
                        }
                      >
                        {toggleLabel}
                      </Button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
          {(page > 1 || data.pagination.total_pages > 1) && (
            <nav
              aria-label="Phân trang bàn"
              className="flex flex-wrap items-center justify-center gap-2 text-sm"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || saving || !!retryIn}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </Button>
              <span>
                Trang {page} / {data.pagination.total_pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >= data.pagination.total_pages || saving || !!retryIn
                }
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </Button>
            </nav>
          )}
        </>
      )}
      {props.canManage &&
        dialog &&
        (dialog.kind === "toggle" ? (
          <ConfirmationDialog
            isOpen
            className="pos wrap-anywhere"
            returnFocusRef={trigger}
            isLoading={saving}
            confirmDisabled={disabled}
            title={dialog.table.is_active ? "Ngừng dùng bàn?" : "Bật lại bàn?"}
            message={`Bàn ${dialog.table.table_number} ${dialog.table.is_active ? "sẽ không nhận đơn mới" : "sẽ dùng lại mã QR hiện tại"}.`}
            confirmText={dialog.table.is_active ? "Ngừng dùng" : "Bật lại"}
            onClose={() => openDialog()}
            onConfirm={toggle}
          >
            {issue && (
              <p role="alert" className="mt-2 text-red-700">
                {issue}
              </p>
            )}
          </ConfirmationDialog>
        ) : (
          <Dialog
            open
            onOpenChange={(next) => {
              if (!next) openDialog()
            }}
          >
            <DialogContent
              className="pos sm:max-w-md"
              overlayClassName="bg-black/45"
              showCloseButton={!saving}
              onCloseAutoFocus={(event) => {
                event.preventDefault()
                if (
                  trigger.current?.isConnected &&
                  !trigger.current.matches(":disabled")
                )
                  trigger.current.focus()
                else heading.current?.focus()
              }}
            >
              {dialog.kind === "qr" ? (
                current && (
                  <TableQrDialog
                    key={current.qr_code}
                    table={current}
                    isPublished={props.isPublished}
                    onRotate={rotate}
                    saving={saving}
                    disabled={disabled}
                    issue={issue}
                  />
                )
              ) : (
                <TableForm
                  table={dialog.kind === "edit" ? dialog.table : undefined}
                  onSave={saveFields}
                  outsidePage={outsidePage}
                  retry={retry}
                  saving={saving}
                  disabled={disabled}
                  issue={issue}
                />
              )}
            </DialogContent>
          </Dialog>
        ))}
    </section>
  )
}
