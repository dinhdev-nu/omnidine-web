import { randomUUID } from "node:crypto"
import { expect, test, type Page } from "@playwright/test"
import { api, apiLogin, createAccount, login } from "./helpers"

const workspace = "/settings/manage/restaurants"
type Membership = { id: string; version: number }

async function holdNext(page: Page, url: string) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(
    url,
    async (route) => {
      await gate
      await route.continue()
    },
    { times: 1 }
  )
  return { release, sent: page.waitForRequest(url) }
}

test("only the current invitation grants POS access and the workspace follows the signed-in account", async ({
  page,
  request,
}) => {
  const [owner, recipient] = await Promise.all([
    createAccount(request, "Trần Mai"),
    createAccount(request, "Lê Quang"),
  ])
  const headers = await apiLogin(request, owner)
  const slug = `bep-${randomUUID().slice(0, 8)}`
  const name = "Bếp của Mai"
  const created = await request.post(`${api}/restaurants`, {
    headers,
    data: { name, slug, address: "12 Nguyễn Huệ", city: "Huế" },
  })
  expect(created.status()).toBe(201)
  const {
    data: { id },
  }: { data: { id: string } } = await created.json()
  const staff = `${api}/restaurants/${id}/staff`
  const card = page.getByRole("article", { name, exact: true })
  const noAccess = page.getByText("Bạn chưa có nơi làm việc nào.", {
    exact: true,
  })
  const noInvitations = page.getByText("Bạn chưa có lời mời nào.", {
    exact: true,
  })
  const management = card.getByRole("link", { name: "Quản lý", exact: true })
  const switchWorkspace = page.getByRole("link", {
    name: "Đổi nhà hàng",
    exact: true,
  })
  const account = page.getByRole("button", { name: "Mở menu tài khoản" })

  async function invite(): Promise<Membership> {
    const response = await request.post(staff, {
      headers,
      data: { email: recipient.email },
    })
    expect(response.status()).toBe(201)
    return (await response.json()).data
  }

  async function deactivate(membership: Membership) {
    const response = await request.patch(`${staff}/${membership.id}/status`, {
      headers,
      data: { status: "inactive", expected_version: membership.version },
    })
    expect(response.status()).toBe(200)
  }

  async function respond(membership: Membership, action: "accept" | "decline") {
    const response = page.waitForResponse(
      `**/users/me/invitations/${membership.id}/respond`
    )
    await card
      .getByRole("button", {
        name: action === "accept" ? "Chấp nhận" : "Từ chối",
        exact: true,
      })
      .click()
    const result = await response
    expect(result.request().postDataJSON()).toEqual({
      action,
      expected_version: membership.version,
    })
    return result
  }

  const initial = await invite()
  await page.goto(workspace)
  await login(page, recipient)
  await expect(noAccess).toBeVisible()
  await page.goto(`/pos/${slug}`)
  await expect(page.getByRole("alert")).toBeVisible()
  await switchWorkspace.click()
  await page.getByRole("link", { name: "Lời mời", exact: true }).click()
  await expect(card).toContainText("Trần Mai")
  expect((await respond(initial, "decline")).status()).toBe(200)
  await expect(noInvitations).toBeVisible()

  // The owner withdraws this invitation after the recipient has loaded it.
  const stale = await invite()
  await page.reload()
  await expect(card).toBeVisible()
  await deactivate(stale)
  const conflict = await respond(stale, "accept")
  expect(conflict.status()).toBe(409)
  expect((await conflict.json()).details.reason).toBe("STALE_VERSION")
  await expect(noInvitations).toBeVisible()
  await page.getByRole("link", { name: "Nơi làm việc", exact: true }).click()
  await expect(noAccess).toBeVisible()

  const previousViewport = page.viewportSize()
  await page.setViewportSize({ width: 390, height: 844 })
  const current = await invite()
  expect(current.id).toBe(initial.id)
  expect(current.version).toBeGreaterThan(stale.version)
  await page.getByRole("link", { name: "Lời mời", exact: true }).click()
  // Let the workspace GET finish before the membership is committed.
  const respondUrl = "**/users/me/invitations/" + current.id + "/respond"
  const gate = await holdNext(page, respondUrl)
  const response = respond(current, "accept")
  try {
    await gate.sent
    await page.getByRole("link", { name: "Nơi làm việc", exact: true }).click()
    await expect(noAccess).toBeVisible()
    await page.getByRole("link", { name: "Hồ sơ", exact: true }).click()
    await expect(page.locator('[name="full_name"]')).toBeVisible()
    await page.getByRole("link", { name: "Nhà hàng", exact: true }).click()
    await expect(noAccess).toBeVisible()
  } finally {
    gate.release()
  }
  const accepted = await response
  expect(accepted.status()).toBe(200)
  const { data: membership }: { data: Membership } = await accepted.json()
  await expect(card).toContainText("Nhân viên")
  await expect(management).toHaveCount(0)
  if (previousViewport) await page.setViewportSize(previousViewport)
  await card.getByRole("link", { name: "Mở POS", exact: true }).click()
  await expect(page).toHaveURL(`/pos/${slug}`)
  await expect(
    page.getByRole("banner").getByRole("heading", { name, exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Nhân viên", exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole("link", { name: "Cài đặt nhà hàng", exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: /^(Bật|Tắt) nhận đơn/ })
  ).toHaveCount(0)
  await switchWorkspace.click()
  await expect(card).toContainText("Nhân viên")

  await page.goto(`/dashboard/${id}`)
  await expect(
    page.getByText("Bạn không có quyền quản lý nhà hàng này.", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Lưu thay đổi", exact: true })
  ).toHaveCount(0)
  await deactivate(membership)
  await page
    .getByRole("link", { name: "Về danh sách nhà hàng", exact: true })
    .click()
  await expect(noAccess).toBeVisible()

  await account.click()
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
  await login(page, owner)
  await account.click()
  await page
    .getByRole("menuitem", { name: "Nhà hàng của bạn", exact: true })
    .click()
  await expect(card).toContainText("Chủ nhà hàng")
  await expect(management).toHaveAttribute("href", `/dashboard/${id}`)
})

test("finish a pending create after leaving the form and reconcile competing owner edits", async ({
  page,
  request,
}) => {
  const account = await createAccount(request, "Lê Thu")
  const headers = await apiLogin(request, account)
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const link = (name: string) => page.getByRole("link", { name, exact: true })
  const field = (key: string) => page.locator('[name="' + key + '"]')
  await page.goto("/restaurants/new")
  await login(page, account)
  const profile = {
    name: "Bếp Hạ",
    slug: "ha-" + randomUUID().slice(0, 8),
    address: "2 Lê Lợi",
    city: "Huế",
  }
  for (const [key, value] of Object.entries(profile))
    await field(key).fill(value)

  const path = api + "/restaurants"
  const gate = await holdNext(page, path)
  const pending = page.waitForResponse(path)
  try {
    await button("Tạo nhà hàng").click()
    await gate.sent
    await link("Về danh sách").click()
    await expect(link("Sở hữu")).toBeVisible()
  } finally {
    gate.release()
  }
  const result = await pending
  expect(result.status()).toBe(201)
  const {
    data: { id },
  } = await result.json()
  await expect(page.getByRole("article", { name: profile.name })).toBeVisible()
  await link("Tạo nhà hàng").click()
  await expect(field("slug")).toHaveValue("")
  await expect(page).toHaveURL("/restaurants/new")

  const resource = path + "/" + id
  async function changeTax(rate: number) {
    const patch = await request.patch(resource, {
      headers,
      data: { tax_rate: rate },
    })
    expect(patch.status()).toBe(200)
  }
  async function revalidate() {
    const read = page.waitForResponse(
      (r) => r.url() === resource && r.request().method() === "GET"
    )
    await page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect((await read).status()).toBe(200)
    await expect(field("tax_rate")).toBeEnabled()
  }
  await changeTax(0.08)
  await page.goto("/dashboard/" + id)
  await expect(field("tax_rate")).toHaveValue("8")
  await field("tax_rate").fill("9")
  await field("tax_rate").fill("8,00")
  await changeTax(0.1)
  await revalidate()
  await expect(field("tax_rate")).toHaveValue("10")
  await field("name").fill("Bếp Mùa Hạ")
  const saved = page.waitForResponse(
    (r) => r.url() === resource && r.request().method() === "PATCH"
  )
  await button("Lưu thay đổi").click()
  expect((await saved).request().postDataJSON()).toEqual({ name: "Bếp Mùa Hạ" })
  await field("tax_rate").fill("9")
  await field("description").fill("Bản nháp")
  await changeTax(0.12)
  await revalidate()
  await expect(button("Lưu thay đổi")).toBeDisabled()
  await button("Dùng dữ liệu đã lưu").click()
  await expect(field("tax_rate")).toHaveValue("12")
  await expect(field("description")).toHaveValue("Bản nháp")

  // An explicit 429 must delay a fresh read, never repeat the mutation.
  let writes = 0
  await page.route(resource + "/online-orders", async (route) => {
    writes++
    await route.fulfill({
      status: 429,
      headers: {
        "Retry-After": "1",
        "Access-Control-Expose-Headers": "Retry-After",
      },
      json: { status: 429, message: "Too many requests" },
    })
  })
  const checked = page.waitForResponse(
    (r) => r.url() === resource && r.request().method() === "GET"
  )
  await button("Bật nhận đơn").click()
  await expect(button("Bật nhận đơn")).toBeDisabled()
  expect((await checked).status()).toBe(200)
  await expect(button("Bật nhận đơn")).toBeEnabled()
  expect(writes).toBe(1)
})
