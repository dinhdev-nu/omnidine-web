import { useCallback, useRef, useState, type ReactNode } from "react"
import { RefreshCw } from "lucide-react"
import { Navigate, useSearchParams } from "react-router-dom"

import { Pagination } from "@/components/Pagination"
import { ResourceStateMessage } from "@/components/ResourceStateMessage"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { sessionRateKey } from "@/hooks/read-limit"
import { usePageToast } from "@/hooks/usePageToast"
import { useResource } from "@/hooks/useResource"
import { parsePage } from "@/lib/query"
import type { Page } from "@/services/core/types"
import { useSessionStore } from "@/stores/session-store"

import { AdminFilters } from "./AdminFilters"
import { filterErrors, filterParams, hasStatus } from "./admin-query"
import { AdminStatusDialog, type StatusChange } from "./AdminStatusDialog"
import type { AdminQuery } from "./admin.types"

interface Row<S> {
  name: string
  summary: string
  status: S
  details: ReactNode
  action?: StatusChange
}

export function AdminList<
  T extends { id: string; updated_at: string },
  S extends string,
>({
  title,
  resource,
  statuses,
  load,
  describe,
}: {
  title: string
  resource: "users" | "restaurants"
  statuses: Record<S, string>
  load: (
    query: AdminQuery<S> & { owner_id?: string },
    signal: AbortSignal
  ) => Promise<Page<T>>
  describe: (item: T) => Row<S>
}) {
  const [params] = useSearchParams()
  const heading = useRef<HTMLHeadingElement>(null)
  const toast = usePageToast()
  const userId = useSessionStore((s) => s.user?.id)
  const generation = useSessionStore((s) => s.sessionGeneration)
  const users = resource === "users"
  const label = users ? "tài khoản" : "nhà hàng"
  const statusKey = users ? "status" : "platform_status"
  const requested = params.get(statusKey) ?? ""
  const status = hasStatus(statuses, requested) ? requested : undefined
  const page = parsePage(params.get("page"))
  const q = params.get("q")?.trim() ?? ""
  const owner = users
    ? ""
    : (params.get("owner_id")?.trim().toLowerCase() ?? "")
  const errors = filterErrors(q, owner)
  const invalid = !!errors.q || !!errors.owner
  const read = useCallback(
    (signal: AbortSignal) =>
      load(
        {
          page,
          limit: 20,
          status,
          q: q || undefined,
          ...(owner && { owner_id: owner }),
        },
        signal
      ),
    [page, q, status, owner, load]
  )
  const rateKey = sessionRateKey(userId, "admin/" + resource)
  const list = useResource(invalid ? null : read, false, "session", { rateKey })
  const { data, loading, error, retryIn } = list
  const last = Math.max(1, data?.pagination.total_pages ?? 1)
  const filters = filterParams(q, owner, statusKey, status)
  function linkTo(value: number) {
    const next = new URLSearchParams(filters)
    if (value > 1) next.set("page", String(value))
    return "?" + next
  }

  const scope = generation + "/" + resource + linkTo(page)
  const [selected, setSelected] = useState<{
    item: T
    action: StatusChange
    trigger: HTMLButtonElement
    scope: string
  }>()
  if (selected && (scope !== selected.scope || error?.status === 403))
    setSelected(undefined)

  if (data && page > last) return <Navigate to={linkTo(last)} replace />

  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold">
          {title}
        </h2>
        {!list.retryable && (
          <Button
            type="button"
            variant="outline"
            disabled={invalid || loading}
            onClick={() => void list.refresh()}
          >
            <RefreshCw aria-hidden="true" /> Tải lại
          </Button>
        )}
      </div>
      <AdminFilters
        scope={scope}
        values={filters}
        statusKey={statusKey}
        statuses={statuses}
        disabled={!!retryIn}
      />
      {!invalid && (!data || error) && (
        <ResourceStateMessage label={"danh sách " + label} resource={list} />
      )}
      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p role="status">
              {data.pagination.total} {label}
            </p>
            <Pagination
              page={page}
              last={last}
              label={label}
              disabled={!!retryIn}
              linkTo={linkTo}
            />
          </div>
          {data.data.length ? (
            <ul className="divide-y rounded-xl border bg-card text-sm">
              {data.data.map((item) => {
                const { name, summary, status, action, details } =
                  describe(item)
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4"
                  >
                    <div className="min-w-0 flex-[1_1_17rem] space-y-1 wrap-anywhere">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          id={"admin-" + item.id}
                          className="min-w-0 font-semibold"
                        >
                          {name}
                        </h3>
                        <Badge
                          variant={
                            status === "active" ? "secondary" : "outline"
                          }
                        >
                          {statuses[status]}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">{summary}</p>
                      <details>
                        <summary className="w-fit cursor-pointer py-3 font-medium focus-visible:outline-2">
                          Chi tiết
                        </summary>
                        <div className="space-y-1">{details}</div>
                      </details>
                    </div>
                    {action ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={loading}
                        aria-haspopup="dialog"
                        aria-describedby={"admin-" + item.id}
                        onClick={(event) =>
                          setSelected({
                            item,
                            action,
                            trigger: event.currentTarget,
                            scope,
                          })
                        }
                      >
                        {action.label}
                      </Button>
                    ) : (
                      <span className="py-2 text-muted-foreground">
                        Quản trị viên
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm">Không tìm thấy {label}.</p>
          )}
        </>
      )}
      {selected && (
        <AdminStatusDialog
          action={selected.action}
          trigger={selected.trigger}
          heading={heading}
          loading={loading}
          stale={
            !data?.data.some(
              (item) =>
                item.id === selected.item.id &&
                item.updated_at === selected.item.updated_at
            )
          }
          isCurrent={list.isCurrent}
          rateKey={rateKey + "/status"}
          generation={generation}
          close={() => setSelected(undefined)}
          finish={(success, message) => {
            setSelected(undefined)
            if (success) toast.success(message)
            else toast.warning(message)
            void list.refresh()
          }}
        />
      )}
    </section>
  )
}
