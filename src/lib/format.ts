const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
})

export function formatMoney(amount: number | bigint): string {
  return vndFormatter.format(amount)
}

// The API represents rates as fractions with up to six decimal places.
export function formatRate(rate: number) {
  return String(Math.round(rate * 1_000_000) / 10_000).replace(".", ",")
}

export function parseRate(input: string) {
  const text = input.trim().replace(",", ".")
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(text)) return
  const percent = Number(text)
  if (percent <= 100) return Math.round(percent * 10_000) / 1_000_000
}
