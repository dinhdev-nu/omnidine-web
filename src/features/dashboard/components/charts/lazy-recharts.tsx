import { lazy, Suspense, type ReactNode } from "react"

interface LazyChartProps {
  children: ReactNode
}

export function LazyChart({ children }: LazyChartProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="size-full animate-pulse rounded-lg bg-muted/40 motion-reduce:animate-none"
        />
      }
    >
      {children}
    </Suspense>
  )
}

// Keep named imports visible to Rollup so unused chart types can be removed.
export const Area = lazy(() =>
  import("recharts").then(({ Area }) => ({ default: Area }))
)

export const AreaChart = lazy(() =>
  import("recharts").then(({ AreaChart }) => ({ default: AreaChart }))
)

export const Bar = lazy(() =>
  import("recharts").then(({ Bar }) => ({ default: Bar }))
)

export const BarChart = lazy(() =>
  import("recharts").then(({ BarChart }) => ({ default: BarChart }))
)

export const CartesianGrid = lazy(() =>
  import("recharts").then(({ CartesianGrid }) => ({ default: CartesianGrid }))
)

export const Legend = lazy(() =>
  import("recharts").then(({ Legend }) => ({ default: Legend }))
)

export const Line = lazy(() =>
  import("recharts").then(({ Line }) => ({ default: Line }))
)

export const LineChart = lazy(() =>
  import("recharts").then(({ LineChart }) => ({ default: LineChart }))
)

export const Pie = lazy(() =>
  import("recharts").then(({ Pie }) => ({ default: Pie }))
)

export const PieChart = lazy(() =>
  import("recharts").then(({ PieChart }) => ({ default: PieChart }))
)

export const Tooltip = lazy(() =>
  import("recharts").then(({ Tooltip }) => ({ default: Tooltip }))
)

export const XAxis = lazy(() =>
  import("recharts").then(({ XAxis }) => ({ default: XAxis }))
)

export const YAxis = lazy(() =>
  import("recharts").then(({ YAxis }) => ({ default: YAxis }))
)
