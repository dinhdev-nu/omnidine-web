import { expect, test } from "@playwright/test"
import { apiLogin, holdNext } from "../helpers"

test("TC-FE-06 · poll only active resources, pause and back off after failures", async ({
  page,
  context,
}) => {
  test.setTimeout(35_000)
  const password = process.env.E2E_SEED_PASSWORD
  if (!password) throw new Error("Missing E2E_SEED_PASSWORD")
  await apiLogin(page.request, { email: "owner-b@omnidine.test", password })
  const tables = /\/tables\?/
  const orders = /\/orders\?/
  const reads = { init: 0, tables: 0, orders: 0, other: 0 }
  page.on("request", (request) => {
    const url = request.url()
    if (!url.includes("/restaurants/")) return
    if (url.endsWith("/pos/init")) reads.init++
    else if (tables.test(url)) reads.tables++
    else if (orders.test(url)) reads.orders++
    else reads.other++
  })

  await page.clock.install()
  const initial = page.waitForResponse(orders, { timeout: 10_000 })
  await page.goto("/pos/demo-b1")
  expect((await initial).ok()).toBe(true)
  await expect(
    page.getByRole("searchbox", { name: "Tìm món theo tên" })
  ).toBeVisible()

  // Pause only after the lazy POS screen and its first reads are ready.
  await page.clock.pauseAt(await page.evaluate<number>("Date.now() + 250"))
  // Hold the table request while the order counter continues independently.
  const slow = await holdNext(page, "**/tables?*")
  const firstPoll = page.waitForResponse(orders, { timeout: 5000 })
  await page.clock.fastForward(5000)
  await (await firstPoll).finished()
  await slow.sent
  expect(reads.orders).toBe(2)
  await page.clock.fastForward(10_000)
  await expect.poll(() => reads.orders).toBe(3)
  expect(reads).toEqual({ init: 1, tables: 1, orders: 3, other: 0 })
  const delayed = page.waitForResponse(tables)
  slow.release()
  expect((await delayed).ok()).toBe(true)

  const visibility = (hidden: boolean) =>
    page.evaluate(
      `Object.defineProperty(document, "hidden", { configurable: true, value: ${hidden} }); document.dispatchEvent(new Event("visibilitychange"))`
    )
  await visibility(true)
  await page.clock.fastForward(15_000)
  await context.setOffline(true)
  await visibility(false)
  await page.clock.fastForward(15_000)
  expect(reads).toEqual({ init: 1, tables: 1, orders: 3, other: 0 })

  // Reconnect refreshes the full snapshot immediately. Failed reads retry
  // after 10, 20 and then at most 30 seconds, even on a long outage.
  await page.route(orders, (route) => route.fulfill({ status: 503 }), {
    times: 3,
  })
  const warning = page.getByRole("link", { name: "Chưa cập nhật được đơn QR" })
  await context.setOffline(false)
  await expect(warning).toBeVisible()
  await expect.poll(() => reads.init).toBe(2)
  for (const [index, seconds] of [10, 20, 30].entries()) {
    await page.clock.fastForward((seconds - 1) * 1000)
    expect(reads.orders).toBe(4 + index)
    const next = page.waitForResponse(orders, { timeout: 5000 })
    await page.clock.fastForward(1000)
    const response = await next
    expect(response.status()).toBe(index === 2 ? 200 : 503)
    await response.finished()
  }
  await expect(warning).toHaveCount(0)
  expect(reads.init).toBe(2)
  expect(reads.other).toBe(0)
})
