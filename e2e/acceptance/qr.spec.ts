import {
  expect,
  test,
  type Locator,
  type Page,
  type Response,
} from "@playwright/test"
import { api, apiLogin, createAccount, holdNext } from "../helpers"
import { inviteStaff, setupSales } from "../sales-fixture"

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true })
}

// Both browsers submit the same snapshot. Hold the losing request until the
// other browser has committed to the real API so polling cannot mask the race.
async function compete(
  loser: Locator,
  url: string,
  winner: Locator,
  reason: string,
  winnerUrl = url
) {
  const gate = await holdNext(loser.page(), url)
  const conflict = loser.page().waitForResponse(url)
  let committed: Response
  try {
    await loser.click()
    await gate.sent
    const success = winner.page().waitForResponse(winnerUrl)
    await winner.click()
    committed = await success
  } finally {
    gate.release()
  }
  const stale = await conflict
  expect(stale.status()).toBe(409)
  expect((await stale.json()).details.reason).toBe(reason)
  return { committed, rejected: stale.request().postDataJSON() }
}

test("E2E-03 / E2E-04 · QR wins the table, staff confirms once and takes a manual transfer", async ({
  page: owner,
  browser,
  baseURL,
  request,
}) => {
  test.setTimeout(120_000)
  const headers = await apiLogin(
    owner.request,
    await createAccount(request, "Trần An")
  )
  const sale = await setupSales(request, headers)
  const { pos, orders, tables, table, extra } = sale
  const staff = await browser.newPage({
    baseURL,
    viewport: owner.viewportSize(),
  })
  const cashier = await createAccount(request, "Lê Mai")
  const staffHeaders = await apiLogin(staff.request, cashier)
  const member = await inviteStaff(request, sale, cashier.email, staffHeaders)
  const guest = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
  })
  const tableUrl = tables + "/" + table.id
  async function read(url: string) {
    const response = await request.get(url, { headers })
    expect(response.status()).toBe(200)
    return (await response.json()).data
  }

  const pending =
    await test.step("reject the competing POS order without an orphan or a second table claim", async () => {
      await owner.goto(pos)
      await button(owner, "Thêm Cơm gà vào giỏ hàng").click()
      await owner.locator('[name="pos-order-type"]').selectOption("dine_in")
      await owner.locator('[name="pos-order-table"]').selectOption(table.id)
      await guest.goto("/public/tables/" + table.qr_code)
      await button(guest, "Thêm Cơm gà vào giỏ hàng").click()
      await button(guest, "Mở giỏ hàng, 1 món").click()
      const { committed, rejected } = await compete(
        button(owner, "Tạo đơn hàng"),
        orders,
        button(guest, "Đặt món"),
        "TABLE_BUSY",
        api + "/public/orders"
      )
      expect(committed.status()).toBe(201)
      expect(rejected.table_id).toBe(table.id)
      const {
        data: { acknowledgment: ack },
      } = await committed.json()
      expect(ack).toMatchObject({
        status: "pending",
        total_amount: 45000,
        table: { table_number: "A1" },
      })
      await expect(
        guest.getByRole("heading", { name: "Đã gửi đơn" })
      ).toBeVisible()
      await expect(owner.getByText(/Bàn đang có đơn/)).toBeVisible()
      await expect(owner.locator('[name="pos-order-table"]')).toHaveValue("")
      await expect(owner.getByText(/Bàn đã chọn không còn trống/)).toBeVisible()
      const list = await read(orders)
      expect(list.pagination.total).toBe(1)
      expect(list.data[0]).toMatchObject({
        id: ack.id,
        table_id: table.id,
        source: "qr",
        status: "pending",
        created_by_user_id: null,
      })
      expect(await read(tableUrl)).toMatchObject({
        status: "occupied",
        active_order_id: ack.id,
      })
      return list.data[0]
    })

  const order = orders + "/" + pending.id
  await test.step("staff confirms the pending version and owner reconciles a stale confirmation", async () => {
    const details = pos + "/orders?orderId=" + pending.id
    await Promise.all([owner.goto(details), staff.goto(details)])
    const { committed, rejected } = await compete(
      button(owner, "Xác nhận đơn"),
      order + "/status",
      button(staff, "Xác nhận đơn"),
      "STALE_VERSION"
    )
    expect(committed.status()).toBe(200)
    expect(rejected.expected_version).toBe(pending.version)
    expect(committed.request().postDataJSON()).toEqual(rejected)
    expect((await committed.json()).data).toMatchObject({
      status: "confirmed",
      version: pending.version + 1,
    })
    await expect(owner.getByText(/Đơn đã thay đổi/)).toBeVisible()
    await expect(button(owner, "Xác nhận đơn")).toHaveCount(0)
    await expect(button(staff, "Giảm giá")).toHaveCount(0)
  })

  await test.step("staff adds a dish and serves both lines before checkout", async () => {
    await button(staff, "Thêm món").click()
    await staff
      .getByRole("dialog")
      .locator('[name="menu_item_id"]')
      .selectOption(extra)
    await button(staff, "Thêm vào đơn").click()
    for (const name of ["Cơm gà", "Cơm sườn"]) {
      for (const label of [
        "Bắt đầu chế biến",
        "Hoàn tất chế biến",
        "Đã phục vụ",
      ]) {
        await button(staff, label + " " + name).click()
      }
    }
    await staff.getByRole("link", { name: "Thanh toán", exact: true }).click()
  })

  await test.step("verify the staff receipt and the released table against the API", async () => {
    await staff.getByRole("radio", { name: "Chuyển khoản" }).check()
    await staff.locator('[name="reference_number"]').fill("CK-QR-001")
    await staff.locator('[name="confirmed_received"]').check()
    const paid = staff.waitForResponse(order + "/payments")
    await button(staff, "Xác nhận thu tiền").click()
    const result = await paid
    expect(result.status()).toBe(201)
    const { data } = await result.json()
    expect(data).toMatchObject({
      order: {
        id: pending.id,
        status: "completed",
        payment_status: "paid",
        confirmed_by_user_id: member.user_id,
      },
      payment: {
        amount: 95000,
        processed_by_user_id: member.user_id,
        method: "banking_transfer",
        reference_number: "CK-QR-001",
      },
      table: { id: table.id, status: "available", active_order_id: null },
    })
    const receipt = staff.getByRole("article", { name: "Biên nhận thanh toán" })
    for (const value of [
      data.payment.payment_number,
      pending.order_number,
      "Bàn A1",
      "Lê Mai",
      "Cơm gà",
      "Cơm sườn",
      "95.000",
      "CK-QR-001",
    ]) {
      await expect(receipt).toContainText(value)
    }
    expect(await read(tableUrl)).toMatchObject({
      status: "available",
      active_order_id: null,
    })
    await guest.reload()
    await expect(button(guest, "Thêm Cơm gà vào giỏ hàng")).toBeEnabled()
  })
  await guest.close()
  await staff.close()
})
