import { randomUUID } from "node:crypto"
import { expect, test, type Page } from "@playwright/test"
import { api, createAccount, login } from "../helpers"
import { deliveredOtp } from "../mailpit"
import { businessDate } from "../report-flow"

const workspace = "/settings/manage/restaurants"
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const link = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true })
const card = (page: Page, name: string) =>
  page.getByRole("article", { name, exact: true })
type Restaurant = { id: string; slug: string; name: string }

async function registerOwner(page: Page, name: string) {
  const email = "owner-" + randomUUID() + "@omnidine.test"
  const password = randomUUID()
  await page.goto("/")
  const header = page.getByRole("banner")
  await header.getByRole("link", { name: "Tạo tài khoản" }).press("Enter")
  await expect(page).toHaveURL("/auth/register")
  await page.locator("input[name=full_name]").fill(name)
  await page.locator("input[name=email]").fill(email)
  await page.locator("input[name=password]").fill(password)
  await page.locator("input[name=confirm_password]").fill(password)
  await button(page, "Đăng ký").click()
  await expect(page).toHaveURL("/auth/verify-email")
  const otp = await deliveredOtp(page.request, email, "Verify your email")
  await page.locator("input[name=otp]").fill(otp)
  await button(page, "Xác minh email").click()
  await expect(page).toHaveURL("/auth/login")
  await login(page, { email, password })
  await expect(page).toHaveURL("/settings/account/profile")
}

async function createRestaurant(page: Page, name: string) {
  await link(page, "Tạo nhà hàng").click()
  const slug = "bep-" + randomUUID().slice(0, 8)
  const profile = { name, slug, address: "12 Nguyễn Huệ", city: "Huế" }
  for (const [key, value] of Object.entries(profile))
    await page.locator('[name="' + key + '"]').fill(value)
  const saved = page.waitForResponse(
    (r) => r.url() === api + "/restaurants" && r.request().method() === "POST"
  )
  await button(page, "Tạo nhà hàng").click()
  const response = await saved
  expect(response.status()).toBe(201)
  const { data }: { data: Restaurant } = await response.json()
  expect(data).toMatchObject({
    name,
    slug,
    is_published: false,
    accepts_orders: false,
  })
  await expect(page).toHaveURL("/dashboard/" + data.id)
  await link(page, "Về danh sách nhà hàng").click()
  return data
}

async function checkOwnership(page: Page, restaurants: Restaurant[]) {
  for (const view of ["Nơi làm việc", "Sở hữu"]) {
    await link(page, view).click()
    await expect(page.getByRole("article")).toHaveCount(restaurants.length)
    for (const { name, id } of restaurants) {
      const entry = card(page, name)
      await expect(entry).toContainText("Chủ nhà hàng")
      await expect(
        entry.getByRole("link", { name: "Quản lý" })
      ).toHaveAttribute("href", "/dashboard/" + id)
    }
  }
}

async function enableSales(page: Page) {
  await link(page, "Quản lý thực đơn").click()
  const dialog = page.getByRole("dialog")
  await button(page, "Thêm danh mục").click()
  await dialog.locator("#category-name").fill("Món chính")
  await dialog
    .getByRole("button", { name: "Thêm danh mục", exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await button(page, "Thêm món mới").first().click()
  await dialog.locator("#menu-item-name").fill("Bún bò")
  await dialog.locator("#menu-item-price").fill("45000")
  await dialog
    .locator("#menu-item-category")
    .selectOption({ label: "Món chính" })
  await dialog.getByRole("button", { name: "Thêm mới", exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await link(page, "Cài đặt nhà hàng").click()
  await button(page, "Bật nhận đơn").click()
  await expect(button(page, "Tắt nhận đơn")).toBeEnabled()
  await expect(button(page, "Công khai thực đơn")).toBeVisible()
  await link(page, "Mở POS").click()
}

async function sellTakeaway(
  page: Page,
  restaurant: Restaurant,
  cashier: string
) {
  await expect(page).toHaveURL("/pos/" + restaurant.slug)
  await button(page, "Thêm Bún bò vào giỏ hàng").click()
  await page.locator('[name="pos-order-type"]').selectOption("takeaway")
  await button(page, "Tạo đơn hàng").click()
  await link(page, "Xem đơn hàng").click()
  for (const action of [
    "Bắt đầu chế biến",
    "Hoàn tất chế biến",
    "Đã giao khách",
  ])
    await button(page, action + " Bún bò").click()
  await link(page, "Thanh toán").click()
  await button(page, "Đủ tiền").click()
  const paid = page.waitForResponse(
    (r) =>
      r.url().startsWith(api + "/restaurants/" + restaurant.id + "/orders/") &&
      r.url().endsWith("/payments") &&
      r.request().method() === "POST"
  )
  await button(page, "Xác nhận thu tiền").click()
  const response = await paid
  expect(response.status()).toBe(201)
  const { data } = await response.json()
  expect(data).toMatchObject({
    order: {
      order_type: "takeaway",
      source: "pos",
      table_id: null,
      status: "completed",
      payment_status: "paid",
      created_by_user_id: data.payment.processed_by_user_id,
    },
    payment: {
      amount: 45000,
      method: "cash",
      receipt: {
        restaurant: { id: restaurant.id },
        processed_by: { full_name: cashier },
      },
    },
  })
  const receipt = card(page, "Biên nhận thanh toán")
  await expect(receipt).toContainText(data.payment.payment_number)
  await expect(receipt).toContainText("Người thu · " + cashier)
  return businessDate(data.payment.processed_at)
}

test("E2E-01 and E2E-02: self-service owners, staff and isolated restaurants", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(150_000)
  const ownerB = await browser.newPage({ baseURL })
  const staff = await browser.newPage({ baseURL })
  try {
    const { a1, b1 } =
      await test.step("E2E-01: open three restaurants with two new owners and reconcile a private POS sale", async () => {
        await Promise.all([
          registerOwner(page, "Nguyễn An"),
          registerOwner(ownerB, "Trần Bình"),
        ])
        const a1 = await createRestaurant(page, "Bếp A1")
        const a2 = await createRestaurant(page, "Bếp A2")
        const b1 = await createRestaurant(ownerB, "Bếp B1")
        await checkOwnership(page, [a1, a2])
        await checkOwnership(ownerB, [b1])
        await card(page, a1.name).getByRole("link", { name: "Quản lý" }).click()
        await enableSales(page)
        const date = await sellTakeaway(page, a1, "Nguyễn An")
        await page.goto("/dashboard/" + a1.id + "?view=reports&date=" + date)
        for (const [label, value] of [
          ["Thực thu", "45.000 ₫"],
          ["Tiền mặt", "45.000 ₫"],
          ["Đơn đã thu", "1"],
        ]) {
          const row = page
            .locator("dt")
            .filter({ hasText: new RegExp("^" + label + "$") })
            .locator("..")
          await expect(row.locator("dd")).toHaveText(value)
        }
        return { a1, b1 }
      })

    await test.step("E2E-02: limit staff to A1, sell and revoke access in the open session", async () => {
      const account = await createAccount(staff.request, "Lê Mai")
      await page.goto("/pos/" + a1.slug + "/staff")
      await button(page, "Mời nhân viên").click()
      await page.locator('[name="email"]').fill(account.email)
      await button(page, "Gửi lời mời").click()
      await expect(button(page, "Rút lời mời")).toBeEnabled()

      await staff.goto(workspace)
      await login(staff, account)
      await expect(
        staff.getByText("Bạn chưa có nơi làm việc nào.")
      ).toBeVisible()
      await link(staff, "Lời mời").click()
      const entry = card(staff, a1.name)
      await entry
        .getByRole("button", { name: "Chấp nhận", exact: true })
        .click()
      await expect(staff.getByText("Bạn chưa có lời mời nào.")).toBeVisible()
      await link(staff, "Nơi làm việc").click()
      await expect(entry).toContainText("Nhân viên")
      await expect(staff.getByRole("article")).toHaveCount(1)
      await expect(entry.getByRole("link", { name: "Quản lý" })).toHaveCount(0)

      const denied = staff.waitForResponse(
        api + "/restaurants/" + b1.slug + "/pos/init"
      )
      await staff.goto("/pos/" + b1.slug)
      expect((await denied).status()).toBe(404)
      await expect(staff.getByRole("alert")).toContainText(
        "Không thể truy cập POS"
      )
      await link(staff, "Đổi nhà hàng").click()
      await entry.getByRole("link", { name: "Mở POS" }).click()
      await link(staff, "Thực đơn").click()
      await button(staff, "Tạm ngưng món Bún bò").click()
      await expect(
        staff.getByRole("button", {
          name: /^(Thêm món mới|Thêm danh mục|Quản lý danh mục|Chỉnh sửa món|Lưu trữ món)/,
        })
      ).toHaveCount(0)
      await button(staff, "Kích hoạt món Bún bò").click()
      await expect(button(staff, "Tạm ngưng món Bún bò")).toBeEnabled()
      await link(staff, "Bán hàng").click()
      await sellTakeaway(staff, a1, "Lê Mai")

      await page.reload()
      await button(page, "Ngừng quyền truy cập").click()
      const revoked = staff.waitForResponse(
        (r) =>
          r.url() === api + "/restaurants/" + a1.slug + "/pos/init" &&
          r.status() === 404
      )
      await button(page, "Xác nhận").click()
      await expect(button(page, "Kích hoạt lại")).toBeEnabled()
      await staff.evaluate("window.dispatchEvent(new Event('focus'))")
      await revoked
      await expect(staff.getByRole("alert")).toContainText(
        "Không thể truy cập POS"
      )
      await expect(card(staff, "Biên nhận thanh toán")).toHaveCount(0)
      await link(staff, "Đổi nhà hàng").click()
      await expect(
        staff.getByText("Bạn chưa có nơi làm việc nào.")
      ).toBeVisible()
    })
  } finally {
    await Promise.all([ownerB.close(), staff.close()])
  }
})
