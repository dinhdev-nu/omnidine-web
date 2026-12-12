import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { deliveredOtp } from "./mailpit"

const securityPath = "/settings/account/security"
const profilePath = "/settings/account/profile"

const limited = {
  status: 429,
  headers: {
    "Retry-After": "2",
    "Access-Control-Expose-Headers": "Retry-After",
  },
  json: {
    success: false,
    errorCode: "RATELIMIT_001",
    details: { reason: "RATE_LIMITED" },
  },
}

test("registration during the resend cooldown still offers email verification", async ({
  page,
}) => {
  const email = `f1-${randomUUID()}@omnidine.test`
  const password = randomUUID()
  await page.route("**/auths/register", (r) =>
    r.fulfill({
      ...limited,
      headers: { ...limited.headers, "Retry-After": "30" },
    })
  )
  await page.goto("/auth/register")
  await page.locator("input[name=full_name]").fill("Minh")
  await page.locator("input[name=email]").fill(email)
  await page.locator("input[name=password]").fill(password)
  await page.locator("input[name=confirm_password]").fill(password)
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click()
  await page
    .getByRole("button", { name: "Xác minh email", exact: true })
    .click()
  await expect(page).toHaveURL("/auth/verify-email")
  await expect(page.getByText(email)).toBeVisible()
  await expect(
    page.getByRole("button", { name: /Gửi lại mã sau/ })
  ).toBeDisabled()
  await page.locator("input[name=otp]").fill("123456")
  await expect(
    page.getByRole("button", { name: "Xác minh email" })
  ).toBeEnabled()
})

test("verify email, restore a protected route, edit the profile and recover access", async ({
  page,
  request,
}) => {
  const email = `f1-${randomUUID()}@omnidine.test`
  const password = randomUUID()
  const changedPassword = randomUUID()
  const resetPassword = randomUUID()
  const field = (name: string) => page.locator(`input[name="${name}"]`)
  const submit = (name: string) =>
    page.locator("form").getByRole("button", { name, exact: true }).click()
  const login = async (secret: string) => {
    await field("email").fill(email)
    await field("password").fill(secret)
    await submit("Đăng nhập")
  }
  async function checkCooldown(path: string, action: string) {
    await page.route(`**/${path}`, (r) => r.fulfill(limited), { times: 1 })
    await submit(action)
    await expect(
      page.getByRole("button", { name: /Thử lại sau/ })
    ).toBeDisabled()
    await expect(
      page.getByRole("button", { name: action, exact: true })
    ).toBeEnabled()
  }
  const accountMenu = page.getByRole("button", { name: "Mở menu tài khoản" })
  const refreshCookie = async () =>
    (await page.context().cookies()).find((cookie) => cookie.path === "/auths")

  await page.goto("/auth/register")
  await field("full_name").fill("Nguyễn Anh")
  await field("email").fill(email)
  await field("password").fill(password)
  await field("confirm_password").fill(password)
  await submit("Đăng ký")
  await expect(page).toHaveURL("/auth/verify-email")
  const firstOtp = await deliveredOtp(request, email, "Verify your email")
  await field("otp").fill(firstOtp === "000000" ? "111111" : "000000")
  await submit("Xác minh email")
  await expect(field("otp")).toHaveAttribute("aria-invalid", "true")
  await field("otp").fill(firstOtp)
  await expect(field("otp")).toHaveAttribute("aria-invalid", "false")
  await checkCooldown("auths/verify-otp", "Xác minh email")
  await submit("Xác minh email")
  await expect(page).toHaveURL("/auth/login")

  // Verification alone does not open a session. Login must restore the requested route.
  await page.goto(securityPath)
  await expect(page).toHaveURL("/auth/login")
  await page.getByRole("checkbox", { name: "Duy trì đăng nhập 7 ngày" }).check()
  await login(password)
  await expect(page).toHaveURL(securityPath)
  const cookie = await refreshCookie()
  expect(cookie?.httpOnly).toBe(true)
  expect((cookie?.expires ?? 0) - Date.now() / 1000).toBeGreaterThan(6 * 86400)
  await page.route(
    "**/auths/refresh-token",
    (route) => route.fulfill({ status: 503 }),
    { times: 1 }
  )
  await page.reload()
  await page.getByRole("button", { name: "Thử lại", exact: true }).click()
  await expect(page).toHaveURL(securityPath)
  await field("current_password").fill(randomUUID())
  await field("new_password").fill(changedPassword)
  await field("confirm_password").fill(changedPassword)
  await submit("Đổi mật khẩu")
  await expect(field("current_password")).toHaveAttribute(
    "aria-invalid",
    "true"
  )
  await expect(page).toHaveURL(securityPath)
  await field("current_password").fill(password)
  await checkCooldown("auths/change-password", "Đổi mật khẩu")
  // Refresh must run outside the lock held by the previous attempt.
  await page.route(
    "**/auths/change-password",
    (r) =>
      r.fulfill({
        status: 401,
        json: { success: false, errorCode: "AUTH_003" },
      }),
    { times: 1 }
  )
  const refreshed = page.waitForResponse("**/auths/refresh-token")
  await submit("Đổi mật khẩu")
  expect((await refreshed).status()).toBe(200)
  await expect(page).toHaveURL("/auth/login")

  await login(changedPassword)
  await expect(accountMenu).toBeVisible()
  await page.goto(profilePath)
  await expect(field("full_name")).toHaveValue("Nguyễn Anh")
  await field("full_name").fill("Nguyễn Minh Anh")
  await field("phone").fill("0901234567")
  await checkCooldown("users/me", "Lưu thay đổi")

  async function saveProfile() {
    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().endsWith("/users/me")
    )
    await submit("Lưu thay đổi")
    const response = await saved
    expect(response.status()).toBe(200)
    return response.request().postDataJSON()
  }

  expect(await saveProfile()).toEqual({
    full_name: "Nguyễn Minh Anh",
    phone: "0901234567",
  })
  await page.reload()
  await expect(field("full_name")).toHaveValue("Nguyễn Minh Anh")
  await expect(field("phone")).toHaveValue("0901234567")
  await field("phone").clear()
  expect(await saveProfile()).toEqual({ phone: null })

  // A lost logout request must retry logout, never restore the old session.
  await page.route("**/auths/logout", (route) => route.abort(), { times: 1 })
  await accountMenu.click()
  await expect(
    page.getByRole("menuitem", { name: "Khám phá nhà hàng" })
  ).toHaveCount(0)
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
  await page.getByRole("button", { name: "Thử đăng xuất lại" }).click()
  await expect(field("email")).toBeVisible()
  await expect(page).toHaveURL("/auth/login")
  expect(Boolean(await refreshCookie())).toBe(false)
  await page.goto(profilePath)
  await expect(page).toHaveURL("/auth/login")

  await page.getByRole("link", { name: "Quên mật khẩu?" }).click()
  await expect(page).toHaveURL("/auth/forgot-password")
  const recovery = page
    .locator("form")
    .filter({ has: page.getByRole("heading", { name: "Quên mật khẩu?" }) })
  await recovery.getByRole("textbox", { name: "Email" }).fill(email)
  const sent = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.url().endsWith("/auths/forgot-password")
  )
  await submit("Gửi mã khôi phục")
  expect((await sent).status()).toBe(202)
  await expect(page).toHaveURL("/auth/reset-password/verify")
  await field("otp").fill(
    await deliveredOtp(request, email, "Reset your password")
  )
  await submit("Xác nhận mã")
  await expect(page).toHaveURL("/auth/reset-password")
  await field("new_password").fill(resetPassword)
  await field("confirm_password").fill(resetPassword)
  await checkCooldown("auths/reset-password", "Đặt lại mật khẩu")
  await submit("Đặt lại mật khẩu")
  await expect(page).toHaveURL("/auth/login")
  await login(resetPassword)
  await expect(accountMenu).toBeVisible()
  await page.goto(profilePath)
  await expect(field("full_name")).toHaveValue("Nguyễn Minh Anh")
  await expect(field("phone")).toHaveValue("")
})
