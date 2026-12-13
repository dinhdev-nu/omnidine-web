import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type APIRequestContext,
  type Browser,
  type Page,
} from "@playwright/test"
import { api } from "./helpers"

interface Sales {
  orders: string
  pos: string
  item: string
  tables: string
  headers: Record<string, string>
  table: { id: string; qr_code: string }
}

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true })

async function save(page: Page, key: string, value: unknown) {
  await page.evaluate(
    ([name, raw]) => sessionStorage.setItem(name, raw),
    [key, typeof value === "string" ? value : JSON.stringify(value)]
  )
}

async function finishReview(page: Page, label = "Kết thúc đối soát") {
  const finish = button(page, label)
  await expect(finish).toBeDisabled()
  await page.getByRole("checkbox", { name: /Tôi đã/ }).check()
  await finish.click()
  await expect(finish).toHaveCount(0)
}

export async function exerciseRecovery(
  page: Page,
  request: APIRequestContext,
  browser: Browser,
  sale: Sales
) {
  const { orders, pos, item, tables, headers, table } = sale
  const add = button(page, "Thêm Cơm gà vào giỏ hàng")
  const check = button(page, "Kiểm tra đơn")
  await expect(add).toBeEnabled()
  const body = {
    request_id: randomUUID(),
    order_type: "takeaway",
    items: [{ menu_item_id: item, quantity: 1 }],
  }
  const created = await request.post(orders, { headers, data: body })
  expect(created.status()).toBe(201)
  const {
    data: { order },
  } = await created.json()
  const key =
    "omnidine:attempt:v1:private:" +
    order.created_by_user_id +
    ":pos:" +
    order.restaurant_id
  const meta = { requestId: body.request_id, createdAt: Date.now() }

  await test.step("keep the redacted request after an empty lookup and reconcile it later", async () => {
    await save(page, key, meta)
    await page.reload()
    await page.route(
      orders + "?request_id=*",
      (route) =>
        route.fulfill({
          json: {
            success: true,
            data: {
              data: [],
              pagination: { page: 1, limit: 1, total: 0, total_pages: 0 },
            },
          },
        }),
      { times: 1 }
    )
    await check.click()
    await expect(page.getByText(/Chưa tìm thấy đơn/)).toBeVisible()
    await expect(add).toBeDisabled()
    await page.reload()
    await check.click()
    await expect(
      page.getByRole("link", { name: "Xem đơn hàng", exact: true })
    ).toHaveAttribute("href", pos + "/orders?orderId=" + order.id)
  })

  await test.step("do not report a different payload as a successful creation", async () => {
    await save(page, key, {
      ...meta,
      payload: { ...body, items: [{ menu_item_id: item, quantity: 3 }] },
    })
    await page.reload()
    const conflict = page.waitForResponse(
      (r) => r.url() === orders && r.request().method() === "POST"
    )
    await button(page, "Thử lại").click()
    expect((await conflict).status()).toBe(409)
    await expect(page.getByText(/Mã yêu cầu đã được dùng/)).toBeVisible()
    await page.reload()
    await expect(button(page, "Thử lại")).toHaveCount(0)
    await check.click()
    await expect(
      page.getByRole("link", { name: /Xem đơn cũ/ })
    ).toHaveAttribute("href", pos + "/orders?orderId=" + order.id)
    await expect(
      page.getByText("Đã tạo đơn hàng", { exact: true })
    ).toHaveCount(0)
    await finishReview(page)
    await expect(add).toBeEnabled()
  })

  await test.step("pause both order reads when the pending count is limited", async () => {
    await page.goto(pos + "/orders")
    await expect(
      page.getByRole("link", { name: "Xem đơn " + order.order_number })
    ).toBeVisible()
    const list = button(page, "Làm mới đơn hàng")
    const hits: number[] = []
    let limitedAt = 0
    let paused = false
    await page.route(orders + "?*", async (route) => {
      const u = new URL(route.request().url())
      if (paused) hits.push(Date.now() - limitedAt)
      if (!limitedAt && u.searchParams.get("status") === "pending") {
        expect(u.searchParams.get("limit")).toBe("1")
        limitedAt = Date.now()
        await route.fulfill({
          status: 429,
          headers: {
            "Retry-After": "3",
            "Access-Control-Expose-Headers": "Retry-After",
          },
          json: { success: false, errorCode: "RATELIMIT_001" },
        })
      } else await route.continue()
    })
    await page.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(
      page.getByRole("link", { name: "Chưa cập nhật được đơn QR" })
    ).toBeVisible()
    await expect(list).toBeDisabled()
    // The first focus dispatched both reads before the browser received 429.
    paused = true
    await page.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(list).toBeEnabled()
    await list.click()
    await expect.poll(() => hits.length).toBeGreaterThan(0)
    expect(Math.min(...hits)).toBeGreaterThanOrEqual(3000)
    await page.unroute(orders + "?*")
  })

  await test.step("resolve damaged storage and a QR rotated before the original request reached the server", async () => {
    const guest = await browser.newPage({
      viewport: { width: 390, height: 844 },
    })
    const qrKey = "omnidine:attempt:v1:qr:" + table.qr_code
    const endpoint = api + "/public/orders"
    try {
      await guest.goto(
        new URL("/public/tables/" + table.qr_code, page.url()).href
      )
      await save(guest, qrKey, "{")
      await guest.reload()
      await expect(guest.getByText(/Bản lưu bị lỗi/)).toBeVisible()
      await finishReview(guest, "Xóa bản lưu")
      await button(guest, "Thêm Cơm gà vào giỏ hàng").click()
      await button(guest, "Mở giỏ hàng, 1 món").click()
      await guest.route(endpoint, (route) => route.abort(), { times: 1 })
      await button(guest, "Đặt món").click()
      await expect(button(guest, "Thử lại")).toBeVisible()
      const rotate = await request.post(tables + "/" + table.id + "/qr", {
        headers,
        data: { expected_qr_code: table.qr_code },
      })
      expect(rotate.status()).toBe(200)
      await guest.reload()
      const retry = guest.waitForResponse(endpoint)
      await button(guest, "Thử lại").click()
      expect((await retry).status()).toBe(404)
      await expect(guest.getByText(/quét lại mã QR/i)).toBeVisible()
      await guest.reload()
      await expect(guest.getByText(/quét lại mã QR/i)).toBeVisible()
      await expect(button(guest, "Thử lại")).toHaveCount(0)
      await expect(
        guest.getByRole("heading", { name: "Đã gửi đơn" })
      ).toHaveCount(0)
    } finally {
      await guest.close()
    }
  })
}
