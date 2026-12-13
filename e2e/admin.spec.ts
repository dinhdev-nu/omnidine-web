import { expect, test, type Locator } from "@playwright/test"
import { api, login } from "./helpers"

test("moderate seeded accounts and restaurants without granting POS access", async ({
  page,
}) => {
  const password = process.env.E2E_ADMIN_PASSWORD
  if (!password) return test.skip(true, "Requires the isolated API test seed")
  const admin = "admin@omnidine.test"
  await page.goto("/admin/users")
  await login(page, { email: admin, password })
  await expect(page).toHaveURL("/admin/users")
  const row = (text: string) =>
    page.locator("main li").filter({ hasText: text })
  await expect(row(admin)).toBeVisible()
  await expect(row(admin).getByRole("button")).toHaveCount(0)
  async function update(target: Locator, action: string, reason: string) {
    await target.getByRole("button", { name: action, exact: true }).click()
    const dialog = page.getByRole("dialog")
    const confirm = dialog.getByRole("button", { name: "Xác nhận" })
    await expect(confirm).toBeDisabled()
    await dialog.getByLabel("Lý do").fill("  " + reason + "  ")
    const response = page.waitForResponse(
      (r) =>
        r.url().startsWith(api + "/admin/") && r.request().method() === "PATCH"
    )
    await confirm.click()
    const result = await response
    expect(result.status()).toBe(200)
    expect(result.request().postDataJSON().reason).toBe(reason)
    await expect(dialog).toHaveCount(0)
    return (await result.json()).data
  }
  const pending = "pending@omnidine.test"
  await page.getByLabel("Tìm kiếm").fill(pending)
  await page.getByRole("button", { name: "Lọc", exact: true }).click()
  await expect(row(admin)).toHaveCount(0)
  const user = row(pending)
  await update(user, "Khóa tài khoản", "Kiểm tra xác minh")
  await expect(user).toContainText("Đã khóa")
  await update(user, "Mở khóa", "Đã đối chiếu")
  await expect(user).toContainText("Chờ xác minh")
  await page.setViewportSize({ width: 360, height: 740 })
  await page.getByRole("link", { name: "Nhà hàng", exact: true }).click()
  const restaurant = row("/demo-a1")
  const suspended = await update(restaurant, "Tạm ngưng", "Tạm dừng nhận đơn")
  await expect(
    restaurant.getByRole("button", { name: "Khôi phục" })
  ).toBeVisible()
  const restored = await update(restaurant, "Khôi phục", "Đã kiểm tra")
  for (const item of [suspended, restored]) {
    expect(item.is_published).toBe(true)
    expect(item.accepts_orders).toBe(true)
  }
  await expect(
    restaurant.getByRole("button", { name: "Tạm ngưng" })
  ).toBeVisible()
  const init = page.waitForResponse(
    (r) => r.url() === api + "/restaurants/demo-a1/pos/init"
  )
  await page.goto("/pos/demo-a1")
  expect([403, 404]).toContain((await init).status())
  await expect(page.getByRole("button", { name: "Tạo đơn hàng" })).toHaveCount(
    0
  )
})
