export function getInitials(fullName: string | undefined | null): string {
  if (!fullName?.trim()) return "?"

  const parts = fullName.trim().split(/\s+/)

  return parts.length >= 2
    ? `${Array.from(parts[0])[0]}${Array.from(parts[parts.length - 1])[0]}`.toUpperCase()
    : Array.from(parts[0]).slice(0, 2).join("").toUpperCase()
}
