import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { api, apiLogin, createAccount, login } from "./helpers"

const workspace = "/settings/manage/restaurants"
type Membership = { id: string; version: number }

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
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(
    respondUrl,
    async (route) => {
      await gate
      await route.continue()
    },
    { times: 1 }
  )
  const pending = page.waitForRequest(respondUrl)
  const response = respond(current, "accept")
  await pending
  await page.getByRole("link", { name: "Nơi làm việc", exact: true }).click()
  await expect(noAccess).toBeVisible()
  release()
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
