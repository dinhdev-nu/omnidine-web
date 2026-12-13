import { expect, test } from "@playwright/test"
import { api, login } from "../helpers"
import { loseWrite } from "../order-flow"

test("TC-FE-02/07: isolate an unresolved POS sale and redact it on logout", async ({
  page,
}) => {
  const password = process.env.E2E_SEED_PASSWORD
  if (!password) throw new Error("The session test requires E2E_SEED_PASSWORD")
  const owner = "owner-a@omnidine.test"
  const pos = "/pos/demo-a1"
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const check = button("Kiểm tra đơn")
  const add = button("Thêm X vào giỏ hàng")
  const note = "Không thêm hành"

  const signIn = async (email: string, role: "owner" | "staff") => {
    await page.goto(pos)
    const init = page.waitForResponse(api + "/restaurants/demo-a1/pos/init")
    await login(page, { email, password })
    const { data } = await (await init).json()
    expect(data.role).toBe(role)
    return data.restaurant.id
  }
  async function signOut() {
    await button("Mở menu tài khoản").click()
    const logout = page.waitForResponse(api + "/auths/logout")
    await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
    expect((await logout).status()).toBe(200)
    await expect(page).toHaveURL("/auth/login")
  }

  const restaurant = await signIn(owner, "owner")
  const orders = api + "/restaurants/" + restaurant + "/orders"
  const writes: string[] = []
  const lookups: string[] = []
  page.on("request", (request) => {
    const url = new URL(request.url())
    if (!url.pathname.endsWith("/orders")) return
    if (request.method() === "POST") writes.push(url.href)
    if (url.searchParams.has("request_id")) lookups.push(url.href)
  })
  await add.click()
  await page.locator('[name="pos-order-type"]').selectOption("takeaway")
  await page.getByLabel("Ghi chú cho X").fill(note)
  const { order } = await loseWrite(page, orders, button("Tạo đơn hàng"), 201)
  const key = `omnidine:attempt:v1:private:${order.created_by_user_id}:pos:${restaurant}`
  const read = () =>
    page.evaluate(
      (key) => JSON.parse(sessionStorage.getItem(key) ?? "null"),
      key
    )
  await expect(check).toBeVisible()
  const attempt = await read()
  expect(attempt).toMatchObject({
    requestId: order.request_id,
    createdAt: expect.any(Number),
    payload: { items: [{ notes: note }] },
  })

  await page.goto("/pos/demo-a2")
  await expect(button("Thêm Bún bò A2 vào giỏ hàng")).toBeEnabled()
  await expect(check).toHaveCount(0)
  expect(await read()).toEqual(attempt)
  await signOut()
  const metadata = { requestId: order.request_id, createdAt: attempt.createdAt }
  expect(await read()).toEqual(metadata)

  // The second user can sell at A1, but cannot resume the owner's attempt.
  await signIn("staff@omnidine.test", "staff")
  await expect(add).toBeEnabled()
  await expect(check).toHaveCount(0)
  await expect(page.getByText(note, { exact: true })).toHaveCount(0)
  expect(await read()).toEqual(metadata)
  await signOut()

  await signIn(owner, "owner")
  await expect(check).toBeEnabled()
  await expect(button("Thử lại")).toHaveCount(0)
  expect(lookups).toHaveLength(0)
  const lookup = page.waitForResponse(
    (r) =>
      r.url().startsWith(orders + "?") &&
      new URL(r.url()).searchParams.get("request_id") === order.request_id
  )
  await check.click()
  const response = await lookup
  expect(response.status()).toBe(200)
  expect(response.request().method()).toBe("GET")
  await expect(
    page.getByRole("link", { name: "Xem đơn hàng" })
  ).toHaveAttribute("href", pos + "/orders?orderId=" + order.id)
  expect(await read()).toBeNull()
  expect(lookups).toEqual([response.url()])
  expect(writes).toEqual([orders])
})
