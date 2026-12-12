import { useEffect, useId } from "react"
import { toast } from "sonner"

// Keep one notification per view. Stacked notices can cover the next page's controls.
export function usePageToast() {
  const id = useId()
  useEffect(() => {
    return () => {
      toast.dismiss(id)
    }
  }, [id])

  return {
    success: (message: string) => toast.success(message, { id }),
    warning: (message: string) => toast.warning(message, { id }),
    error: (message: string) => toast.error(message, { id }),
  }
}
