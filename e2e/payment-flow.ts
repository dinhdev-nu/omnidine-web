import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import { api, apiLogin, createAccount, rateLimit } from "./helpers"
import { loseWrite } from "./order-flow"
import { exercisePaymentRecovery } from "./payment-recovery"
import { businessDate, exerciseDailyReport } from "./report-flow"

function checkout(page: Page) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  return {
    open: page.getByRole("link", { name: "Thanh toán", exact: true }),
    submit: button("Xác nhận thu tiền"),
    retry: button("Gửi lại yêu cầu"),
    check: button("Kiểm tra giao dịch"),
    receipt: page.getByRole("article").filter({
      has: page.getByRole("heading", { name: "Biên nhận thanh toán" }),
    }),
  }
}

export async function exerciseBankTransfer(page: Page, order: string) {
  await test.step("hand over the remaining takeaway line and confirm a manual transfer", async () => {
    const first = page.getByRole("article", { name: "Cơm gà · dòng 1" })
    for (const label of ["Bắt đầu chế biến", "Hoàn tất chế biến"]) {
      await first.getByRole("button", { name: new RegExp("^" + label) }).click()
    }
    const served = page.waitForResponse(
      (r) =>
        r.url().startsWith(order + "/items/") &&
        r.url().endsWith("/status") &&
        r.request().method() === "PATCH" &&
        r.request().postDataJSON().status === "served"
    )
    await first.getByRole("button", { name: /^Đã giao khách/ }).click()
    const { data: ready } = await (await served).json()

    const { open, submit, receipt } = checkout(page)
    await open.click()
    await page.getByRole("radio", { name: "Chuyển khoản" }).check()
    await page.locator('[name="reference_number"]').fill("  CK-2026-001  ")
    await page.locator('[name="notes"]').fill("Đã kiểm tra")
    await expect(submit).toBeDisabled()
    await page.locator('[name="confirmed_received"]').check()
    const paid = page.waitForResponse(
      (r) => r.url() === order + "/payments" && r.request().method() === "POST"
    )
    await submit.click()
    const response = await paid
    expect(response.status()).toBe(201)
    const { data } = await response.json()
    expect(response.request().postDataJSON()).toEqual({
      idempotency_key: data.payment.idempotency_key,
      expected_version: ready.version,
      expected_total: 90000,
      method: "banking_transfer",
      confirmed_received: true,
      reference_number: "CK-2026-001",
      notes: "Đã kiểm tra",
    })
    expect(data).toMatchObject({
      idempotent: false,
      table: null,
      order: { status: "completed", payment_status: "paid" },
      payment: { amount: 90000, cash_tendered: null, change_amount: 0 },
    })
    await expect(receipt).toContainText(data.payment.payment_number)
    await expect(receipt).toContainText("CK-2026-001")
    await expect(receipt).toContainText("Ít cơm")
    await expect(receipt).not.toContainText("Thêm cơm")
    await expect(submit).toHaveCount(0)
  })
}

export async function exerciseCashReplay(
  page: Page,
  request: APIRequestContext,
  {
    restaurant,
    slug,
    pos,
    headers,
    item,
    table,
  }: {
    restaurant: string
    slug: string
    pos: string
    headers: Record<string, string>
    item: string
    table: { id: string }
  },
  orderId: string
) {
  const orders = restaurant + "/orders"
  const order = orders + "/" + orderId
  const endpoint = order + "/payments"
  const writes: object[] = []
  page.on("request", (req) => {
    if (req.url() === endpoint && req.method() === "POST")
      writes.push(req.postDataJSON())
  })
  const { open, submit, retry, check, receipt } = checkout(page)
  const saved =
    await test.step("lose a successful cash response after the table is released", async () => {
      const ready = await request.get(order, { headers })
      expect(ready.status()).toBe(200)
      await open.click()
      await expect(page).toHaveURL(pos + "/payments/" + orderId)
      await expect(page.getByRole("radio", { name: "Tiền mặt" })).toBeChecked()
      const amount = page.locator('[name="cash_tendered"]')
      await amount.fill("79000")
      await expect(submit).toBeDisabled()
      await amount.fill("100000")
      const data = await loseWrite(page, endpoint, submit, 201)
      expect(writes).toEqual([
        {
          idempotency_key: data.payment.idempotency_key,
          expected_version: (await ready.json()).data.version,
          expected_total: 80000,
          method: "cash",
          cash_tendered: 100000,
        },
      ])
      expect(data).toMatchObject({
        idempotent: false,
        payment: { amount: 80000, change_amount: 20000 },
        order: {
          status: "completed",
          payment_status: "paid",
          payment_id: data.payment.id,
        },
        table: { id: table.id, status: "available", active_order_id: null },
      })
      await expect(check).toBeVisible()
      await expect(receipt).toHaveCount(0)
      return data
    })

  await test.step("replay only on demand after reload and preserve the new occupancy", async () => {
    const created = await request.post(orders, {
      headers,
      data: {
        request_id: randomUUID(),
        order_type: "dine_in",
        table_id: table.id,
        items: [{ menu_item_id: item, quantity: 1 }],
      },
    })
    expect(created.status()).toBe(201)
    const next = (await created.json()).data.order
    await page.reload()
    await expect(retry).toBeVisible()
    expect(writes).toHaveLength(1)
    const replay = page.waitForResponse(
      (r) => r.url() === endpoint && r.request().method() === "POST"
    )
    const refreshed = page.waitForResponse(
      (r) =>
        writes.length === 2 &&
        r.request().method() === "GET" &&
        r.url() === api + "/restaurants/" + slug + "/pos/init"
    )
    await retry.click()
    const response = await replay
    expect(response.status()).toBe(200)
    expect((await response.json()).data).toEqual({
      ...saved,
      idempotent: true,
      table: null,
    })
    expect(writes).toEqual([writes[0], writes[0]])
    await expect(receipt).toContainText(saved.payment.payment_number)
    const current = await refreshed
    expect(current.status()).toBe(200)
    expect((await current.json()).data.tables).toContainEqual(
      expect.objectContaining({ id: table.id, active_order_id: next.id })
    )
    const list = await request.get(restaurant + "/payments", {
      headers,
      params: { order_id: orderId },
    })
    expect((await list.json()).data.pagination.total).toBe(1)
  })

  await test.step("reopen the paid order and read its receipt without another checkout", async () => {
    await page.reload()
    await expect(receipt).toContainText(saved.payment.payment_number)
    await expect(receipt).toContainText("Không ớt")
    await expect(receipt).not.toContainText("Cơm sườn")
    await expect(receipt).toContainText("20.000")
    await expect(receipt).toContainText("Nguyễn Hà")
    await expect(submit).toHaveCount(0)
    expect(writes).toHaveLength(2)
  })
}

// Use real competing writes after the browser has frozen its intent.
export async function exerciseCheckoutConflicts(
  page: Page,
  request: APIRequestContext,
  {
    pos,
    orders,
    headers,
    item,
    restaurant,
  }: {
    pos: string
    orders: string
    headers: Record<string, string>
    item: string
    restaurant: string
  }
) {
  const { submit, receipt } = checkout(page)
  async function createOrder() {
    const create = await request.post(orders, {
      headers,
      data: {
        request_id: randomUUID(),
        order_type: "takeaway",
        items: [{ menu_item_id: item, quantity: 1 }],
      },
    })
    expect(create.status()).toBe(201)
    return (await create.json()).data.order
  }
  async function readyOrder() {
    let order = await createOrder()
    const url = orders + "/" + order.id
    for (const status of ["preparing", "ready", "served"]) {
      const progress = await request.patch(
        url + "/items/" + order.items[0].id + "/status",
        { headers, data: { status, expected_version: order.version } }
      )
      expect(progress.status()).toBe(200)
      order = (await progress.json()).data
    }
    await page.goto(pos + "/payments/" + order.id)
    await page.getByRole("button", { name: "Đủ tiền" }).click()
    return { url, order }
  }
  const staff = await test.step("review competing payments", async () => {
    const cashier = await createAccount(request, "Lê An")
    const invite = await request.post(restaurant + "/staff", {
      headers,
      data: { email: cashier.email },
    })
    expect(invite.status()).toBe(201)
    const { data: member } = await invite.json()
    const staffHeaders = await apiLogin(request, cashier)
    const accepted = await request.post(
      api + "/users/me/invitations/" + member.id + "/respond",
      {
        headers: staffHeaders,
        data: { action: "accept", expected_version: member.version },
      }
    )
    expect(accepted.status()).toBe(200)
    const { url, order } = await readyOrder()
    const endpoint = url + "/payments"
    await page.route(
      endpoint,
      async (route) => {
        const discount = await request.patch(url + "/discount", {
          headers,
          data: {
            expected_version: order.version,
            type: "fixed",
            value: 5000,
            reason: "Khách quen",
          },
        })
        expect(discount.status()).toBe(200)
        await route.continue()
      },
      { times: 1 }
    )
    const stale = page.waitForResponse(endpoint)
    await submit.click()
    expect((await stale).status()).toBe(409)
    await expect(receipt).toHaveCount(0)
    await page.getByRole("button", { name: "Đã kiểm tra đơn" }).click()
    await expect(submit).toBeDisabled()
    await page.getByRole("button", { name: "Đủ tiền" }).click()
    await page.route(
      endpoint,
      async (route) => {
        const data = route.request().postDataJSON()
        expect(data.expected_total).toBe(40000)
        const winner = await request.post(endpoint, {
          headers: staffHeaders,
          data: {
            expected_version: data.expected_version,
            expected_total: 40000,
            idempotency_key: randomUUID(),
            method: "banking_transfer",
            confirmed_received: true,
            reference_number: "BANK-WON",
          },
        })
        expect(winner.status()).toBe(201)
        expect((await winner.json()).data.payment.processed_by_user_id).toBe(
          member.user_id
        )
        await route.continue()
      },
      { times: 1 }
    )
    const conflict = page.waitForResponse(endpoint)
    await submit.click()
    const rejected = await conflict
    expect(rejected.status()).toBe(409)
    expect((await rejected.json()).details.reason).toBe("ORDER_CLOSED")
    await expect(receipt).toContainText("BANK-WON")
    await expect(receipt).toContainText("Lê An")
    await expect(page.getByText(/Không thu thêm tiền/i)).toBeInViewport({
      ratio: 1,
    })
    await expect(submit).toHaveCount(0)
    return staffHeaders
  })
  await test.step("recover by reading the committed payment and preserve history filters", async () => {
    const { url } = await readyOrder()
    const payment = await exercisePaymentRecovery(page, url + "/payments")
    await page.goto(pos + "/payments")
    await expect(page.getByRole("link", { name: /Xem biên nhận/ })).toHaveCount(
      2
    )
    await page.getByLabel("Phương thức", { exact: true }).selectOption("cash")
    const date = businessDate(payment.processed_at)
    await page.getByLabel("Ngày thu", { exact: true }).fill(date)
    const link = page.getByRole("link", {
      name: "Xem biên nhận " + payment.payment_number,
    })
    await expect(page.getByRole("link", { name: /Xem biên nhận/ })).toHaveCount(
      1
    )
    await link.click()
    await expect(receipt).toContainText(payment.payment_number)
    await page.getByRole("link", { name: "Lịch sử thanh toán" }).click()
    await expect(page.getByLabel("Phương thức", { exact: true })).toHaveValue(
      "cash"
    )
    await expect(page.getByLabel("Ngày thu", { exact: true })).toHaveValue(date)
    await expect(link).toBeVisible()
  })
  await test.step("keep a payment list cooldown after a reload", async () => {
    await page.route(restaurant + "/payments?*", rateLimit(30), { times: 1 })
    const refresh = page.getByRole("button", { name: "Làm mới giao dịch" })
    await refresh.click()
    const wait = page.getByRole("button", { name: /^Thử lại sau/ })
    await expect(wait).toBeDisabled()
    await page.reload()
    await expect(wait).toBeDisabled()
  })
  // A separate dashboard tab uses the same cookie without sharing POS's
  // simulated per-tab payment cooldown.
  const dashboard = await page.context().newPage()
  await dashboard.setViewportSize({ width: 360, height: 640 })
  await exerciseDailyReport(dashboard, request, {
    restaurant,
    headers,
    staff,
    pending: await createOrder(),
  })
}
