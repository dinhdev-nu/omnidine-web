import { randomUUID } from "node:crypto"
import { expect, test, type APIRequestContext } from "@playwright/test"
import { api, apiLogin, createAccount, holdNext, login } from "./helpers"
import { exerciseOrderChanges, loseWrite } from "./order-flow"
import { exerciseRecovery } from "./order-recovery"
import {
  exerciseCheckoutConflicts,
  exerciseBankTransfer,
  exerciseCashReplay,
} from "./payment-flow"

// Reuse one fixture API login. Each browser signs in separately and owns its own restaurant.
let owner: Awaited<ReturnType<typeof createAccount>>
let fixtureHeaders: Awaited<ReturnType<typeof apiLogin>>
test.beforeAll(async ({ request }) => {
  owner = await createAccount(request, "Nguyễn Hà")
  fixtureHeaders = await apiLogin(request, owner)
})

async function setupMenu(request: APIRequestContext) {
  const headers = fixtureHeaders
  const slug = "ban-" + randomUUID().slice(0, 8)

  async function create(url: string, data: object): Promise<string> {
    const response = await request.post(url, { headers, data })
    expect(response.status()).toBe(201)
    return (await response.json()).data.id
  }

  const id = await create(api + "/restaurants", {
    name: "Bếp An",
    slug,
    address: "15 Lê Lợi",
    city: "Huế",
  })
  const restaurant = api + "/restaurants/" + id
  const category = await create(restaurant + "/menu/categories", {
    name: "Món chính",
  })
  const item = await create(restaurant + "/menu/items", {
    category_id: category,
    name: "Cơm gà",
    base_price: 45000,
  })
  // A second saleable item keeps ordering open when the chosen dish is disabled.
  const extra = await create(restaurant + "/menu/items", {
    category_id: category,
    name: "Cơm sườn",
    base_price: 50000,
  })
  async function patch(url: string, data: object) {
    const response = await request.patch(url, { headers, data })
    expect(response.status()).toBe(200)
  }

  const tables = restaurant + "/tables"
  return { restaurant, headers, patch, slug, item, extra, tables }
}

async function setupSales(request: APIRequestContext) {
  const menu = await setupMenu(request)
  const created = await request.post(menu.tables, {
    headers: menu.headers,
    data: { table_number: "A1", capacity: 4 },
  })
  expect(created.status()).toBe(201)
  const { data: table } = await created.json()
  await menu.patch(menu.restaurant + "/publish", { is_published: true })
  await menu.patch(menu.restaurant + "/online-orders", { accepts_orders: true })
  return {
    ...menu,
    table,
    pos: "/pos/" + menu.slug,
    orders: menu.restaurant + "/orders",
  }
}

test("keep the table QR through reactivation, rotate it and reconcile a busy table", async ({
  browser,
  page,
  request,
}) => {
  const { restaurant, patch, slug, item, tables } = await setupMenu(request)
  const card = page.getByRole("article", { name: "Bàn A1", exact: true })
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const dialog = page.getByRole("dialog")
  const link = page.getByLabel("Liên kết QR bàn")
  const toggle = async (action: "Ngừng dùng" | "Bật lại") => {
    await button(action + " bàn A1").click()
    await dialog.getByRole("button", { name: action, exact: true }).click()
  }

  await page.goto("/pos/" + slug + "/tables")
  await login(page, owner)
  await button("Thêm bàn").click()
  await dialog.locator('[name="table_number"]').fill("A1")
  await dialog.locator('[name="capacity"]').fill("4")
  const creating = page.waitForResponse(
    (res) => res.url() === tables && res.request().method() === "POST"
  )
  await button("Tạo bàn").click()
  const created = await creating
  expect(created.status()).toBe(201)
  const { data: table } = await created.json()
  const resource = tables + "/" + table.id
  const qr = new URL("/public/tables/" + table.qr_code, page.url()).href
  await expect(card).toContainText("4 chỗ")

  await page.setViewportSize({ width: 390, height: 844 })
  await test.step("warn before sharing an unpublished menu", async () => {
    await button("Mã QR bàn A1").click()
    await expect(dialog).toContainText("Thực đơn chưa công khai")
    await expect(link).toHaveValue(qr)
    expect((await request.get(api + new URL(qr).pathname)).status()).toBe(404)
    await page.keyboard.press("Escape")
    await patch(restaurant + "/publish", { is_published: true })
    await patch(restaurant + "/online-orders", { accepts_orders: true })
    await page.reload()
  })

  await test.step("keep an edit when the table leaves the available filter", async () => {
    await button("Trống").click()
    await button("Sửa bàn A1").click()
    const name = dialog.locator('[name="name"]')
    await name.fill("Cửa sổ")
    await patch(resource + "/toggle", { is_active: false })
    await page.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(dialog).toContainText("Bàn không còn trong danh sách hiện tại")
    await expect(name).toHaveValue("Cửa sổ")
    const editing = page.waitForResponse(
      (res) => res.url() === resource && res.request().method() === "PATCH"
    )
    await button("Lưu thay đổi").click()
    expect((await editing).request().postDataJSON()).toEqual({ name: "Cửa sổ" })
    await expect(dialog).toHaveCount(0)
    await button("Tất cả").click()
    await expect(card).toContainText("Cửa sổ")
    await toggle("Bật lại")
    await expect(button("Ngừng dùng bàn A1")).toBeEnabled()
  })

  await test.step("allow cancel but block confirmation during a rate limit", async () => {
    await page.route(
      resource + "/toggle",
      (route) =>
        route.fulfill({
          status: 429,
          headers: {
            "Retry-After": "2",
            "Access-Control-Expose-Headers": "Retry-After",
          },
          json: { status: 429, message: "Too many requests" },
        }),
      { times: 1 }
    )
    await toggle("Ngừng dùng")
    await expect(dialog).toContainText("Thử lại sau")
    await expect(
      dialog.getByRole("button", { name: "Ngừng dùng", exact: true })
    ).toBeDisabled()
    await dialog.getByRole("button", { name: "Hủy", exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(button("Ngừng dùng bàn A1")).toBeEnabled()
  })

  const guest = await browser.newPage({ viewport: page.viewportSize() })
  await toggle("Ngừng dùng")
  await expect(button("Bật lại bàn A1")).toBeVisible()
  await guest.goto(qr)
  await expect(
    guest.getByText("Bàn ngừng phục vụ", { exact: true })
  ).toBeVisible()
  await toggle("Bật lại")
  await expect(button("Ngừng dùng bàn A1")).toBeEnabled()
  // Keep the guest on a failed menu while the owner rotates the original QR.
  await guest.route(
    api + "/public/restaurants/" + slug + "/menu",
    (route) => route.fulfill({ status: 503, json: {} }),
    { times: 1 }
  )
  await guest.reload()
  await expect(guest.getByRole("alert")).toContainText("Không thể tải thực đơn")
  await button("Mã QR bàn A1").click()
  await expect(dialog).not.toContainText("Thực đơn chưa công khai")
  await expect(link).toHaveValue(qr)
  await button("Đổi mã QR").click()
  const rotating = page.waitForResponse(resource + "/qr")
  await button("Xác nhận đổi mã").click()
  const rotated = await rotating
  expect(rotated.status()).toBe(200)
  expect(rotated.request().postDataJSON()).toEqual({
    expected_qr_code: table.qr_code,
  })
  const next = new URL(
    "/public/tables/" + (await rotated.json()).data.qr_code,
    page.url()
  ).href
  expect(next).not.toBe(qr)
  await expect(link).toHaveValue(next)
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)

  const invalidated = guest.waitForResponse(api + new URL(qr).pathname)
  await guest.getByRole("button", { name: "Thử lại" }).click()
  expect((await invalidated).status()).toBe(404)
  await expect(guest.getByRole("alert")).toContainText(
    "Không tìm thấy mã QR bàn"
  )
  await guest.goto(next)
  await expect(guest.getByText("Đang nhận đơn", { exact: true })).toBeVisible()
  await expect(guest.getByText("Bàn A1", { exact: true })).toBeVisible()
  const add = guest.getByRole("button", { name: "Thêm Cơm gà vào giỏ hàng" })
  await add.click()
  await guest.getByRole("button", { name: "Mở giỏ hàng, 1 món" }).click()
  await expect(
    guest.getByRole("status").filter({ hasText: "chưa được gửi" })
  ).toBeVisible()

  await test.step("keep notes and reconcile the QR cart with the current menu", async () => {
    const dish = restaurant + "/menu/items/" + item
    await guest.getByLabel("Ghi chú cho Cơm gà").fill("Ít cay")
    await patch(dish, { base_price: 55000 })
    await guest.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(guest.getByText(/Giá đã đổi từ 45\.000/)).toBeVisible()
    await guest.getByRole("button", { name: "Đóng giỏ hàng" }).click()
    await add.click()
    await guest.getByRole("button", { name: "Mở giỏ hàng, 2 món" }).click()
    await expect(
      guest.getByRole("heading", { name: "Món đã chọn (2)" })
    ).toBeVisible()
    await expect(guest.getByText(/110\.000\s*₫/).first()).toBeVisible()
    const first = guest.getByLabel("Ghi chú cho Cơm gà, dòng 1")
    const second = guest.getByLabel("Ghi chú cho Cơm gà, dòng 2")
    await expect(first).toHaveValue("Ít cay")
    await expect(second).toHaveValue("")
    await second.fill("Không cay")
    const increase = guest.getByRole("button", {
      name: "Tăng số lượng Cơm gà, dòng 2",
    })
    await increase.click()
    await patch(dish + "/availability", { is_available: false })
    await guest.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(guest.getByText("Món này đã ngừng bán.")).toHaveCount(2)
    await expect(increase).toBeDisabled()
    await guest
      .getByRole("button", { name: "Giảm số lượng Cơm gà, dòng 2" })
      .click()
    await expect(
      guest.getByRole("heading", { name: "Món đã chọn (2)" })
    ).toBeVisible()
    await patch(dish + "/availability", { is_available: true })
    await guest.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(increase).toBeEnabled()
  })

  // An order claims the table after confirmation but before the PATCH reaches the API.
  const gate = await holdNext(page, resource + "/toggle")
  const pending = page.waitForResponse(resource + "/toggle")
  try {
    await toggle("Ngừng dùng")
    await gate.sent
    const submitted = guest.waitForResponse(api + "/public/orders")
    await guest.getByRole("button", { name: "Đặt món" }).click()
    const order = await submitted
    expect(order.status()).toBe(201)
    expect(order.request().postDataJSON().items).toEqual([
      { menu_item_id: item, quantity: 1, notes: "Ít cay" },
      { menu_item_id: item, quantity: 1, notes: "Không cay" },
    ])
    await expect(
      guest.getByRole("heading", { name: "Đã gửi đơn" })
    ).toBeVisible()
  } finally {
    gate.release()
  }
  const conflict = await pending
  expect(conflict.request().postDataJSON()).toEqual({ is_active: false })
  expect(conflict.status()).toBe(409)
  expect((await conflict.json()).details.reason).toBe("TABLE_BUSY")
  await expect(card).toContainText("Có khách")
  await expect(button("Ngừng dùng bàn A1")).toBeDisabled()
  await guest.reload()
  await expect(
    guest.getByText("Bàn đang được sử dụng", { exact: true })
  ).toBeVisible()
  await expect(add).toBeDisabled()
  await guest.close()
})

test("reconcile a lost takeaway response and release the correct dine-in table", async ({
  page,
  request,
}) => {
  const { orders, pos, table, item, headers, tables } =
    await setupSales(request)
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const open = page.getByRole("link", { name: "Xem đơn hàng", exact: true })
  const add = button("Thêm Cơm gà vào giỏ hàng")
  const type = page.locator('[name="pos-order-type"]')
  const sent: object[] = []
  page.on("request", (req) => {
    if (req.url() === orders && req.method() === "POST")
      sent.push(req.postDataJSON())
  })

  await page.goto(pos)
  await login(page, owner)
  await test.step("recover by request_id after reload without replaying creation", async () => {
    await add.click()
    await type.selectOption("takeaway")
    await page.getByLabel("Ghi chú cho Cơm gà").fill("Ít cơm")
    await add.click()
    await page.getByLabel("Ghi chú cho Cơm gà, dòng 2").fill("Thêm cơm")
    await button("Tăng số lượng Cơm gà, dòng 1").click()
    const { order } = await loseWrite(page, orders, button("Tạo đơn hàng"), 201)
    expect(sent).toEqual([
      {
        request_id: order.request_id,
        order_type: "takeaway",
        items: [
          { menu_item_id: item, quantity: 2, notes: "Ít cơm" },
          { menu_item_id: item, quantity: 1, notes: "Thêm cơm" },
        ],
      },
    ])
    expect(order).toMatchObject({
      status: "confirmed",
      table_id: null,
      total_amount: 135000,
      source: "pos",
    })
    await expect(button("Kiểm tra đơn")).toBeVisible()
    await expect(open).toHaveCount(0)
    await page.reload()
    const lookup = page.waitForResponse(
      (res) =>
        res.url().startsWith(orders + "?") &&
        new URL(res.url()).searchParams.get("request_id") === order.request_id
    )
    await button("Kiểm tra đơn").click()
    expect((await lookup).status()).toBe(200)
    await expect(open).toHaveAttribute(
      "href",
      pos + "/orders?orderId=" + order.id
    )
    expect(sent).toHaveLength(1)

    const filters = "?status=confirmed&order_type=takeaway&page=2"
    await page.goto(
      pos + "/orders" + filters + "&orderId=" + order.id.toUpperCase()
    )
    await button("Hủy món Cơm gà · dòng 2").click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toContainText("Thêm cơm")
    await expect(dialog).not.toContainText("Ít cơm")
    await dialog.locator('[name="reason"]').fill("Khách đổi ý")
    const cancel = page.waitForResponse(
      orders + "/" + order.id + "/items/" + order.items[1].id
    )
    await button("Xác nhận").click()
    const result = await cancel
    expect(result.status()).toBe(200)
    expect((await result.json()).data).toMatchObject({
      total_amount: 90000,
      items: [
        { status: "pending", notes: "Ít cơm", quantity: 2 },
        { status: "cancelled", notes: "Thêm cơm", quantity: 1 },
      ],
    })
    await expect(
      page.getByRole("link", { name: "Danh sách đơn hàng" })
    ).toBeFocused()
    await exerciseBankTransfer(page, orders + "/" + order.id)
    await page.getByRole("link", { name: "Quay lại đơn hàng" }).click()
    await expect(
      page.getByRole("link", { name: "Danh sách đơn hàng" })
    ).toHaveAttribute("href", pos + "/orders" + filters)
  })

  await test.step("bind the dine-in request to the selected table and cancel", async () => {
    await page.goto(pos)
    await add.click()
    await type.selectOption("dine_in")
    await page.locator('[name="pos-order-table"]').selectOption(table.id)
    const created = page.waitForResponse(
      (r) => r.url() === orders && r.request().method() === "POST"
    )
    await button("Tạo đơn hàng").click()
    const response = await created
    expect(response.status()).toBe(201)
    const {
      data: { order },
    } = await response.json()
    expect(sent).toHaveLength(2)
    expect(sent[1]).toEqual({
      request_id: order.request_id,
      order_type: "dine_in",
      table_id: table.id,
      items: [{ menu_item_id: item, quantity: 1 }],
    })
    await open.click()
    await button("Hủy đơn").click()
    await page
      .getByRole("dialog")
      .locator('[name="reason"]')
      .fill("Khách đổi ý")
    const cancelled = page.waitForResponse(orders + "/" + order.id + "/cancel")
    await button("Xác nhận").click()
    const result = await cancelled
    expect(result.status()).toBe(200)
    expect(result.request().postDataJSON()).toEqual({
      expected_version: order.version,
      cancel_reason: "Khách đổi ý",
    })
    expect((await result.json()).data).toMatchObject({
      status: "cancelled",
      total_amount: 45000,
    })
    const released = await request.get(tables + "/" + table.id, { headers })
    expect((await released.json()).data).toMatchObject({
      status: "available",
      active_order_id: null,
    })
    await expect(button("Hủy đơn")).toHaveCount(0)
    const back = page.getByRole("link", { name: "Danh sách đơn hàng" })
    await expect(back).toBeFocused()
    await back.click()
    const create = page.getByRole("link", { name: "Tạo đơn mới" })
    await expect(create).toBeVisible()
    await button("Tắt nhận đơn").click()
    await expect(button("Bật nhận đơn")).toBeEnabled()
    await expect(create).toHaveCount(0)
  })
})

test("replay only the original guest acknowledgment and process the QR order at POS", async ({
  browser,
  page,
  request,
}) => {
  test.setTimeout(120_000)
  const sale = await setupSales(request)
  const { orders, pos, table, item, extra, headers, tables } = sale
  await page.goto(pos + "/orders")
  await login(page, owner)
  await expect(
    page.getByRole("link", { name: "Đơn hàng", exact: true })
  ).toHaveAttribute("aria-current", "page")

  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const button = (name: string) =>
    guest.getByRole("button", { name, exact: true })
  const endpoint = api + "/public/orders"
  const writes: object[] = []
  const reads: string[] = []
  guest.on("request", (req) => {
    if (req.url() === endpoint && req.method() === "POST")
      writes.push(req.postDataJSON())
    if (
      req.method() === "GET" &&
      req.url().startsWith(api) &&
      req.url().includes("/orders")
    )
      reads.push(req.url())
  })

  await guest.goto(new URL("/public/tables/" + table.qr_code, page.url()).href)
  await button("Thêm Cơm gà vào giỏ hàng").click()
  await button("Mở giỏ hàng, 1 món").click()
  await guest.getByLabel("Ghi chú cho Cơm gà").fill("Ít cay")
  const { acknowledgment: ack } = await loseWrite(
    guest,
    endpoint,
    button("Đặt món"),
    201
  )
  expect(writes).toEqual([
    {
      request_id: expect.any(String),
      qr_code: table.qr_code,
      items: [{ menu_item_id: item, quantity: 1, notes: "Ít cay" }],
    },
  ])
  await expect(
    guest.getByRole("heading", { name: "Chưa xác nhận được đơn" })
  ).toBeVisible()
  const open = page.getByRole("link", {
    name: "Xem đơn " + ack.order_number,
    exact: true,
  })
  // The POS list is already open. There is no reload or synthetic focus event.
  await expect(open).toBeVisible({ timeout: 15000 })
  const rotated = await request.post(tables + "/" + table.id + "/qr", {
    headers,
    data: { expected_qr_code: table.qr_code },
  })
  expect(rotated.status()).toBe(200)
  expect((await rotated.json()).data.qr_code).not.toBe(table.qr_code)
  await guest.reload()
  const replay = guest.waitForResponse(endpoint)
  await button("Thử lại").click()
  const response = await replay
  expect(response.status()).toBe(200)
  expect((await response.json()).data).toEqual({
    idempotent: true,
    acknowledgment: ack,
  })
  expect(writes).toEqual([writes[0], writes[0]])
  await expect(guest.getByRole("heading", { name: "Đã gửi đơn" })).toBeVisible()
  await expect(guest.locator("body")).toContainText(ack.order_number)
  await expect(button("Đặt món")).toHaveCount(0)
  expect(reads).toEqual([])
  await guest.close()

  await open.click()
  await exerciseOrderChanges(
    page,
    request,
    headers,
    orders + "/" + ack.id,
    extra
  )
  await exerciseCashReplay(page, request, sale, ack.id)
})

test("guard unresolved submissions and share polling limits", async ({
  page,
  request,
  browser,
}) => {
  test.setTimeout(120_000)
  const sale = await setupSales(request)
  await page.goto(sale.pos)
  await login(page, owner)
  await exerciseRecovery(page, request, browser, sale)
})

test("reconcile checkout conflicts and recover receipts on mobile", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000)
  const sale = await setupSales(request)
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto(sale.pos)
  await login(page, owner)
  await expect(
    page.getByRole("button", { name: "Thêm Cơm gà vào giỏ hàng" })
  ).toBeVisible()
  await exerciseCheckoutConflicts(page, request, sale)
})
