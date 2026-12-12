import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { api, apiLogin, createAccount, holdNext, login } from "./helpers"

test("keep the table QR through reactivation, rotate it and reconcile a busy table", async ({
  browser,
  page,
  request,
}) => {
  const owner = await createAccount(request, "Nguyễn Hà")
  const headers = await apiLogin(request, owner)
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
  await create(restaurant + "/menu/items", {
    category_id: category,
    name: "Cơm sườn",
    base_price: 50000,
  })
  async function patch(url: string, data: object) {
    const response = await request.patch(url, { headers, data })
    expect(response.status()).toBe(200)
  }

  const tables = restaurant + "/tables"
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
    const note = guest.getByLabel("Ghi chú cho Cơm gà")
    await note.fill("Ít cay")
    await patch(dish, { base_price: 55000 })
    await guest.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(guest.getByText(/Giá đã đổi từ 45\.000/)).toBeVisible()
    await guest.getByRole("button", { name: "Đóng giỏ hàng" }).click()
    await add.click()
    await guest.getByRole("button", { name: "Mở giỏ hàng, 2 món" }).click()
    await expect(
      guest.getByRole("heading", { name: "Món đã chọn (2)" })
    ).toBeVisible()
    await expect(guest.getByText(/110\.000\s*₫/)).toBeVisible()
    await expect(note).toHaveValue("Ít cay")
    await patch(dish + "/availability", { is_available: false })
    await guest.evaluate("window.dispatchEvent(new Event('focus'))")
    await expect(guest.getByText("Món này đã ngừng bán.")).toBeVisible()
    await expect(
      guest.getByRole("button", { name: "Tăng số lượng Cơm gà" })
    ).toBeDisabled()
    await guest.getByRole("button", { name: "Giảm số lượng Cơm gà" }).click()
    await expect(
      guest.getByRole("heading", { name: "Món đã chọn (1)" })
    ).toBeVisible()
    await patch(dish + "/availability", { is_available: true })
  })

  // An order claims the table after confirmation but before the PATCH reaches the API.
  const gate = await holdNext(page, resource + "/toggle")
  const pending = page.waitForResponse(resource + "/toggle")
  try {
    await toggle("Ngừng dùng")
    await gate.sent
    const order = await request.post(restaurant + "/orders", {
      headers,
      data: {
        request_id: randomUUID(),
        order_type: "dine_in",
        table_id: table.id,
        items: [{ menu_item_id: item, quantity: 1 }],
      },
    })
    expect(order.status()).toBe(201)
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
