import { expect, test } from "@playwright/test"
import { api, apiLogin, createAccount } from "../helpers"
import { setupMenu } from "../sales-fixture"

test("TC-MENU-04 and TC-FE-04: sell from a large catalog and group the public menu by category ID", async ({
  page,
  request,
}) => {
  const account = await createAccount(request, "Trần Ly")
  const headers = await apiLogin(page.request, account)
  const { restaurant, slug, item, extra, patch } = await setupMenu(
    request,
    headers
  )
  const items = restaurant + "/menu/items"
  const drinks = await request.post(restaurant + "/menu/categories", {
    headers,
    data: { name: "Đồ uống", sort_order: 1 },
  })
  expect(drinks.status()).toBe(201)
  const category = (await drinks.json()).data.id

  // Drinks come last in categories but first in items. Keep writes serial
  // because creation also updates the same category in a transaction.
  const names = Array.from({ length: 99 }, (_, i) => "Trà sen " + (i + 1))
  for (const [index, name] of names.entries()) {
    const created = await request.post(items, {
      headers,
      data: {
        category_id: category,
        name,
        base_price: 25000,
        sort_order: index + 1,
      },
    })
    expect(created.status()).toBe(201)
  }
  await patch(items + "/" + extra, { sort_order: 100 })
  await patch(items + "/" + item, { sort_order: 101 })
  await patch(restaurant + "/online-orders", { accepts_orders: true })
  await patch(restaurant + "/publish", { is_published: true })

  await test.step("TC-MENU-04: search for the 101st dish and add it to the cart", async () => {
    await page.goto("/pos/" + slug)
    const choices = page.getByRole("button", { name: /^Thêm .* vào giỏ hàng$/ })
    await expect(choices.nth(100)).toHaveAccessibleName(
      "Thêm Cơm gà vào giỏ hàng"
    )
    await page
      .getByRole("searchbox", { name: "Tìm món theo tên" })
      .fill("Cơm gà")
    await expect(choices).toHaveCount(1)
    await choices.click()
    await expect(page.getByLabel("Ghi chú cho Cơm gà")).toBeVisible()
  })

  await test.step("TC-FE-04: public categories filter by ID even when the lists have opposite order", async () => {
    await page.context().clearCookies()
    const path = "/public/restaurants/" + slug + "/menu"
    const response = page.waitForResponse(api + path)
    await page.goto(path)
    const { data } = await (await response).json()
    expect(data.categories[1]).toMatchObject({ id: category, name: "Đồ uống" })
    expect(data.items[0].category_id).toBe(category)
    const dishes = page.getByRole("article").getByRole("heading")
    await page.getByTitle("Món chính").click()
    await expect(dishes).toHaveText(["Cơm sườn", "Cơm gà"])
    await page.getByTitle("Đồ uống").click()
    await expect(dishes).toHaveText(names)
    await expect(
      page.getByRole("button", { name: /vào giỏ hàng$/ })
    ).toHaveCount(0)
  })
})
