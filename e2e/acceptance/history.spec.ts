import { randomUUID } from "node:crypto"
import { expect, test, type APIResponse } from "@playwright/test"
import { api, apiLogin, createAccount } from "../helpers"
import { businessDate } from "../report-flow"
import { inviteStaff, setupSales } from "../sales-fixture"

async function read(response: Promise<APIResponse>, status = 200) {
  const result = await response
  expect(result.status(), result.url()).toBe(status)
  return (await result.json()).data
}

test("E2E-06 · keep order and receipt history isolated through cancellation, edits and archive", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000)
  const owner = await createAccount(request, "Lê Hà")
  const member = await createAccount(request, "Đào An")
  const headers = await apiLogin(page.request, owner)
  const staff = await apiLogin(request, member)
  const sale = await setupSales(request, headers)
  const { restaurant, orders, item, extra, table, tables, patch, pos } = sale
  await inviteStaff(request, sale, member.email, staff)
  const other = await read(
    request.post(api + "/restaurants", {
      headers,
      data: {
        name: "Bếp Bình",
        slug: "binh-" + randomUUID().slice(0, 8),
        address: "33 Lê Lợi",
        city: "Huế",
      },
    }),
    201
  )
  const dashboard = "/dashboard/" + restaurant.split("/").at(-1)
  const workspaces = () =>
    read(request.get(api + "/users/me/restaurants", { headers: staff }))
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const link = (name: string) => page.getByRole("link", { name, exact: true })
  const field = (name: string) =>
    page.getByRole("dialog").locator('[name="' + name + '"]')
  const article = page.getByRole("article", { name: "Biên nhận thanh toán" })

  async function createOrder(...ids: string[]) {
    const { order } = await read(
      request.post(orders, {
        headers,
        data: {
          request_id: randomUUID(),
          order_type: "dine_in",
          table_id: table.id,
          items: ids.map((menu_item_id) => ({ menu_item_id, quantity: 1 })),
        },
      }),
      201
    )
    return order
  }

  const cancelledDate =
    await test.step("reject invalid discounts and the last line, then void the unpaid order", async () => {
      expect((await workspaces()).data).toMatchObject([
        { role: "staff", restaurant: { slug: sale.slug } },
      ])
      const order = await createOrder(item, extra)
      const url = orders + "/" + order.id
      const [first, second] = order.items
      const lines = url + "/items/"
      const edited = await read(
        request.patch(lines + first.id, {
          headers: staff,
          data: {
            expected_version: order.version,
            quantity: 2,
            notes: "Ít cay",
          },
        })
      )
      expect(edited.subtotal).toBe(140000)
      const discount = await read(
        request.patch(url + "/discount", {
          headers,
          data: {
            expected_version: edited.version,
            type: "fixed",
            value: 100000,
            reason: "Khách quen",
          },
        })
      )
      const remove = (id: string, version: number) =>
        request.delete(lines + id, {
          headers: staff,
          data: { expected_version: version, cancel_reason: "Đổi món" },
        })
      // Removing 50,000 would leave 90,000 against a fixed 100,000 discount.
      const rejected = await remove(second.id, discount.version)
      expect(rejected.status()).toBe(409)
      expect((await rejected.json()).details.reason).toBe("DISCOUNT_INVALID")
      expect(await read(request.get(url, { headers }))).toEqual(discount)
      const cleared = await read(
        request.patch(url + "/discount", {
          headers,
          data: {
            expected_version: discount.version,
            type: "none",
            value: 0,
            reason: "Điều chỉnh đơn",
          },
        })
      )
      const remaining = await read(remove(second.id, cleared.version))
      expect(remaining).toMatchObject({
        total_amount: 90000,
        items: [
          { quantity: 2, notes: "Ít cay" },
          { status: "cancelled", cancel_reason: "Đổi món" },
        ],
      })
      const last = await remove(first.id, remaining.version)
      expect(last.status()).toBe(409)
      expect((await last.json()).details.reason).toBe("LAST_ITEM")
      const denied = await request.patch(url + "/cancel", {
        headers: staff,
        data: {
          expected_version: remaining.version,
          cancel_reason: "Khách về",
        },
      })
      expect(denied.status()).toBe(403)

      await page.goto(pos + "/orders?orderId=" + order.id)
      await expect(button("Hủy đơn")).toBeVisible()
      await expect(button("Hủy món Cơm gà")).toHaveCount(0)
      await button("Hủy đơn").click()
      await field("reason").fill("Khách về")
      const cancelled = page.waitForResponse(
        (res) =>
          res.url() === url + "/cancel" && res.request().method() === "PATCH"
      )
      await button("Xác nhận").click()
      expect((await cancelled).status()).toBe(200)
      const closed = await read(request.get(url, { headers }))
      expect(closed).toMatchObject({
        status: "cancelled",
        payment_status: "unpaid",
        cancel_reason: "Khách về",
        total_amount: remaining.total_amount,
        items: remaining.items,
      })
      expect((await read(request.get(tables, { headers }))).data).toMatchObject(
        [{ id: table.id, status: "available", active_order_id: null }]
      )
      return businessDate(closed.cancelled_at)
    })

  const menuItem = restaurant + "/menu/items/" + item
  const diningTable = tables + "/" + table.id
  const payment =
    await test.step("reuse the freed table and round the discount, tax and fee separately", async () => {
      await patch(restaurant, { tax_rate: 0.08, service_charge_rate: 0.05 })
      await patch(menuItem, { base_price: 3015 })
      await patch(diningTable, { name: "Sân vườn" })
      const order = await createOrder(item)
      await page.goto(pos + "/orders?orderId=" + order.id)
      await button("Giảm giá").click()
      await field("discount_type").selectOption("percent")
      await field("discount_value").fill("10")
      await field("reason").fill("Khách quen")
      await button("Áp dụng").click()
      await expect(page.getByRole("dialog")).toHaveCount(0)
      for (const action of [
        "Bắt đầu chế biến",
        "Hoàn tất chế biến",
        "Đã phục vụ",
      ]) {
        await button(action + " Cơm gà").click()
      }
      await link("Thanh toán").click()
      await button("Đủ tiền").click()
      const paid = page.waitForResponse(
        (res) =>
          res.url() === orders + "/" + order.id + "/payments" &&
          res.request().method() === "POST"
      )
      await button("Xác nhận thu tiền").click()
      const result = await paid
      expect(result.status()).toBe(201)
      const { data } = await result.json()
      expect(data).toMatchObject({
        table: { id: table.id, status: "available", active_order_id: null },
        order: { status: "completed", payment_status: "paid" },
        payment: {
          amount: 3066,
          change_amount: 0,
          receipt: {
            subtotal: 3015,
            discount_amount: 302,
            tax_amount: 217,
            service_charge_amount: 136,
            total_amount: 3066,
            items: [{ item_name: "Cơm gà", unit_price: 3015 }],
            table: { table_number: "A1", name: "Sân vườn" },
            restaurant: { name: "Bếp An" },
            processed_by: { full_name: "Lê Hà" },
          },
        },
      })
      await expect(article).toContainText(data.payment.payment_number)
      for (const text of ["3.066 ₫", "Cơm gà", "Sân vườn", "Bếp An", "Lê Hà"]) {
        await expect(article).toContainText(text)
      }
      return data.payment
    })

  const receiptText = await article.innerText()
  const detail = restaurant + "/payments/" + payment.id
  await test.step("reload immutable receipt data and switch to a clean workspace", async () => {
    await patch(menuItem, { name: "Cơm rang", base_price: 40000 })
    await patch(restaurant, {
      name: "Bếp Đông",
      tax_rate: 0,
      service_charge_rate: 0,
    })
    await patch(diningTable, { name: "Trong nhà" })
    await patch(api + "/users/me", { full_name: "Lê Thu Hà" })
    await page.reload()
    await expect(article).toHaveText(receiptText, { useInnerText: true })
    expect((await read(request.get(detail, { headers }))).receipt).toEqual(
      payment.receipt
    )
    await link("Đổi nhà hàng").click()
    await page
      .getByRole("article", { name: other.name, exact: true })
      .getByRole("link", { name: "Mở POS", exact: true })
      .click()
    await expect(page).toHaveURL("/pos/" + other.slug)
    await expect(
      page.getByRole("heading", { name: "Giỏ hàng trống" })
    ).toBeVisible()
    await expect(page.getByText("Cơm rang", { exact: true })).toHaveCount(0)
    await expect(article).toHaveCount(0)
    expect(
      (
        await read(
          request.get(api + "/restaurants/" + other.id + "/payments", {
            headers,
          })
        )
      ).data
    ).toEqual([])
  })

  await test.step("archive the settled restaurant, revoke staff access and retain owner reporting", async () => {
    await page.goto(dashboard)
    await button("Lưu trữ nhà hàng").click()
    await button("Xác nhận lưu trữ").click()
    await expect(
      page.getByRole("heading", { name: "Nhà hàng đã lưu trữ" })
    ).toBeVisible()
    expect((await workspaces()).data).toEqual([])
    expect((await request.get(detail, { headers: staff })).status()).toBe(404)
    const date = businessDate(payment.processed_at)
    await link("Báo cáo ngày").click()
    await page.getByLabel(/^Ngày báo cáo/).fill(date)
    for (const [name, amount] of Object.entries({
      "Thực thu": "3.066 ₫",
      "Đơn đã thu": "1",
      "Giảm giá": "302 ₫",
      "Đơn đã hủy": String(Number(date === cancelledDate)),
    })) {
      const row = page
        .locator("dt")
        .filter({ hasText: new RegExp("^" + name + "$") })
        .locator("..")
      await expect(row.locator("dd")).toHaveText(amount)
    }
    await link("Xem giao dịch").click()
    await link("Xem biên nhận " + payment.payment_number).click()
    await expect(article).toHaveText(receiptText, { useInnerText: true })
    await expect(link("Mở POS")).toHaveCount(0)
  })
})
