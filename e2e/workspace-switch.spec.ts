import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { api, apiLogin, createAccount, holdNext, login } from "./helpers"

const workspace = "/settings/manage/restaurants"
type Membership = { id: string; version: number }

test("only the current invitation grants POS access and the workspace follows the signed-in account", async ({
  page,
  request,
  browser,
  baseURL,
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
  const pos = "/pos/" + slug
  const restaurant = api + "/restaurants/" + id
  const staff = restaurant + "/staff"
  const manager = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
  })
  const ownerButton = (name: string) =>
    manager.getByRole("button", { name, exact: true })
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

  async function invite(reinvite = false): Promise<Membership> {
    if (reinvite) {
      await ownerButton("Mời lại").click()
    } else {
      await ownerButton("Mời nhân viên").click()
      const email = manager.locator('[name="email"]')
      await email.fill(owner.email)
      await ownerButton("Gửi lời mời").click()
      await expect(manager.getByRole("dialog")).toContainText(
        "không thể mời chính mình"
      )
      await email.fill(recipient.email)
      await test.step("keep the invite draft across a failed refresh and a rate limit", async () => {
        const dialog = manager.getByRole("dialog")
        const send = ownerButton("Gửi lời mời")
        await manager.route(
          staff + "?*",
          (route) => route.fulfill({ status: 503, json: {} }),
          { times: 1 }
        )
        await manager.evaluate("window.dispatchEvent(new Event('focus'))")
        await expect(dialog).toContainText("Không thể tải danh sách nhân viên")
        await expect(send).toBeDisabled()
        await dialog
          .getByRole("button", { name: "Thử lại", exact: true })
          .click()
        await expect(send).toBeEnabled()
        await expect(email).toHaveValue(recipient.email)
        await manager.route(
          staff,
          (route) =>
            route.fulfill({
              status: 429,
              headers: {
                "Retry-After": "2",
                "Access-Control-Expose-Headers": "Retry-After",
              },
              json: {},
            }),
          { times: 1 }
        )
        await send.click()
        await expect(dialog).toContainText("Thử lại sau")
        await expect(send).toBeDisabled()
        await expect(send).toBeEnabled()
        await expect(email).toHaveValue(recipient.email)
      })
    }
    const pending = manager.waitForResponse(
      (r) => r.url() === staff && r.request().method() === "POST"
    )
    await ownerButton(reinvite ? "Xác nhận" : "Gửi lời mời").click()
    const response = await pending
    expect(response.request().postDataJSON()).toEqual({
      email: recipient.email,
    })
    expect(response.status()).toBe(201)
    await expect(ownerButton("Rút lời mời")).toBeEnabled()
    return (await response.json()).data
  }

  async function confirmStatus(
    member: Membership,
    status: "active" | "inactive"
  ) {
    const pending = manager.waitForResponse(staff + "/" + member.id + "/status")
    await ownerButton("Xác nhận").click()
    const response = await pending
    expect(response.request().postDataJSON()).toEqual({
      status,
      expected_version: member.version,
    })
    return response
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

  await manager.goto(pos + "/staff")
  await login(manager, owner)
  const initial = await invite()
  await expect(manager.getByText("Lê Quang", { exact: true })).toBeVisible()
  await test.step("let the owner dismiss a confirmation during a list refresh", async () => {
    await ownerButton("Rút lời mời").click()
    const read = await holdNext(manager, staff + "?*")
    try {
      await manager.evaluate("window.dispatchEvent(new Event('focus'))")
      await read.sent
      await expect(ownerButton("Xác nhận")).toBeDisabled()
      await manager.keyboard.press("Escape")
      await expect(manager.getByRole("dialog")).toHaveCount(0)
    } finally {
      read.release()
    }
    await expect(ownerButton("Rút lời mời")).toBeEnabled()
  })
  await page.goto(workspace)
  await login(page, recipient)
  await expect(noAccess).toBeVisible()
  await page.goto(pos)
  await expect(page.getByRole("alert")).toBeVisible()
  await switchWorkspace.click()
  await page.getByRole("link", { name: "Lời mời", exact: true }).click()
  await expect(card).toContainText("Trần Mai")
  expect((await respond(initial, "decline")).status()).toBe(200)
  await expect(noInvitations).toBeVisible()

  // The owner withdraws this invitation after the recipient has loaded it.
  await manager.reload()
  const stale = await invite(true)
  await page.reload()
  await expect(card).toBeVisible()
  await ownerButton("Rút lời mời").click()
  expect((await confirmStatus(stale, "inactive")).status()).toBe(200)
  await expect(ownerButton("Kích hoạt lại")).toHaveCount(0)
  const conflict = await respond(stale, "accept")
  expect(conflict.status()).toBe(409)
  expect((await conflict.json()).details.reason).toBe("STALE_VERSION")
  await expect(noInvitations).toBeVisible()
  await page.getByRole("link", { name: "Nơi làm việc", exact: true }).click()
  await expect(noAccess).toBeVisible()

  const previousViewport = page.viewportSize()
  await page.setViewportSize({ width: 390, height: 844 })
  const current = await invite(true)
  // Keep this confirmation open while the recipient accepts the invitation.
  await ownerButton("Rút lời mời").click()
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
  const lateWithdrawal = await confirmStatus(current, "inactive")
  expect(lateWithdrawal.status()).toBe(409)
  await expect(manager.getByRole("alert")).toContainText("đã thay đổi")
  await expect(ownerButton("Ngừng quyền truy cập")).toBeEnabled()
  await expect(card).toContainText("Nhân viên")
  await expect(management).toHaveCount(0)
  if (previousViewport) await page.setViewportSize(previousViewport)
  await card.getByRole("link", { name: "Mở POS", exact: true }).click()
  await expect(page).toHaveURL(pos)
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
  await test.step("staff can only change availability and view tables", async () => {
    async function create(path: string, data: Record<string, string | number>) {
      const response = await request.post(restaurant + path, { headers, data })
      expect(response.status()).toBe(201)
      const { data: record }: { data: { id: string } } = await response.json()
      return record.id
    }
    const category = await create("/menu/categories", { name: "Đồ uống" })
    const item = await create("/menu/items", {
      name: "Trà sen",
      base_price: 25000,
      category_id: category,
    })
    await create("/tables", { table_number: "A1", capacity: 4 })

    await page.goto(pos + "/menu")
    const stop = page.getByRole("button", {
      name: "Tạm ngưng món Trà sen",
      exact: true,
    })
    await expect(stop).toBeVisible()
    await expect(
      page.getByRole("button", {
        name: /^(Thêm món mới|Thêm danh mục|Quản lý danh mục|Chỉnh sửa món|Lưu trữ món)/,
      })
    ).toHaveCount(0)
    const toggled = page.waitForResponse(
      restaurant + "/menu/items/" + item + "/availability"
    )
    await stop.click()
    const response = await toggled
    expect(response.status()).toBe(200)
    expect(response.request().postDataJSON()).toEqual({ is_available: false })
    await expect(
      page.getByRole("button", { name: "Kích hoạt món Trà sen", exact: true })
    ).toBeVisible()

    const navigation = page.getByRole("navigation", { name: "Các khu vực POS" })
    const menu = navigation.getByRole("link", { name: "Thực đơn", exact: true })
    const tables = navigation.getByRole("link", { name: "Bàn ăn", exact: true })
    await expect(menu).toHaveAttribute("aria-current", "page")
    await tables.click()
    await expect(page).toHaveURL(pos + "/tables")
    await expect(tables).toHaveAttribute("aria-current", "page")
    await expect(menu).not.toHaveAttribute("aria-current", "page")
    await page.goBack()
    await expect(menu).toHaveAttribute("aria-current", "page")
    await page.goto(pos + "/tables")
    await expect(
      page.getByRole("article", { name: "Bàn A1", exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole("button", {
        name: /^(Thêm bàn|Sửa bàn|Ngừng dùng bàn|Mã QR bàn)/,
      })
    ).toHaveCount(0)
    await page.goto(pos + "/unknown/nested")
    await expect(page).toHaveURL(pos)
    await page.goto(pos + "/staff")
    await expect(page).toHaveURL(pos)
    await expect(
      page.getByRole("heading", { name: "Quản lý nhân viên" })
    ).toHaveCount(0)
  })
  await switchWorkspace.click()
  await expect(card).toContainText("Nhân viên")

  await page.goto(`/dashboard/${id}`)
  await expect(
    page.getByText("Bạn không có quyền quản lý nhà hàng này.", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Lưu thay đổi", exact: true })
  ).toHaveCount(0)
  await ownerButton("Ngừng quyền truy cập").click()
  const deactivated = await confirmStatus(membership, "inactive")
  expect(deactivated.status()).toBe(200)
  const { data: inactive }: { data: Membership } = await deactivated.json()
  await page
    .getByRole("link", { name: "Về danh sách nhà hàng", exact: true })
    .click()
  await expect(noAccess).toBeVisible()

  await ownerButton("Kích hoạt lại").click()
  expect((await confirmStatus(inactive, "active")).status()).toBe(200)
  await manager.close()
  await page.reload()
  await expect(card).toContainText("Nhân viên")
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
  await test.step("share a read limit across owner filters, but keep workspaces available", async () => {
    const reads: string[] = []
    await page.route(path + "?*", (route) => {
      reads.push(
        new URL(route.request().url()).searchParams.get("archived") ?? ""
      )
      if (reads.length > 1) return route.continue()
      return route.fulfill({
        status: 429,
        headers: {
          "Retry-After": "3",
          "Access-Control-Expose-Headers": "Retry-After",
        },
        json: {},
      })
    })
    const waiting = page.getByRole("button", { name: /Thử lại sau/ })
    await link("Sở hữu").click()
    await expect(waiting).toBeDisabled()
    await link("Đã lưu trữ").click()
    await expect(page).toHaveURL(workspace + "?view=archived")
    await expect(waiting).toBeDisabled()
    expect(reads).toEqual(["exclude"])
    await button("Thử lại").click()
    await expect(page.getByText("Bạn chưa lưu trữ nhà hàng nào.")).toBeVisible()
    expect(reads).toEqual(["exclude", "only"])
    await link("Nơi làm việc").click()
  })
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
  await test.step("keep the draft when loading dashboard history fails", async () => {
    await page.route("**/*DashboardHistory*", (route) => route.abort(), {
      times: 1,
    })
    await link("Báo cáo ngày").click()
    const back = link("Về hồ sơ nhà hàng")
    await expect(back).toBeVisible()
    await page.goBack()
    await expect(field("description")).toBeVisible()
    await expect(field("description")).toHaveValue("Bản nháp")
    await link("Lịch sử đơn hàng").click()
    await back.click()
    await expect(field("description")).toHaveValue("Bản nháp")
    await expect(page.locator("#restaurant-profile")).toBeFocused()
    const save = page.waitForResponse(
      (r) => r.url() === resource && r.request().method() === "PATCH"
    )
    await button("Lưu thay đổi").click()
    expect((await save).status()).toBe(200)
    await expect(button("Lưu thay đổi")).toBeDisabled()
    await page.reload()
    await expect(field("description")).toHaveValue("Bản nháp")
    await link("Báo cáo ngày").click()
    await expect(page.getByText("Thực thu", { exact: true })).toBeVisible()
  })
})
