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
    await page.getByRole("link", { name: "Xem giao dịch" }).click()
    await expect(page.getByLabel("Ngày thu", { exact: true })).toHaveValue(date)
    const method = page.getByLabel("Phương thức", { exact: true })
    // A payment at 17:00 UTC belongs to the next business day in Vietnam.
    await page.route(
      restaurant + "/payments?*method=cash*",
      async (route) => {
        const response = await route.fetch()
        const json = await response.json()
        const payment = json.data.data[0]
        payment.processed_at = payment.receipt.processed_at =
          date + "T17:00:00.000Z"
        await route.fulfill({ response, json })
      },
      { times: 1 }
    )
    await method.selectOption("cash")
    const listError = page
      .getByRole("alert")
      .filter({ hasText: "Chưa thể cập nhật giao dịch" })
    await listError.getByRole("button", { name: "Thử lại" }).click()
    const link = page.getByRole("link", {
      name: "Xem biên nhận " + cash.payment_number,
    })
    await expect(link).toBeVisible()
    const filtered = page.url()
    const article = page.getByRole("article", { name: "Biên nhận thanh toán" })
    const detail = restaurant + "/payments/" + cash.payment_id
    let reads = 0
    await page.route(
      detail,
      async (route) => {
        const response = await route.fetch()
        const json = await response.json()
        if (++reads === 1) delete json.data.receipt.tax_amount
        else json.data.receipt.items = [null]
        await route.fulfill({ response, json })
      },
      { times: 2 }
    )
    await link.click()
    const error = page
      .getByRole("alert")
      .filter({ hasText: "Chưa thể cập nhật biên nhận" })
    for (let attempt = 1; attempt <= 2; attempt++) {
      const retry = error.getByRole("button", { name: "Thử lại" })
      await expect(retry).toBeEnabled()
      await expect(article).toHaveCount(0)
      expect(reads).toBe(attempt)
      const next = page.waitForResponse(detail)
      await retry.click()
      await next
    }
    await expect(article).toContainText(cash.payment_number)
    await page.reload()
    await expect(article).toContainText(cash.payment_number)
    await page
      .locator("main")
      .getByRole("link", { name: "Lịch sử thanh toán", exact: true })
      .click()
    await expect(page).toHaveURL(filtered)
    await expect(method).toHaveValue("cash")
    await expect(link).toBeVisible()
  })

  await test.step("open the bank receipt from a read-only order", async () => {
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
