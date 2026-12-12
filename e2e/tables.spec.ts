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
  for (const [path, data] of [
    ["/publish", { is_published: true }],
    ["/online-orders", { accepts_orders: true }],
  ] as const) {
    const response = await request.patch(restaurant + path, { headers, data })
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
  await button("Sửa bàn A1").click()
  await dialog.locator('[name="name"]').fill("Cửa sổ")
  const editing = page.waitForResponse(resource)
  await button("Lưu thay đổi").click()
  expect((await editing).request().postDataJSON()).toEqual({ name: "Cửa sổ" })
  await expect(card).toContainText("Cửa sổ")

  const guest = await browser.newPage({ viewport: page.viewportSize() })
  await toggle("Ngừng dùng")
  await expect(button("Bật lại bàn A1")).toBeVisible()
  await guest.goto(qr)
  await expect(
    guest.getByText("Bàn ngừng phục vụ", { exact: true })
  ).toBeVisible()
  await toggle("Bật lại")
  await expect(button("Ngừng dùng bàn A1")).toBeEnabled()
  await button("Mã QR bàn A1").click()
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
  await guest.reload()
  expect((await invalidated).status()).toBe(404)
  await expect(guest.getByRole("alert")).toBeVisible()
  await guest.goto(next)
  await expect(guest.getByText("Đang nhận đơn", { exact: true })).toBeVisible()
  await expect(guest.getByText("Bàn A1", { exact: true })).toBeVisible()
  const add = guest.getByRole("button", { name: "Thêm Cơm gà vào giỏ hàng" })
  await add.click()
  await guest.getByRole("button", { name: "Mở giỏ hàng, 1 món" }).click()
  await expect(
    guest.getByRole("status").filter({ hasText: "chưa được gửi" })
  ).toBeVisible()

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
