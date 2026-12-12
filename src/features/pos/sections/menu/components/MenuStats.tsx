import React from "react"
import Icon from "@/components/AppIcon"

interface MenuStatsData {
  total: number
  available: number
  unavailable: number
}

interface MenuStatsProps {
  stats: MenuStatsData
}

const numberFormatter = new Intl.NumberFormat("vi-VN")

const formatNumber = (num: number): string => numberFormatter.format(num)

const MenuStats: React.FC<MenuStatsProps> = ({ stats }) => {
  const statusItems = [
    { label: "Đang bán", value: stats.available, dotColor: "bg-emerald-500" },
    { label: "Tạm ngưng", value: stats.unavailable, dotColor: "bg-rose-500" },
  ]

  return (
    <section
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      aria-label="Thống kê thực đơn"
    >
      <div className="group relative overflow-hidden rounded-lg border border-blue-500/20 bg-white backdrop-blur-sm transition-[box-shadow,transform] duration-300 hover:scale-[1.01] hover:shadow-md motion-reduce:transition-none motion-reduce:hover:scale-100 dark:bg-card">
        <div className="relative p-3">
          <div className="flex items-center gap-3">
            <div className="rounded-lg border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent p-2 ring-1 ring-inset">
              <Icon name="Utensils" size={18} className="text-blue-500" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-600 dark:text-muted-foreground">
                Tổng số món theo bộ lọc
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-foreground">
                {formatNumber(stats.total)}
              </h3>
            </div>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-lg border border-cyan-500/20 bg-white backdrop-blur-sm dark:bg-card">
        <div className="relative p-3">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-cyan-100 p-2 ring-1 ring-cyan-200 ring-inset dark:bg-cyan-500/10 dark:ring-cyan-500/20">
              <Icon
                name="Package"
                size={16}
                className="text-cyan-600 dark:text-cyan-500"
              />
            </div>
            <p className="text-xs font-medium text-gray-600 dark:text-muted-foreground">
              Trạng thái món trên trang này
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {statusItems.map((status) => (
              <span
                key={status.label}
                className="inline-flex items-center gap-1.5 rounded-md bg-gray-50 px-2 py-1 dark:bg-muted/50"
              >
                <span
                  className={`size-1.5 rounded-full ${status.dotColor}`}
                  aria-hidden="true"
                />
                <span className="text-[11px] text-gray-600 dark:text-muted-foreground">
                  {status.label}
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-foreground">
                  {formatNumber(status.value)}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default MenuStats
