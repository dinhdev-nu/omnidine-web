import {
  expect,
  test,
  type APIRequestContext,
  type APIResponse,
  type Locator,
  type Page,
} from "@playwright/test"

// Commit on the actual API, then drop only the response on its way to the browser.
export async function loseWrite(
  page: Page,
  url: string,
  trigger: Locator,
  status: number
) {
  let saved: APIResponse | undefined
  await page.route(
    url,
    async (route) => {
      saved = await route.fetch()
      await route.abort()
    },
    { times: 1 }
  )
  const failed = page.waitForEvent(
    "requestfailed",
    (req) => req.url() === url && req.method() === "POST"
  )
  await trigger.click()
  await failed
  if (!saved) throw new Error("The write was not sent")
  expect(saved.status()).toBe(status)
  return (await saved.json()).data
}

export async function exerciseOrderChanges(
  page: Page,
  request: APIRequestContext,
  headers: Record<string, string>,
  order: string,
  extra: string
) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true })
  const field = (name: string) =>
    page.getByRole("dialog").locator('[name="' + name + '"]')
  const read = async () => {
    const result = await request.get(order, { headers })
    expect(result.status()).toBe(200)
    return (await result.json()).data
  }
  const pending = await read()
  expect(pending).toMatchObject({
    source: "qr",
    status: "pending",
    items: [{ quantity: 1, notes: "Ít cay" }],
  })
  const first = order + "/items/" + pending.items[0].id
  let version: number = pending.version
  async function submit(
    label: string,
    url: string,
    data: object,
    method = "PATCH"
  ) {
    const written = page.waitForResponse(
      (res) => res.url() === url && res.request().method() === method
    )
    await button(label).click()
    const result = await written
    expect(result.status()).toBe(200)
    expect(result.request().postDataJSON()).toEqual({
      expected_version: version,
      ...data,
    })
    const { data: updated } = await result.json()
    expect(updated.version).toBe(version + 1)
    version = updated.version
    return updated
  }

  await test.step("confirm with the current version and edit a pending item", async () => {
    const accepted = await submit("Xác nhận đơn", order + "/status", {
      status: "confirmed",
    })
    expect(accepted.status).toBe("confirmed")
    await button("Sửa món Cơm gà").click()
    await field("quantity").fill("2")
    const changed = await submit("Lưu thay đổi", first, { quantity: 2 })
    expect(changed.items[0]).toMatchObject({ notes: "Ít cay", quantity: 2 })
    expect(changed.total_amount).toBe(90000)
  })

  await test.step("reconcile an append once, then cancel only the added line", async () => {
    let appends = 0
    const items = order + "/items"
    page.on("request", (req) => {
      if (req.url() === items && req.method() === "POST") appends++
    })
    await button("Thêm món").click()
    await field("menu_item_id").selectOption(extra)
    const added = await loseWrite(page, items, button("Thêm vào đơn"), 200)
    expect(added.version).toBe(version + 1)
    version = added.version
    await expect(page.getByText(/Chưa xác nhận/).first()).toBeVisible()
    await button("Đã đối chiếu").click()
    const current = await read()
    expect(current.items).toHaveLength(2)
    expect(current.total_amount).toBe(140000)
    expect(appends).toBe(1)
    await button("Hủy món Cơm sườn").click()
    await field("reason").fill("Đổi món")
    const changed = await submit(
      "Xác nhận",
      items + "/" + current.items[1].id,
      { cancel_reason: "Đổi món" },
      "DELETE"
    )
    expect(changed.total_amount).toBe(90000)
    expect(changed.items[1].status).toBe("cancelled")
  })

  await test.step("apply an owner discount and surface a concurrent update", async () => {
    await button("Giảm giá").click()
    await field("discount_type").selectOption("fixed")
    await field("discount_value").fill("10000")
    await field("reason").fill("Khách quen")
    const reduced = await submit("Áp dụng", order + "/discount", {
      type: "fixed",
      value: 10000,
      reason: "Khách quen",
    })
    expect(reduced.total_amount).toBe(80000)

    // Change the same order after the browser has submitted its old version.
    const progress = first + "/status"
    await page.route(
      progress,
      async (route) => {
        const raced = await request.patch(first, {
          headers,
          data: { expected_version: version, notes: "Không ớt" },
        })
        expect(raced.status()).toBe(200)
        await route.continue()
      },
      { times: 1 }
    )
    const stale = page.waitForResponse(progress)
    await button("Bắt đầu chế biến Cơm gà").click()
    const response = await stale
    expect(response.status()).toBe(409)
    expect((await response.json()).details.reason).toBe("STALE_VERSION")
    await expect(page.getByText(/Đơn đã thay đổi/).first()).toBeVisible()
    const current = await read()
    expect(current.items[0]).toMatchObject({
      status: "pending",
      notes: "Không ớt",
    })
    version = current.version
  })

  await test.step("advance exactly one step at a time and protect served items", async () => {
    for (const [label, status] of [
      ["Bắt đầu chế biến", "preparing"],
      ["Hoàn tất chế biến", "ready"],
      ["Đã phục vụ", "served"],
    ]) {
      const updated = await submit(label + " Cơm gà", first + "/status", {
        status,
      })
      expect(updated.items[0].status).toBe(status)
    }
    await expect(button("Hủy đơn")).toHaveCount(0)
    await expect(button("Sửa món Cơm gà")).toHaveCount(0)
  })
}
