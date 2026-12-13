export function parseObjectId(value: string | null) {
  return value && /^[0-9a-f]{24}$/i.test(value)
    ? value.toLowerCase()
    : undefined
}

export function parsePage(value: string | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

export function parseDate(date: string | null) {
  return date &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date)
    ? date
    : undefined
}
