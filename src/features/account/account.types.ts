export interface UserProfile {
  id: string
  email: string
  full_name: string
  phone: string | null
  system_role: "admin" | "user"
  status: "pending" | "active" | "inactive"
  email_verified_at: string | null
  created_at: string
  updated_at: string
}
