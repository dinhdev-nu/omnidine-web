import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import { api, apiLogin, createAccount, login } from "../helpers"
import { deliveredOtp } from "../mailpit"

const init = api + "/restaurants/demo-a1/pos/init"
const pos = "/pos/demo-a1"

async function recover(
  page: Page,
  request: APIRequestContext,
  second: APIRequestContext
) {
  const user = await createAccount(request, "Nguyễn Minh An")
  await page.goto("/auth/forgot-password")
  const sessions = await Promise.all(
    [request, second].map(async (client) => {
      const headers = await apiLogin(client, user)
      const me = () => client.get(api + "/users/me", { headers })
      expect((await me()).status()).toBe(200)
      const refresh = async () =>
        (
          await client.post(api + "/auths/refresh-token", {
            headers: {
              Origin: new URL(page.url()).origin,
              "X-Requested-With": "OmniDine",
            },
            data: {},
          })
        ).status()
      expect(await refresh()).toBe(200)
      return { refresh, me }
    })
  )
  const password = randomUUID()
  const field = (name: string) => page.locator(`input[name="${name}"]`)
  const submit = (name: string) =>
    page.locator("form").getByRole("button", { name, exact: true }).click()
  await field("email").fill(user.email)
  await submit("Gửi mã khôi phục")
  await expect(page).toHaveURL("/auth/reset-password/verify")
  await field("otp").fill(
    await deliveredOtp(request, user.email, "Reset your password")
  )
  await submit("Xác nhận mã")
  await field("new_password").fill(password)
  await field("confirm_password").fill(password)
  await submit("Đặt lại mật khẩu")
  await expect(page).toHaveURL("/auth/login")

  for (const { refresh, me } of sessions) {
    expect((await me()).status()).toBe(401)
    expect(await refresh()).toBe(401)
  }
  const headers = await apiLogin(request, { email: user.email, password })
  return {
    email: user.email,
    me: () => request.get(api + "/users/me", { headers }),
  }
}

async function changeStatus(page: Page, target: string, action: string) {
  const row = page.locator("main li").filter({ hasText: target })
  await row.getByRole("button", { name: action, exact: true }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Lý do").fill("Đối chiếu trạng thái hoạt động")
  const result = page.waitForResponse(
    (r) =>
      r.url().startsWith(api + "/admin/") && r.request().method() === "PATCH"
  )
  await dialog.getByRole("button", { name: "Xác nhận" }).click()
  const res = await result
  expect(res.status()).toBe(200)
  await expect(dialog).toHaveCount(0)
  return (await res.json()).data
}

async function checkoutDuringSuspension(
  admin: Page,
  staff: Page,
  password: string
) {
  const client = staff.request
  const headers = await apiLogin(client, {
    email: "staff@omnidine.test",
    password,
  })
  const current = await client.get(init, { headers })
  expect(current.status()).toBe(200)
  const { data } = await current.json()
  expect(data.role).toBe("staff")
  const item = data.items.find(
    (item: { is_available: boolean }) => item.is_available
  )
  const items = [{ menu_item_id: item.id, quantity: 1 }]
  const orders = api + "/restaurants/" + data.restaurant.id + "/orders"
  const create = () =>
    client.post(orders, {
      headers,
      data: { request_id: randomUUID(), order_type: "takeaway", items },
    })
  const created = await create()
  expect(created.status()).toBe(201)
  const {
    data: { order },
  } = await created.json()
  const endpoint = orders + "/" + order.id
  const version = { expected_version: order.version }
  const flags = { is_published: true, accepts_orders: true }
  const suspended = await changeStatus(admin, "/demo-a1", "Tạm ngưng")
  try {
    expect(suspended).toMatchObject({ ...flags, platform_status: "suspended" })
    for (const result of [
      await create(),
      await client.post(endpoint + "/items", {
        headers,
        data: { ...version, items },
      }),
      await client.patch(endpoint + "/items/" + order.items[0].id, {
        headers,
        data: { ...version, quantity: 2 },
      }),
    ]) {
      expect(result.status()).toBe(403)
      expect((await result.json()).details.reason).toBe("RESTAURANT_SUSPENDED")
    }

    await staff.goto(pos + "/orders?orderId=" + order.id)
    await expect(staff.getByText("Tạm ngưng hoạt động")).toBeVisible()
    await staff.getByRole("button", { name: /^Sửa món / }).click()
    await expect(
      staff.getByRole("spinbutton", { name: /Số lượng/ })
    ).toHaveAttribute("max", "1")
    await staff.keyboard.press("Escape")
    await expect(staff.getByRole("dialog")).toHaveCount(0)
    await expect(staff.getByRole("button", { name: "Thêm món" })).toHaveCount(0)
    for (const label of [
      "Bắt đầu chế biến",
      "Hoàn tất chế biến",
      "Đã giao khách",
    ]) {
      await staff.getByRole("button", { name: new RegExp("^" + label) }).click()
    }
    await staff.getByRole("link", { name: "Thanh toán", exact: true }).click()
    await staff.getByRole("button", { name: "Đủ tiền" }).click()
    const paid = staff.waitForResponse(
      (r) =>
        r.url() === endpoint + "/payments" && r.request().method() === "POST"
    )
    await staff
      .getByRole("button", { name: "Xác nhận thu tiền", exact: true })
      .click()
    const res = await paid
    expect(res.status()).toBe(201)
    const { data: charge } = await res.json()
    expect(charge).toMatchObject({
      payment: { method: "cash", amount: order.total_amount },
      order: { id: order.id, status: "completed", payment_status: "paid" },
    })
    await expect(
      staff.getByRole("article", { name: "Biên nhận thanh toán" })
    ).toContainText(charge.payment.payment_number)
  } finally {
    const restored = await changeStatus(admin, "/demo-a1", "Khôi phục")
    expect(restored).toMatchObject({ ...flags, platform_status: "active" })
  }
}

test("E2E-05 · recovery, account moderation and checkout during suspension", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const adminPassword = process.env.E2E_ADMIN_PASSWORD
  const seedPassword = process.env.E2E_SEED_PASSWORD
  if (!adminPassword || !seedPassword)
    throw new Error("E2E-05 requires both seed passwords")
  const staff = await browser.newPage({ baseURL })
  try {
    const user =
      await test.step("reset the password and revoke both sessions", () =>
        recover(page, request, staff.request))
    await test.step("unlock the account without reviving the previous session", async () => {
      await page.goto("/admin/users?q=" + encodeURIComponent(user.email))
      await login(page, {
        email: "admin@omnidine.test",
        password: adminPassword,
      })
      expect((await user.me()).status()).toBe(200)
      expect(
        (await changeStatus(page, user.email, "Khóa tài khoản")).status
      ).toBe("inactive")
      expect((await user.me()).status()).toBe(401)
      expect((await changeStatus(page, user.email, "Mở khóa")).status).toBe(
        "active"
      )
      expect((await user.me()).status()).toBe(401)
    })
    await test.step("finish an existing order but reject new sales while suspended", async () => {
      await page.goto("/admin/restaurants?q=demo-a1")
      await checkoutDuringSuspension(page, staff, seedPassword)
    })
    await test.step("deny POS access to an admin without membership", async () => {
      const denied = page.waitForResponse(init)
      await page.goto(pos)
      expect([403, 404]).toContain((await denied).status())
      await expect(
        page.getByRole("alert").getByRole("link", { name: "Đổi nhà hàng" })
      ).toBeVisible()
      await expect(
        page.getByRole("button", { name: "Tạo đơn hàng" })
      ).toHaveCount(0)
    })
  } finally {
    await staff.close()
  }
})
