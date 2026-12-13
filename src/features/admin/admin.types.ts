import type { PageQuery, UserProfile } from "@/services/core/types"

export interface AdminUser extends UserProfile {
  status_reason: string | null
  status_changed_at: string | null
  status_changed_by_user_id: string | null
}

export interface AdminQuery<S extends string> extends PageQuery {
  q?: string
  status?: S
}
