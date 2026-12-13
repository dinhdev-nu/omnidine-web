import { expect, test, type Page, type Route } from "@playwright/test"
import { loseWrite } from "./order-flow"

export const rateLimit = (seconds: number) => (route: Route) =>
  route.fulfill({
    status: 429,
    headers: {
      "Retry-After": String(seconds),
      "Access-Control-Expose-Headers": "Retry-After",
    },
    json: { details: { reason: "RATE_LIMITED" } },
  })

export async function exercisePaymentRecovery(page: Page, endpoint: string) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const submit = button("Xác nhận thu tiền")
  const check = button("Kiểm tra giao dịch")
  const replay = button("Gửi lại yêu cầu")

  await test.step("validate Unicode without truncating a transfer and keep the declined draft", async () => {
    const bank = page.getByRole("radio", { name: "Chuyển khoản" })
    const reference = page.locator('[name="reference_number"]')
    const confirmed = page.locator('[name="confirmed_received"]')
    const notes = page.locator('[name="notes"]')
    const code = "A".repeat(116) + "1234"
    const memo = "X".repeat(1999) + "💰"
    await bank.check()
    await reference.fill(code + "5")
    await expect(reference).toHaveAttribute("aria-invalid", "true")
    await expect(confirmed).toBeDisabled()
    await reference.fill("  " + code)
    await confirmed.check()
    await notes.fill(memo + "X")
    await expect(notes).toHaveAttribute("aria-invalid", "true")
    await expect(submit).toBeDisabled()
    await notes.fill(memo)
    let release!: () => void
    const hold = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(
      endpoint,
      async (route) => {
        await hold
        await rateLimit(2)(route)
      },
      { times: 1 }
    )
    const sent = page.waitForRequest(endpoint)
    await submit.click()
    try {
      expect((await sent).postDataJSON()).toMatchObject({
        method: "banking_transfer",
        reference_number: code,
        notes: memo,
      })
      await expect(button("Đang thu tiền…")).toBeDisabled()
      await expect(reference).toBeDisabled()
      await expect(replay).toHaveCount(0)
    } finally {
      release()
    }
    await expect(page.getByText(/Thao tác quá nhanh/)).toBeVisible()
    await expect(bank).toBeChecked()
    await expect(reference).toHaveValue("  " + code)
    await expect(notes).toHaveValue(memo)
    await expect(confirmed).not.toBeChecked()
    await notes.clear()
    await page.getByRole("radio", { name: "Tiền mặt" }).check()
    await expect(page.locator('[name="cash_tendered"]')).toHaveValue("45000")
    await expect(submit).toBeEnabled()
  })

  const writes: string[] = []
  page.on("request", (req) => {
    if (req.url() === endpoint && req.method() === "POST")
      writes.push(req.postDataJSON().idempotency_key)
  })
  const { payment } = await loseWrite(page, endpoint, submit, 201)
  await expect(check).toBeEnabled()
  await page.reload()
  await test.step("keep the checkout cooldown on navigation without blocking reads", async () => {
    await page.route(endpoint, rateLimit(30), { times: 1 })
    await replay.click()
    await expect(page.getByText(/Gửi lại sau/)).toBeVisible()
    await page.getByRole("link", { name: "Quay lại đơn hàng" }).click()
    await page.getByRole("link", { name: "Xem biên nhận", exact: true }).click()
    await expect(check).toBeEnabled()
    await expect(replay).toBeDisabled()
    await page.reload()
    await expect(check).toBeEnabled()
    await expect(replay).toBeDisabled()
  })

  await test.step("distinguish a failed order read from a mismatched payment", async () => {
    const order = endpoint.slice(0, -"/payments".length)
    const list = order.split("/orders/")[0] + "/payments?"
    const lookup = page.waitForResponse(
      (res) =>
        res.url().startsWith(list) &&
        new URL(res.url()).searchParams.get("order_id") === payment.order_id
    )
    await page.route(
      order,
      (route) =>
        route.fulfill({
          status: 503,
          json: { details: { reason: "DEPENDENCY_UNAVAILABLE" } },
        }),
      { times: 1 }
    )
    await check.click()
    expect((await lookup).status()).toBe(200)
    await expect(page.getByText(/Chưa thể cập nhật đơn hàng/)).toBeVisible()
    await expect(page.getByText(/không khớp/)).toHaveCount(0)
    await expect(submit).toHaveCount(0)
    await button("Thử lại").click()
    await check.click()
    await expect(
      page.getByRole("article", { name: "Biên nhận thanh toán" })
    ).toContainText(payment.payment_number)
    expect(writes).toEqual([payment.idempotency_key, payment.idempotency_key])
  })
  return payment
}
