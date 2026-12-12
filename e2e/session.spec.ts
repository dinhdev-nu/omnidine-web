import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import { deliveredOtp } from "./mailpit"

const profile = "/settings/account/profile"
const refreshPath = "**/auths/refresh-token"
const mePath = "**/users/me"
const expired = { status: 401, json: { success: false, errorCode: "AUTH_003" } }

test("bound refresh conflicts and let the user recover from a temporary outage", async ({
  page,
}) => {
  let attempts = 0
  await page.route(refreshPath, (route) => {
    attempts++
    if (attempts <= 3) {
      return route.fulfill({
        status: 409,
        json: {
          success: false,
          errorCode: "CONFLICT_001",
          details: { reason: "REFRESH_CONFLICT" },
        },
      })
    }
    if (attempts === 4) return route.fulfill({ status: 503 })
    return route.continue()
  })
  await page.goto(profile)
  const retry = page.getByRole("button", { name: "Thử lại", exact: true })
  await expect(retry).toBeVisible()
  expect(attempts).toBe(3)
  await retry.click()
  await expect.poll(() => attempts).toBe(4)
  await expect(retry).toBeVisible()
  await expect(page).toHaveURL(profile)
  await retry.click()
  await expect(page).toHaveURL("/auth/login")
  expect(attempts).toBe(5)
})

async function createAccount(request: APIRequestContext, name: string) {
  const email = `f1-${randomUUID()}@omnidine.test`
  const password = randomUUID()
  const auth = "http://localhost:3002/auths"
  const registration = await request.post(`${auth}/register`, {
    data: { email, password, full_name: name },
  })
  expect(registration.status()).toBe(201)
  const otp = await deliveredOtp(request, email, "Verify your email")
  const verified = await request.post(`${auth}/verify-otp`, {
    data: { email, otp },
  })
  expect(verified.status()).toBe(200)
  return { email, password }
}

// Exercise the actual Vite client in the current tab, without exposing tokens to the test.
function readProfiles(page: Page, count: number) {
  return page.evaluate(
    async ({ modulePath, count }) => {
      const { getMe } = await import(modulePath)
      const results = await Promise.allSettled(
        Array.from({ length: count }, () => getMe())
      )
      return results.map((result) => result.status)
    },
    { modulePath: "/src/features/account/account.api.ts", count }
  )
}

test("share one refresh and discard a late 401 after switching accounts", async ({
  page,
  request,
}) => {
  const alice = await createAccount(request, "An")
  const bob = await createAccount(request, "Bình")
  const name = page.locator('input[name="full_name"]')
  async function login(user: typeof alice, fullName: string) {
    await page.locator('input[name="email"]').fill(user.email)
    await page.locator('input[name="password"]').fill(user.password)
    await page
      .locator("form")
      .getByRole("button", { name: "Đăng nhập", exact: true })
      .click()
    await expect(name).toHaveValue(fullName)
  }
  await page.goto("/auth/login")
  await login(alice, "An")

  let reads = 0
  let refreshes = 0
  await page.route(mePath, (route) =>
    ++reads <= 2 ? route.fulfill(expired) : route.continue()
  )
  await page.route(refreshPath, async (route) => {
    refreshes++
    await expect.poll(() => reads).toBeGreaterThanOrEqual(2)
    await route.continue()
  })
  expect(await readProfiles(page, 2)).toEqual(["fulfilled", "fulfilled"])
  expect(reads).toBe(4)
  expect(refreshes).toBe(1)

  const delayed = page.waitForRequest(mePath)
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(
    mePath,
    async (route) => {
      await gate
      await route.fulfill(expired)
    },
    { times: 1 }
  )
  const oldRead = readProfiles(page, 1)
  await delayed
  await page.getByRole("button", { name: "Mở menu tài khoản" }).click()
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
  await login(bob, "Bình")
  release()
  expect(await oldRead).toEqual(["rejected"])
  expect(reads).toBe(5)
  expect(refreshes).toBe(1)
  await expect(name).toHaveValue("Bình")
})
