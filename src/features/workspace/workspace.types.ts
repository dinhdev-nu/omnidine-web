import type { Restaurant } from "@/features/restaurants/restaurant.types"
import type { UserProfile } from "@/services/core/types"

export interface Workspace {
  restaurant: Restaurant
  role: "owner" | "staff"
  membership_id: string | null
}

type UserSummary = Pick<UserProfile, "id" | "email" | "full_name">

export interface Membership {
  id: string
  restaurant_id: string
  user_id: string
  user: UserSummary
  status: "pending" | "active" | "inactive" | "declined"
  version: number
  invited_at: string
  accepted_at: string | null
  responded_at: string | null
  status_changed_by_user_id: string | null
  created_at: string
  updated_at: string
}

export interface Invitation {
  membership: Membership
  restaurant: Pick<Restaurant, "id" | "name" | "slug">
  inviter: UserSummary
}

export type InvitationAction = "accept" | "decline"
