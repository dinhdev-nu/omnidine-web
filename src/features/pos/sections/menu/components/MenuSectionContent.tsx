import { MenuDialogs } from "./MenuDialogs"
import { MenuContent } from "./MenuContent"
import { MenuFiltersPanel } from "./MenuFiltersPanel"
import { MenuLoadingState } from "./MenuLoadingState"
import { MenuPageHeader } from "./MenuPageHeader"
import { MenuPagination } from "./MenuPagination"
import { MenuResultsSummary } from "./MenuResultsSummary"
import Button from "@/components/ui/ordering-button"
import type { MenuSectionViewProps } from "./menu-section-content.types"

export function MenuSectionContent({ controller }: MenuSectionViewProps) {
  if (controller.isLoadingData) {
    return <MenuLoadingState />
  }

  if (controller.loadError) {
    return (
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <h1 className="text-2xl font-bold text-pretty text-foreground">
          Quản lý thực đơn
        </h1>
        <div
          className="mt-4 flex min-h-48 flex-col items-start justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:p-6"
          role="alert"
        >
          <div>
            <h2 className="font-semibold text-foreground">
              Không thể tải thực đơn
            </h2>
            <p className="mt-1 text-sm break-words text-muted-foreground">
              {controller.loadError}
            </p>
          </div>
          <Button
            variant="outline"
            iconName="RefreshCw"
            iconPosition="left"
            disabled={controller.retryIn > 0}
            onClick={controller.retry}
          >
            {controller.retryIn
              ? `Thử lại sau ${controller.retryIn}s`
              : "Thử lại"}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <fieldset className="min-w-0" disabled={controller.isSaving}>
        <MenuPageHeader controller={controller} />
        <MenuFiltersPanel controller={controller} />
        <MenuResultsSummary controller={controller} />
        {(controller.categories.length > 0 || controller.items.length > 0) && (
          <MenuContent controller={controller} />
        )}
        <MenuPagination controller={controller} />
      </fieldset>
      <MenuDialogs controller={controller} />
    </div>
  )
}
