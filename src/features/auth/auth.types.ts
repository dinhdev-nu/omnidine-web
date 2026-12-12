import type { UserProfile } from "@/features/account/account.types"

export interface LoginInput {
  email: string
  password: string
  remember_me: boolean
}

export interface RegisterInput {
  full_name: string
  email: string
  password: string
}

export interface SessionResult {
  access_token: string
  token_type: "Bearer"
  expires_in: number
  session_expires_at: string
  user: UserProfile
}
