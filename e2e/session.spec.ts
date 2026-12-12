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

function deferred() {
  let release!: () => void
  const wait = new Promise<void>((resolve) => {
    release = resolve
  })
  return { wait, release }
}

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
    if (attempts === 5)
      return route.fulfill({
        status: 429,
        headers: {
          "Retry-After": "2",
          "Access-Control-Expose-Headers": "Retry-After",
        },
      })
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
  await expect(page.getByRole("button", { name: /Thử lại sau/ })).toBeDisabled()
  await retry.click()
  await expect(page).toHaveURL("/auth/login")
  expect(attempts).toBe(6)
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
  const gate = deferred()
  await page.route(
    mePath,
    async (route) => {
      await gate.wait
      await route.fulfill(expired)
    },
    { times: 1 }
  )
  const oldRead = readProfiles(page, 1)
  await delayed
  await page.getByRole("button", { name: "Mở menu tài khoản" }).click()
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
  await login(bob, "Bình")
  gate.release()
  expect(await oldRead).toEqual(["rejected"])
  expect(reads).toBe(5)
  expect(refreshes).toBe(1)
  await expect(name).toHaveValue("Bình")
})

// Start a real reset and keep the request in flight while another account signs in.
test("a late password reset cannot erase a newer login cookie", async ({
  page,
  request,
}) => {
  const first = await createAccount(request, "An")
  const second = await createAccount(request, "Bình")
  const field = (name: string) => page.locator(`input[name="${name}"]`)
  const submit = (name: string) =>
    page.locator("form").getByRole("button", { name, exact: true }).click()
  await page.goto("/auth/forgot-password")
  await field("email").fill(first.email)
  await submit("Gửi mã khôi phục")
  await field("otp").fill(
    await deliveredOtp(request, first.email, "Reset your password")
  )
  await submit("Xác nhận mã")
  const secret = randomUUID()
  await field("new_password").fill(secret)
  await field("confirm_password").fill(secret)

  const reset = "**/auths/reset-password"
  const started = page.waitForRequest(reset)
  const completed = page.waitForResponse(reset)
  const gate = deferred()
  await page.route(
    reset,
    async (route) => {
      await gate.wait
      await route.continue()
    },
    { times: 1 }
  )
  await submit("Đặt lại mật khẩu")
  await started
  const order: string[] = []
  page.on("response", (r) => {
    if (r.url().endsWith("/auths/reset-password")) order.push("reset")
  })
  page.on("request", (r) => {
    if (r.url().endsWith("/auths/login")) order.push("login")
  })
  try {
    await page.getByRole("link", { name: "Đăng nhập", exact: true }).click()
    await field("email").fill(second.email)
    await field("password").fill(second.password)
    await submit("Đăng nhập")
    await expect(page.locator("form button[type=submit]")).toBeDisabled()
  } finally {
    gate.release()
  }
  expect((await completed).status()).toBe(200)
  await expect(field("full_name")).toHaveValue("Bình")
  expect(order).toEqual(["reset", "login"])
  await page.reload()
  await expect(field("full_name")).toHaveValue("Bình")
  const cookie = (await page.context().cookies()).find(
    (c) => c.httpOnly && c.path === "/auths"
  )
  expect(cookie?.sameSite).toBe("Lax")
  const lifetime = (cookie?.expires ?? 0) - Date.now() / 1000
  expect(lifetime).toBeGreaterThan(23 * 3600)
  expect(lifetime).toBeLessThanOrEqual(24 * 3600 + 5)

  await test.step("keep the public menu mounted during bootstrap", async () => {
    await page.goto("/")
    await expect(
      page.locator("main a[href='/settings/manage/restaurants']").first()
    ).toBeVisible()
    await expect(
      page.locator("a[href='/public/restaurants'],a[href='/auth/register']")
    ).toHaveCount(0)

    // A missing slug is deterministic, does not require a restaurant fixture
    // and still exercises the public loader before the private session resolves.
    const path = "/public/restaurants/f1-missing-restaurant/menu"
    let loads = 0
    page.on("request", (req) => {
      if (req.resourceType() === "xhr" && new URL(req.url()).pathname === path)
        loads++
    })
    const restored = page.waitForResponse(refreshPath)
    const gate = deferred()
    await page.route(
      refreshPath,
      async (route) => {
        await gate.wait
        await route.continue()
      },
      { times: 1 }
    )
    await page.goto(path)
    try {
      await expect(page.getByRole("alert")).toBeVisible()
      expect(loads).toBe(1)
    } finally {
      gate.release()
    }
    expect((await restored).status()).toBe(200)
    await expect
      .poll(() =>
        page.evaluate(async (path) => {
          const { useSessionStore } = await import(path)
          return useSessionStore.getState().status
        }, "/src/stores/session-store.ts")
      )
      .toBe("authenticated")
    await expect(page.getByRole("alert")).toBeVisible()
    expect(loads).toBe(1)
  })
})
