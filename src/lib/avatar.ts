export function getInitials(fullName: string | undefined | null): string {
  if (!fullName?.trim()) return "?"

  const parts = fullName.trim().split(/\s+/)

  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase()
}

type AvatarUser = {
  avatar_url?: string | null
  avatar?: string | null
  profileImage?: string | null
}

export function resolveUserAvatar(user: AvatarUser | null): string {
  return (
    user?.avatar_url ||
    user?.avatar ||
    user?.profileImage ||
    "/assets/home/avatar-placeholder-1.png"
  )
}
