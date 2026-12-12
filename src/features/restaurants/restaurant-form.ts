import type { HoursSlot, Restaurant, RestaurantPatch } from "./restaurant.types"

export const emptyProfile = {
  name: "",
  address: "",
  city: "",
  phone: "",
  description: "",
}

export type ProfileValues = typeof emptyProfile

export function normalizeProfile(values: ProfileValues) {
  return {
    name: values.name.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    phone: values.phone.trim() || null,
    description: values.description.trim() || null,
  }
}

export function profileErrors(values: ProfileValues) {
  const errors: Partial<Record<keyof ProfileValues, string>> = {}
  function check(field: keyof ProfileValues, limit: number, required = false) {
    const text = values[field].trim()
    if (required && !text) errors[field] = "Vui lòng nhập thông tin này."
    else if ([...text].length > limit)
      errors[field] = `Vui lòng nhập tối đa ${limit} ký tự.`
  }
  check("name", 150, true)
  check("address", 300, true)
  check("city", 100, true)
  check("phone", 30)
  check("description", 2000)
  return errors
}

export interface SettingsDraft extends Partial<ProfileValues> {
  tax_rate?: string
  service_charge_rate?: string
  operating_hours?: HoursSlot[] | null
}

export const restaurantFieldLabels = {
  name: "Tên nhà hàng",
  slug: "Đường dẫn",
  address: "Địa chỉ",
  city: "Tỉnh/thành phố",
  phone: "Số điện thoại",
  description: "Mô tả",
  tax_rate: "Thuế (%)",
  service_charge_rate: "Phí dịch vụ (%)",
  operating_hours: "Giờ hoạt động",
}

// The API represents rates as fractions with up to six decimal places.
function formatRate(rate: number) {
  return String(Math.round(rate * 1_000_000) / 10_000).replace(".", ",")
}

function parseRate(input: string) {
  const text = input.trim().replace(",", ".")
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(text)) return
  const percent = Number(text)
  if (percent <= 100) return Math.round(percent * 10_000) / 1_000_000
}

const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/

function sameHours(a: HoursSlot[] | null, b: HoursSlot[] | null) {
  if (!a || !b) return a === b
  return (
    a.length === b.length &&
    a.every((slot) => {
      const other = b.find(({ day }) => day === slot.day)
      return (
        other &&
        slot.is_closed === other.is_closed &&
        slot.open_time === other.open_time &&
        slot.close_time === other.close_time
      )
    })
  )
}

export function matchesPatch(restaurant: Restaurant, patch: RestaurantPatch) {
  const { operating_hours, ...fields } = patch
  return (
    (operating_hours === undefined ||
      sameHours(operating_hours, restaurant.operating_hours)) &&
    (Object.keys(fields) as (keyof typeof fields)[]).every(
      (key) => fields[key] === restaurant[key]
    )
  )
}

export function settingsForm(restaurant: Restaurant, draft: SettingsDraft) {
  const profile = {
    name: draft.name ?? restaurant.name,
    address: draft.address ?? restaurant.address,
    city: draft.city ?? restaurant.city,
    phone: draft.phone ?? restaurant.phone ?? "",
    description: draft.description ?? restaurant.description ?? "",
  }
  const rates = {
    tax_rate: draft.tax_rate ?? formatRate(restaurant.tax_rate),
    service_charge_rate:
      draft.service_charge_rate ?? formatRate(restaurant.service_charge_rate),
  }
  const hours =
    draft.operating_hours === undefined
      ? restaurant.operating_hours
      : draft.operating_hours
  const normalized = normalizeProfile(profile)
  const patch: RestaurantPatch = {}
  const errors: Partial<Record<keyof SettingsDraft, string>> =
    profileErrors(profile)

  for (const field of ["name", "address", "city"] as const) {
    if (draft[field] !== undefined && normalized[field] !== restaurant[field])
      patch[field] = normalized[field]
  }
  for (const field of ["phone", "description"] as const) {
    if (draft[field] !== undefined && normalized[field] !== restaurant[field])
      patch[field] = normalized[field]
  }
  for (const field of ["tax_rate", "service_charge_rate"] as const) {
    const rate = parseRate(rates[field])
    if (rate === undefined)
      errors[field] = "Nhập từ 0 đến 100, tối đa 4 chữ số thập phân."
    else if (rate !== restaurant[field]) patch[field] = rate
  }
  if (!sameHours(hours, restaurant.operating_hours))
    patch.operating_hours = hours
  const invalidDays =
    hours
      ?.filter(
        (slot) =>
          !slot.is_closed &&
          (!clock.test(slot.open_time ?? "") ||
            !clock.test(slot.close_time ?? "") ||
            (slot.open_time ?? "") >= (slot.close_time ?? ""))
      )
      .map((slot) => slot.day) ?? []
  const dirty = (Object.keys(draft) as (keyof SettingsDraft)[]).filter(
    (field) => field in patch || field in errors
  )
  const canSave =
    !invalidDays.length &&
    !Object.keys(errors).length &&
    !!Object.keys(patch).length
  return { profile, rates, hours, errors, invalidDays, patch, canSave, dirty }
}

export interface SettingsEdits {
  base: Restaurant
  values: SettingsDraft
  conflicts: (keyof SettingsDraft)[]
}

// Keep raw input while editing (including a trailing decimal separator). When
// the server snapshot changes, compare normalized values to both snapshots.
export function reconcileSettings(
  restaurant: Restaurant,
  edits: SettingsEdits
) {
  const { base, values, conflicts } = edits
  if (restaurant.deleted_at || restaurant.id !== base.id) return
  const before = settingsForm(base, values).dirty
  const after = settingsForm(restaurant, values).dirty
  const pending = before.filter((field) => after.includes(field))
  if (!pending.length) return

  const remaining = { ...values }
  for (const field of Object.keys(values) as (keyof SettingsDraft)[]) {
    if (!pending.includes(field)) delete remaining[field]
  }
  return {
    base: restaurant,
    values: remaining,
    conflicts: pending.filter(
      (field) =>
        conflicts.includes(field) ||
        (field === "operating_hours"
          ? !sameHours(base.operating_hours, restaurant.operating_hours)
          : base[field] !== restaurant[field])
    ),
  }
}
