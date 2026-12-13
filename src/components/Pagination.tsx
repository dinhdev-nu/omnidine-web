import { ChevronLeft, ChevronRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

export function Pagination({
  page,
  last,
  label,
  disabled,
  linkTo,
}: {
  page: number
  last: number
  label: string
  disabled: boolean
  linkTo: (page: number) => string
}) {
  if (last <= 1) return null
  return (
    <nav className="flex items-center gap-3" aria-label={"Phân trang " + label}>
      {page > 1 && !disabled && (
        <Button asChild variant="outline" size="icon">
          <Link aria-label="Trang trước" to={linkTo(page - 1)}>
            <ChevronLeft />
          </Link>
        </Button>
      )}
      <span>
        Trang {page}/{last}
      </span>
      {page < last && !disabled && (
        <Button asChild variant="outline" size="icon">
          <Link aria-label="Trang sau" to={linkTo(page + 1)}>
            <ChevronRight />
          </Link>
        </Button>
      )}
    </nav>
  )
}
