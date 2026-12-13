import { parseObjectId } from "@/lib/query"

export function filterErrors(q: string, owner: string) {
  return {
    q: [...q.trim()].length > 100 ? "Nhập tối đa 100 ký tự." : undefined,
    owner:
      owner.trim() && !parseObjectId(owner.trim())
        ? "ID phải gồm 24 ký tự từ 0 đến 9 hoặc a đến f."
        : undefined,
  }
}

export function hasStatus<S extends string>(
  statuses: Record<S, string>,
  value: string
): value is S {
  return Object.hasOwn(statuses, value)
}

export function filterParams(
  q: string,
  owner: string,
  statusKey: string,
  status?: string
) {
  const next = new URLSearchParams()
  if (q.trim()) next.set("q", q.trim())
  if (status) next.set(statusKey, status)
  if (owner.trim()) next.set("owner_id", owner.trim().toLowerCase())
  return next
}
