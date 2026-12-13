import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"

export function businessDate(timestamp: string) {
  return new Date(Date.parse(timestamp) + 7 * 3600000)
    .toISOString()
    .slice(0, 10)
}

interface Receipt {
  payment_id: string
  payment_number: string
  order_number: string
  processed_at: string
  method: "cash" | "banking_transfer"
  amount: number
  discount_amount: number
}

export async function exerciseDailyReport(
  page: Page,
  request: APIRequestContext,
  {
    restaurant,
    headers,
    staff,
    pending,
  }: {
    restaurant: string
    headers: Record<string, string>
    staff: Record<string, string>
    pending: { id: string; version: number }
  }
) {
  const dashboard = "/dashboard/" + restaurant.split("/").at(-1)
  const list = await request.get(restaurant + "/payments", { headers })
  expect(list.status()).toBe(200)
  const payments: { receipt: Receipt }[] = (await list.json()).data.data
  expect(payments).toHaveLength(2)
  const receipts = payments.map(({ receipt }) => receipt)
  const bank = receipts.find((r) => r.method === "banking_transfer")
  const cash = receipts.find((r) => r.method === "cash")
  if (!bank || !cash) throw new Error("Expected cash and transfer receipts")
  // A run crossing midnight can have two different business days.
  const date = businessDate(cash.processed_at)
  const sales = receipts.filter((r) => businessDate(r.processed_at) === date)
  const dateField = page.getByLabel(/^Ngày báo cáo/)
  const unexpected: string[] = []
  page.on("request", (req) => {
    const url = req.url()
    const write =
      url.startsWith(restaurant) && !["GET", "OPTIONS"].includes(req.method())
    if (write || new URL(url).pathname.endsWith("/pos/init"))
      unexpected.push(req.method() + " " + url)
  })

  async function checkReport(paid: Receipt[], cancelled: number) {
    const cash = paid.find((r) => r.method === "cash")?.amount ?? 0
    const bank = paid.find((r) => r.method === "banking_transfer")?.amount ?? 0
    const discount = paid.reduce(
      (total, receipt) => total + receipt.discount_amount,
      0
    )
    const money = (amount: number) => amount.toLocaleString("vi-VN") + " ₫"
    const values = {
      "Thực thu": money(cash + bank),
      "Tiền mặt": money(cash),
      "Chuyển khoản": money(bank),
      "Đơn đã thu": String(paid.length),
      "Giảm giá": money(discount),
      "Đơn đã hủy": String(cancelled),
    }
    await expect(
      page.getByRole("heading", { name: "Báo cáo ngày", exact: true, level: 2 })
    ).toBeVisible()
    for (const [name, value] of Object.entries(values)) {
      const row = page
        .locator("dt")
        .filter({ hasText: new RegExp("^" + name + "$") })
        .locator("..")
      await expect(row.locator("dd")).toHaveText(value)
    }
  }

  await test.step("exclude open orders, reconcile both tenders and clear an empty day", async () => {
    const denied = await request.get(restaurant + "/reports/daily", {
      headers: staff,
      params: { date },
    })
    expect(denied.status()).toBe(403)
    await page.goto(dashboard + "?view=reports&date=" + date)
    await expect(dateField).toHaveValue(date)
    await checkReport(sales, 0)
    await expect(
      page.getByRole("link", { name: "Xem giao dịch" })
    ).toHaveAttribute("href", dashboard + "?view=payments&date=" + date)
    await dateField.fill("2020-01-01")
    await checkReport([], 0)
  })

  await test.step("keep owner history read-only and revoke staff access after archive", async () => {
    const cancelled = await request.patch(
      restaurant + "/orders/" + pending.id + "/cancel",
      {
        headers,
        data: {
          expected_version: pending.version,
          cancel_reason: "Khách đổi ý",
        },
      }
    )
    expect(cancelled.status()).toBe(200)
    const cancelledOn = businessDate((await cancelled.json()).data.cancelled_at)
    expect((await request.delete(restaurant, { headers })).status()).toBe(200)
    const denied = await request.get(
      restaurant + "/payments/" + bank.payment_id,
      { headers: staff }
    )
    expect(denied.status()).toBe(404)

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/settings/manage/restaurants?view=archived")
    await page.getByRole("link", { name: "Xem chi tiết", exact: true }).click()
    await expect(page).toHaveURL(dashboard)
    await page.getByRole("link", { name: "Báo cáo ngày", exact: true }).click()
    await dateField.fill(date)
    await checkReport(sales, Number(cancelledOn === date))
    await expect(page.getByRole("link", { name: "Mở POS" })).toHaveCount(0)
    await page
      .getByRole("link", { name: "Lịch sử đơn hàng", exact: true })
      .click()
    const order = page.getByRole("link", {
      name: "Xem đơn " + bank.order_number,
      exact: true,
    })
    await expect(order).toBeVisible()
    await expect(page.getByRole("link", { name: "Tạo đơn mới" })).toHaveCount(0)
    await order.click()
    await page.getByRole("link", { name: "Xem biên nhận", exact: true }).click()
    const receipt = page.getByRole("article", { name: "Biên nhận thanh toán" })
    await expect(receipt).toContainText(bank.payment_number)
    await page.reload()
    await expect(receipt).toContainText("BANK-WON")
    await expect(receipt).toContainText("40.000")
    await expect(
      page.getByRole("button", { name: "Xác nhận thu tiền" })
    ).toHaveCount(0)
    expect(unexpected).toEqual([])
  })
}
