import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { api, apiLogin, createAccount, holdNext } from "./helpers"
import { exerciseImageUpload } from "./media-flow"

const workspace = "/settings/manage/restaurants"

test("recover a lost creation, configure independently and archive the correct restaurant", async ({
  request,
  page,
  browser,
  isMobile,
}) => {
  const owner = await createAccount(request, "Nguyễn An")
  const headers = await apiLogin(page.request, owner)
  const field = (name: string) => page.locator(`[name="${name}"]`)
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const link = (name: string) => page.getByRole("link", { name, exact: true })
  const slug = "bep-" + randomUUID().slice(0, 8)
  const profile = {
    name: "Bếp Quê",
    slug,
    address: "12 Nguyễn Huệ",
    city: "Huế",
  }

  const adminRequests: string[] = []
  page.on("request", (req) => {
    if (req.url().startsWith(api + "/admin/")) adminRequests.push(req.url())
  })
  await page.goto("/admin/users")
  await expect(page).toHaveURL(workspace)
  expect(adminRequests).toHaveLength(0)
  await link("Tạo nhà hàng").click()
  await expect(page).toHaveURL("/restaurants/new")
  await button("Tạo nhà hàng").click()
  await expect(field("name")).toBeFocused()

  let creates = 0
  let id = ""
  // Lose the response only after a genuine commit. A newer restaurant pushes
  // the first one onto page two of the owner lookup.
  await page.route(api + "/restaurants", async (route) => {
    creates++
    expect(route.request().postDataJSON()).toEqual({
      ...profile,
      phone: null,
      description: null,
    })
    const saved = await route.fetch()
    expect(saved.status()).toBe(201)
    id = (await saved.json()).data.id
    const other = await request.post(api + "/restaurants", {
      headers,
      data: { ...profile, slug: slug + "-hai", name: "Bếp Hai" },
    })
    expect(other.status()).toBe(201)
    await route.abort()
  })
  let failedRead = false
  const pages: number[] = []
  await page.route(/\/restaurants\?/, async (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.get("archived") !== "all") return route.continue()
    if (!failedRead) {
      failedRead = true
      return route.abort()
    }
    pages.push(Number(url.searchParams.get("page")))
    url.searchParams.set("limit", "1")
    await route.continue({ url: url.toString() })
  })
  for (const [key, value] of Object.entries(profile))
    await field(key).fill(value)
  await button("Tạo nhà hàng").click()
  await expect(button("Kiểm tra lại")).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL("/dashboard/" + id)
  await expect(field("name")).toHaveValue(profile.name)
  expect(pages).toEqual([1, 2])
  expect(creates).toBe(1)

  const resource = api + "/restaurants/" + id
  await button("Bật nhận đơn").click()
  await expect(page.getByRole("alert")).toContainText("Cần ít nhất một món")
  await expect(button("Bật nhận đơn")).toBeEnabled()
  await field("tax_rate").fill("8,5")
  await field("service_charge_rate").fill("2")
  await field("hours-1").selectOption("open")
  await field("open_time-1").fill("17:00")
  await field("close_time-1").fill("08:00")
  await expect(button("Lưu thay đổi")).toBeDisabled()
  await field("open_time-1").fill("07:00")

  async function save() {
    const saved = page.waitForResponse(
      (r) => r.url() === resource && r.request().method() === "PATCH"
    )
    await button("Lưu thay đổi").click()
    const result = await saved
    expect(result.status()).toBe(200)
    await expect(button("Lưu thay đổi")).toBeDisabled()
    return result.request().postDataJSON()
  }

  expect(await save()).toEqual({
    tax_rate: 0.085,
    service_charge_rate: 0.02,
    operating_hours: [
      { day: 1, is_closed: false, open_time: "07:00", close_time: "08:00" },
    ],
  })
  const restaurantRead = page.waitForResponse(resource)
  await page.reload()
  await expect(field("tax_rate")).toHaveValue("8,5")
  await field("tax_rate").fill("0")
  await button("Xóa giờ hoạt động").click()
  const restaurant = (await (await restaurantRead).json()).data
  await exerciseImageUpload(page, resource, restaurant, "logo_url")
  await expect(field("tax_rate")).toHaveValue("0")
  expect(await save()).toEqual({ tax_rate: 0, operating_hours: null })

  // Confirm an uncertain profile write through GET before clearing the draft.
  await field("description").fill("Món Huế")
  await page.route(
    resource,
    async (route) => {
      expect(route.request().method()).toBe("PATCH")
      const saved = await route.fetch()
      expect(saved.status()).toBe(200)
      await route.abort()
    },
    { times: 1 }
  )
  const reread = page.waitForResponse(
    (r) => r.url() === resource && r.request().method() === "GET"
  )
  await button("Lưu thay đổi").click()
  expect((await reread).status()).toBe(200)
  await expect(field("description")).toBeEnabled()
  await expect(field("description")).toHaveValue("Món Huế")
  await expect(page.getByRole("alert")).toHaveCount(0)

  let itemUrl = ""
  await test.step("create the first category and item from the owner's dashboard", async () => {
    await link("Quản lý thực đơn").click()
    await button("Thêm danh mục").click()
    const dialog = page.getByRole("dialog")
    await dialog.locator("#category-name").fill("Món chính")
    await dialog
      .getByRole("button", { name: "Thêm danh mục", exact: true })
      .click()
    await expect(dialog).toHaveCount(0)
    await button("Thêm món mới").first().click()
    await dialog.locator("#menu-item-name").fill("Bún bò")
    await expect(dialog.locator('input[type="file"]')).toHaveCount(0)
    await dialog.locator("#menu-item-price").fill("45100")
    await dialog
      .locator("#menu-item-category")
      .selectOption({ label: "Món chính" })
    const created = page.waitForResponse(
      (r) =>
        r.url() === resource + "/menu/items" && r.request().method() === "POST"
    )
    await dialog.getByRole("button", { name: "Thêm mới", exact: true }).click()
    const response = await created
    expect(response.status()).toBe(201)
    const item = (await response.json()).data
    itemUrl = resource + "/menu/items/" + item.id
    await expect(dialog).toHaveCount(0)
    await field("availabilityFilter").selectOption("available")
    await button("Chỉnh sửa món Bún bò").click()
    const description = dialog.locator("#menu-item-description")
    await description.fill("Mô tả chưa lưu")
    const setAvailable = (is_available: boolean) =>
      request.patch(itemUrl + "/availability", {
        headers,
        data: { is_available },
      })
    // A second device moves the dish while the original editor is open.
    const categories = resource + "/menu/categories"
    const createdCategory = await request.post(categories, {
      headers,
      data: { name: "Món trong ngày" },
    })
    expect(createdCategory.status()).toBe(201)
    const newCategory = (await createdCategory.json()).data.id
    const moveTo = (category_id: string) =>
      request.patch(itemUrl, { headers, data: { category_id } })
    expect((await moveTo(newCategory)).status()).toBe(200)
    const stopped = await setAvailable(false)
    expect(stopped.status()).toBe(200)
    await exerciseImageUpload(
      page,
      itemUrl,
      (await stopped.json()).data,
      "image_url"
    )
    await expect(dialog.locator("#menu-item-status")).toHaveValue("unavailable")
    await expect(dialog.locator("#menu-item-category")).toHaveValue(newCategory)
    await expect(description).toHaveValue("Mô tả chưa lưu")
    await button("Hủy").click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText("0 món", { exact: true })).toBeVisible()
    await expect(button("Kích hoạt món Bún bò")).toHaveCount(0)
    expect((await moveTo(item.category_id)).status()).toBe(200)
    const removed = await request.delete(categories + "/" + newCategory, {
      headers,
    })
    expect(removed.status()).toBe(200)
    expect((await setAvailable(true)).status()).toBe(200)
    await link("Cài đặt nhà hàng").click()
  })
  await field("tax_rate").fill("8,5")
  await field("service_charge_rate").fill("2,5")
  expect(await save()).toEqual({ tax_rate: 0.085, service_charge_rate: 0.025 })
  await button("Bật nhận đơn").click()
  await expect(button("Tắt nhận đơn")).toBeEnabled()
  await expect(button("Công khai thực đơn")).toBeVisible()
  await page.route(
    resource + "/publish",
    async (route) => {
      const saved = await route.fetch()
      expect(saved.status()).toBe(200)
      await route.abort()
    },
    { times: 1 }
  )
  await button("Công khai thực đơn").click()
  await expect(button("Ẩn thực đơn")).toBeEnabled()
  await expect(button("Tắt nhận đơn")).toBeEnabled()
  if (isMobile) {
    await link("Mở POS").click()
  } else {
    await test.step("keep a concurrent sale status and reopen POS during a menu write", async () => {
      await link("Quản lý thực đơn").click()
      await button("Chỉnh sửa món Bún bò").click()
      const dialog = page.getByRole("dialog")
      const availability = itemUrl + "/availability"
      const stopped = await request.patch(availability, {
        headers,
        data: { is_available: false },
      })
      expect(stopped.status()).toBe(200)
      await dialog.locator("#menu-item-description").fill("Bún bò\nHuế")
      const edited = page.waitForResponse(itemUrl)
      await dialog
        .getByRole("button", { name: "Cập nhật", exact: true })
        .click()
      const result = await edited
      expect(result.status()).toBe(200)
      expect(result.request().postDataJSON()).toEqual({
        description: "Bún bò\nHuế",
      })
      expect((await result.json()).data.is_available).toBe(false)

      const gate = await holdNext(page, availability)
      const enabled = page.waitForResponse(availability)
      try {
        await button("Kích hoạt món Bún bò").click()
        await gate.sent
        await link("Đổi nhà hàng").click()
        await page
          .getByRole("article", { name: profile.name, exact: true })
          .getByRole("link", { name: "Mở POS", exact: true })
          .click()
        await expect(page).toHaveURL("/pos/" + slug)
      } finally {
        gate.release()
      }
      expect((await enabled).status()).toBe(200)
    })
  }
  const add = button("Thêm Bún bò vào giỏ hàng")
  await add.click()
  const cartItem = isMobile
    ? button("Mở giỏ hàng, 1 món")
    : button("Tăng số lượng Bún bò")
  await expect(cartItem).toBeVisible()
  await test.step("preserve a cart on receiving changes and render BE rounding", async () => {
    if (isMobile) await cartItem.click()
    const cart = isMobile
      ? page.getByRole("dialog")
      : page.getByRole("complementary", { name: "Giỏ hàng" })
    await expect(cart).toContainText("VAT (8,5%)")
    await expect(cart).toContainText("Phí phục vụ (2,5%)")
    await expect(cart).toContainText(/50\.062\s*₫/)
    if (isMobile) await button("Đóng giỏ hàng").click()
    await button("Tắt nhận đơn").click()
    await expect(button("Bật nhận đơn")).toBeEnabled()
    await expect(add).toBeDisabled()
    await expect(cartItem).toBeVisible()
    await button("Bật nhận đơn").click()
    await expect(button("Tắt nhận đơn")).toBeEnabled()
    await expect(add).toBeEnabled()
    await expect(cartItem).toBeVisible()
  })
  if (isMobile) {
    await test.step("dismiss mobile dialogs at desktop width without leaving a modal overlay", async () => {
      for (const open of [button("Mở menu điều hướng"), cartItem]) {
        await open.click()
        await expect(page.getByRole("dialog")).toBeVisible()
        await page.setViewportSize({ width: 1366, height: 800 })
        await expect(page.getByRole("dialog")).toHaveCount(0)
        await add.click({ trial: true })
        await page.setViewportSize({ width: 390, height: 844 })
        await expect(cartItem).toBeVisible()
      }
    })
  }
  await page.route(
    api + "/restaurants/" + slug + "/pos/init",
    (route) => route.abort(),
    { times: 1 }
  )
  await page.context().setOffline(true)
  await page.context().setOffline(false)
  const interrupted = page.getByRole("alertdialog")
  await expect(interrupted).toContainText("Chưa thể cập nhật dữ liệu POS")
  await interrupted.getByRole("button", { name: "Thử lại" }).click()
  await expect(interrupted).toHaveCount(0)
  await expect(cartItem).toBeVisible()
  if (!isMobile) {
    await test.step("refresh only tables on idle and reconcile a POS selection on focus", async () => {
      const cart = page.getByRole("complementary", { name: "Giỏ hàng" })
      const note = page.getByLabel("Ghi chú cho Bún bò")
      await note.fill("Ít cay")
      const poll = await page.waitForResponse(
        (res) =>
          res.url().endsWith("/pos/init") ||
          res.url().startsWith(resource + "/tables?")
      )
      expect(poll.status()).toBe(200)
      expect(new URL(poll.url()).searchParams.get("is_active")).toBe("true")

      const update = async (url: string, data: object) => {
        const result = await request.patch(url, { headers, data })
        expect(result.status()).toBe(200)
        await page.evaluate("window.dispatchEvent(new Event('focus'))")
      }
      await update(itemUrl, { base_price: 55000 })
      await expect(cart).toContainText(/55\.000\s*₫/)
      await button("Tăng số lượng Bún bò").click()
      await expect(cart).toContainText(/110\.000\s*₫/)
      await expect(note).toHaveValue("Ít cay")
      await update(itemUrl + "/availability", { is_available: false })
      await expect(cart).toContainText("Món này đã ngừng bán.")
      await expect(cartItem).toBeDisabled()
      await expect(button("Giảm số lượng Bún bò")).toBeEnabled()
      await expect(button("Tạo đơn hàng")).toBeDisabled()
      await update(itemUrl + "/availability", { is_available: true })
      await expect(cartItem).toBeEnabled()
    })
  }
  await link("Cài đặt nhà hàng").click()
  await button("Tắt nhận đơn").click()
  await expect(button("Bật nhận đơn")).toBeEnabled()
  await expect(button("Ẩn thực đơn")).toBeEnabled()

  await page.route(/\/users\/me\/restaurants\?/, async (route) => {
    const url = new URL(route.request().url())
    url.searchParams.set("limit", "1")
    await route.continue({ url: url.toString() })
  })
  await field("name").fill("Bản nháp riêng")
  await link("Về danh sách nhà hàng").click()
  const first = page.getByRole("article", { name: profile.name, exact: true })
  await expect(first).toHaveCount(0)
  await link("Trang sau").click()
  const share = first.getByRole("button", { name: /Chia sẻ/ })
  await share.click()
  await expect(page.getByRole("dialog")).toBeVisible()
  const url = await page.getByLabel("Liên kết xem thực đơn").inputValue()
  expect(new URL(url).pathname).toBe("/public/restaurants/" + slug + "/menu")
  await page.keyboard.press("Escape")
  await expect(share).toBeFocused()
  const guest = await browser.newPage({ viewport: page.viewportSize() })
  const requests: string[] = []
  guest.on("request", (req) => {
    if (req.url().startsWith(api)) requests.push(req.url())
  })
  // Only public links with a restaurant slug are supported.
  await guest.goto(new URL("/public/restaurants", url).href)
  await expect(
    guest.getByRole("heading", { name: "Không tìm thấy trang" })
  ).toBeVisible()
  expect(
    requests.some((url) => url.split("?")[0] === api + "/public/restaurants")
  ).toBe(false)
  await guest.goto(url)
  await expect(guest.getByText("Ngừng nhận đơn", { exact: true })).toBeVisible()
  await expect(guest.getByRole("heading", { name: "Bún bò" })).toBeVisible()
  await guest.getByRole("searchbox").fill("cháo")
  await expect(guest.getByText("Không có món nào")).toBeVisible()
  await guest.getByRole("searchbox").fill("bun bo")
  await expect(guest.getByRole("heading", { name: "Bún bò" })).toBeVisible()
  await expect(
    guest.getByRole("button", { name: /Thêm .* vào giỏ|Mở giỏ hàng|Đặt món/ })
  ).toHaveCount(0)
  expect(requests.filter((url) => url.includes("/menu"))).toEqual([
    api + "/public/restaurants/" + slug + "/menu",
  ])
  expect(requests.some((url) => url.includes("/tables"))).toBe(false)
  await guest
    .getByRole("link", { name: "Mở trang chi tiết " + profile.name })
    .click()
  await expect(
    guest.getByRole("heading", { level: 1, name: profile.name })
  ).toBeVisible()
  await expect(guest.getByText("Chưa cập nhật giờ hoạt động.")).toBeVisible()
  await guest.getByRole("link", { name: "Xem thực đơn" }).click()
  await expect(guest.getByText("Ngừng nhận đơn", { exact: true })).toBeVisible()
  const response = await request.patch(resource + "/online-orders", {
    headers,
    data: { accepts_orders: true },
  })
  expect(response.status()).toBe(200)
  await guest.evaluate("window.dispatchEvent(new Event('focus'))")
  await expect(guest.getByText("Đang nhận đơn", { exact: true })).toBeVisible()
  const hidden = await request.patch(resource + "/publish", {
    headers,
    data: { is_published: false },
  })
  expect(hidden.status()).toBe(200)
  await guest.context().setOffline(true)
  await guest.context().setOffline(false)
  await expect(guest.getByRole("alert")).toContainText(
    "Không tìm thấy thực đơn"
  )
  await expect(guest.getByRole("heading", { name: "Bún bò" })).toHaveCount(0)
  await guest.close()
  await link("Trang trước").click()
  await page
    .getByRole("article", { name: "Bếp Hai" })
    .getByRole("link", { name: "Quản lý", exact: true })
    .click()
  await expect(field("name")).toHaveValue("Bếp Hai")
  await expect(field("service_charge_rate")).toHaveValue("0")
  await link("Về danh sách nhà hàng").click()
  await link("Trang sau").click()
  await first.getByRole("link", { name: "Quản lý", exact: true }).click()
  await expect(field("name")).toHaveValue(profile.name)
  if (!isMobile) {
    await link("Quản lý thực đơn").click()
    await test.step("queue a focus refresh and respect its rate limit across filters", async () => {
      await expect(button("Chỉnh sửa món Bún bò")).toBeEnabled()
      const items = resource + "/menu/items?*"
      const read = await holdNext(page, items)
      try {
        await page.evaluate("window.dispatchEvent(new Event('focus'))")
        await read.sent
        await page.route(
          items,
          (route) =>
            route.fulfill({
              status: 429,
              headers: {
                "Retry-After": "2",
                "Access-Control-Expose-Headers": "Retry-After",
              },
              json: {},
            }),
          { times: 1 }
        )
        await page.evaluate("window.dispatchEvent(new Event('focus'))")
      } finally {
        read.release()
      }
      await expect(
        page.getByRole("button", { name: /Thử lại sau/ })
      ).toBeDisabled()
      await expect(field("availabilityFilter")).toBeDisabled()
      await button("Thử lại").click()
      await expect(field("availabilityFilter")).toBeEnabled()
    })
    await test.step("protect a non-empty category and archive its item without deleting history", async () => {
      const dialog = page.getByRole("dialog")
      await button("Quản lý danh mục").click()
      await button("Ẩn danh mục Món chính").click()
      await button("Vẫn ẩn").click()
      await expect(button("Hiện danh mục Món chính")).toBeEnabled()
      await page.keyboard.press("Escape")
      await expect(
        page.getByText("Ẩn theo danh mục", { exact: true })
      ).toBeVisible()
      await button("Quản lý danh mục").click()
      await button("Hiện danh mục Món chính").click()
      await button("Xóa danh mục Món chính").click()
      const removal = page.waitForResponse(
        (r) =>
          r.url().startsWith(resource + "/menu/categories/") &&
          r.request().method() === "DELETE"
      )
      await button("Xóa").click()
      expect((await removal).status()).toBe(409)
      await expect(
        page.getByRole("alert").filter({ hasText: "Danh mục vẫn còn món" })
      ).toBeVisible()
      await button("Hủy").click()
      await expect(dialog).toHaveCount(1)
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)

      await button("Chỉnh sửa món Bún bò").click()
      const price = dialog.locator("#menu-item-price")
      await price.fill("0")
      await button("Cập nhật").click()
      await expect(price).toBeFocused()
      await price.fill("52000")
      const concurrent = await request.patch(itemUrl, {
        headers,
        data: { base_price: 60000 },
      })
      expect(concurrent.status()).toBe(200)
      await page.evaluate("window.dispatchEvent(new Event('focus'))")
      await expect(dialog.getByRole("alert")).toContainText(/60\.000/)
      await expect(price).toHaveValue("52000")
      await expect(button("Cập nhật")).toBeDisabled()
      await button("Giữ bản nháp").click()
      await expect(dialog.locator("#menu-item-description")).toHaveValue(
        "Bún bò\nHuế"
      )
      const saved = page.waitForResponse(itemUrl)
      await button("Cập nhật").click()
      const updated = await saved
      expect((await updated.json()).data.description).toBe("Bún bò\nHuế")
      expect(updated.request().postDataJSON()).toEqual({
        base_price: 52000,
      })
      await expect(dialog).toHaveCount(0)
      await button("Lưu trữ món Bún bò").click()
      const archived = page.waitForResponse(itemUrl)
      await button("Lưu trữ").click()
      expect((await archived).status()).toBe(200)
      await expect(dialog).toHaveCount(0)
      await expect(page.getByText("Bún bò", { exact: true })).toHaveCount(0)
      await page.locator('[name="availabilityFilter"]').selectOption("archived")
      await expect(
        page.getByText("Bún bò", { exact: true }).first()
      ).toBeVisible()
      await expect(button("Chỉnh sửa món Bún bò")).toHaveCount(0)
      await link("Cài đặt nhà hàng").click()
    })
  }
  await button("Lưu trữ nhà hàng").click()
  await button("Xác nhận lưu trữ").click()
  await expect(
    page.getByRole("heading", { name: "Nhà hàng đã lưu trữ" })
  ).toBeVisible()
  await link("Về danh sách nhà hàng").click()
  await expect(page).toHaveURL(workspace + "?view=archived")
  await expect(first.getByRole("link", { name: "Mở POS" })).toHaveCount(0)
  await first.getByRole("link", { name: "Xem chi tiết" }).click()
  await expect(field("name")).toBeDisabled()
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  await expect(button("Lưu thay đổi")).toHaveCount(0)
  await expect(link("Mở POS")).toHaveCount(0)
})
