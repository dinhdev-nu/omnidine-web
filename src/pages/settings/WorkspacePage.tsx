import { Link, Navigate, useSearchParams } from "react-router-dom"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { InvitationList } from "@/features/workspace/InvitationList"
import { ListRestaurantsSection } from "@/features/workspace/ListRestaurantsSection"
import { useWorkspace } from "@/features/workspace/useWorkspace"
import { WORKSPACE_PATH } from "@/routes/paths"

const views = [
  { id: "all", label: "Nơi làm việc", empty: "Bạn chưa có nơi làm việc nào." },
  {
    id: "owned",
    label: "Sở hữu",
    empty: "Bạn chưa có nhà hàng nào trong danh sách sở hữu.",
  },
  {
    id: "archived",
    label: "Đã lưu trữ",
    empty: "Bạn chưa lưu trữ nhà hàng nào.",
  },
  { id: "invitations", label: "Lời mời", empty: "Bạn chưa có lời mời nào." },
] as const
type View = (typeof views)[number]["id"]

function workspaceUrl(view: View, page = 1) {
  const query = new URLSearchParams()
  if (view !== "all") query.set("view", view)
  if (page > 1) query.set("page", String(page))
  return query.size ? `${WORKSPACE_PATH}?${query}` : WORKSPACE_PATH
}

export default function WorkspacePage() {
  const [params] = useSearchParams()
  const view = views.find(({ id }) => id === params.get("view")) ?? views[0]
  const requested = Number(params.get("page"))
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1
  const { data, loading, error, refresh, retryIn, response } = useWorkspace(
    view.id,
    page
  )
  const last = Math.max(1, data?.pagination.total_pages ?? 1)

  // Responding to the final invitation can remove the page now being viewed.
  if (data && page > last) {
    return <Navigate to={workspaceUrl(view.id, last)} replace />
  }

  return (
    <div className="space-y-4">
      <nav
        aria-label="Danh sách nhà hàng"
        className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1 sm:grid-cols-4"
      >
        {views.map(({ id, label }) => (
          <Button
            key={id}
            asChild
            variant={id === view.id ? "default" : "ghost"}
            className="px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            <Link
              to={workspaceUrl(id)}
              aria-current={id === view.id ? "page" : undefined}
            >
              {label}
            </Link>
          </Button>
        ))}
      </nav>

      {error ? (
        <div role="alert" className="space-y-3 py-6 text-center text-sm">
          <p>
            {view.id === "invitations"
              ? "Không thể tải lời mời."
              : "Không thể tải danh sách nhà hàng."}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={loading || !!retryIn}
            onClick={() => void refresh()}
          >
            {retryIn ? `Thử lại sau ${retryIn}s` : "Thử lại"}
          </Button>
        </div>
      ) : !data ? (
        <output className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
          <Spinner aria-hidden="true" /> Đang tải danh sách…
        </output>
      ) : !data.data.length ? (
        <p
          role="status"
          className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground"
        >
          {view.empty}
        </p>
      ) : data.kind === "invitations" ? (
        <InvitationList
          invitations={data.data}
          loading={loading}
          {...response}
        />
      ) : (
        <ListRestaurantsSection entries={data.data} />
      )}

      {last > 1 && (
        <nav
          aria-label="Phân trang"
          className="flex flex-wrap items-center justify-center gap-3 text-sm"
        >
          {page > 1 && (
            <Button asChild variant="outline" size="icon">
              <Link
                to={workspaceUrl(view.id, page - 1)}
                aria-label="Trang trước"
              >
                <ChevronLeft />
              </Link>
            </Button>
          )}
          <span aria-live="polite">
            Trang {page} / {last}
          </span>
          {page < last && (
            <Button asChild variant="outline" size="icon">
              <Link to={workspaceUrl(view.id, page + 1)} aria-label="Trang sau">
                <ChevronRight />
              </Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  )
}
