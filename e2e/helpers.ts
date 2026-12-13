import { randomUUID } from "node:crypto"
import {
  expect,
  type APIRequestContext,
  type Page,
  type Route,
} from "@playwright/test"
import { deliveredOtp } from "./mailpit"

export const api = "http://localhost:3002"
type Account = { email: string; password: string }

export async function createAccount(
  request: APIRequestContext,
  name: string
): Promise<Account> {
  const email = `test-${randomUUID()}@omnidine.test`
  const password = randomUUID()
  const registration = await request.post(`${api}/auths/register`, {
    data: { email, password, full_name: name },
  })
  expect(registration.status()).toBe(201)
  const otp = await deliveredOtp(request, email, "Verify your email")
  const verified = await request.post(`${api}/auths/verify-otp`, {
    data: { email, otp },
  })
  expect(verified.status()).toBe(200)
  return { email, password }
}

export async function apiLogin(request: APIRequestContext, account: Account) {
  const result = await request.post(`${api}/auths/login`, {
    headers: {
      Origin: "http://localhost:4028",
      "X-Requested-With": "OmniDine",
    },
    data: { ...account, remember_me: false },
  })
  expect(result.status()).toBe(200)
  const { data }: { data: { access_token: string } } = await result.json()
  return { Authorization: `Bearer ${data.access_token}` }
}

export async function login(page: Page, account: Account) {
  await page.locator('input[name="email"]').fill(account.email)
  await page.locator('input[name="password"]').fill(account.password)
  await page
    .locator("form")
    .getByRole("button", { name: "Đăng nhập", exact: true })
    .click()
}

export async function holdNext(page: Page, url: string) {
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

export const rateLimit = (seconds: number) => (route: Route) =>
  route.fulfill({
    status: 429,
    headers: {
      "Retry-After": String(seconds),
      "Access-Control-Expose-Headers": "Retry-After",
    },
    json: { details: { reason: "RATE_LIMITED" } },
  })
