import { randomUUID } from "node:crypto"
import { expect, type APIRequestContext } from "@playwright/test"
import { api } from "./helpers"

type Headers = Record<string, string>

export async function setupMenu(request: APIRequestContext, headers: Headers) {
  const slug = "ban-" + randomUUID().slice(0, 8)

  async function create(url: string, data: object): Promise<string> {
    const response = await request.post(url, { headers, data })
    expect(response.status()).toBe(201)
    return (await response.json()).data.id
  }

  const id = await create(api + "/restaurants", {
    name: "Bếp An",
    slug,
    address: "15 Lê Lợi",
    city: "Huế",
  })
  const restaurant = api + "/restaurants/" + id
  const category = await create(restaurant + "/menu/categories", {
    name: "Món chính",
  })
  const item = await create(restaurant + "/menu/items", {
    category_id: category,
    name: "Cơm gà",
    base_price: 45000,
  })
  // A second saleable item keeps ordering open when the chosen dish is disabled.
  const extra = await create(restaurant + "/menu/items", {
    category_id: category,
    name: "Cơm sườn",
    base_price: 50000,
  })
  async function patch(url: string, data: object) {
    const response = await request.patch(url, { headers, data })
    expect(response.status()).toBe(200)
  }

  const tables = restaurant + "/tables"
  return { restaurant, headers, patch, slug, item, extra, tables }
}

export async function setupSales(request: APIRequestContext, headers: Headers) {
  const menu = await setupMenu(request, headers)
  const created = await request.post(menu.tables, {
    headers: menu.headers,
    data: { table_number: "A1", capacity: 4 },
  })
  expect(created.status()).toBe(201)
  const { data: table } = await created.json()
  await menu.patch(menu.restaurant + "/publish", { is_published: true })
  await menu.patch(menu.restaurant + "/online-orders", { accepts_orders: true })
  return {
    ...menu,
    table,
    pos: "/pos/" + menu.slug,
    orders: menu.restaurant + "/orders",
  }
}

export async function inviteStaff(
  request: APIRequestContext,
  { restaurant, headers }: { restaurant: string; headers: Headers },
  email: string,
  staffHeaders: Headers
) {
  const invited = await request.post(restaurant + "/staff", {
    headers,
    data: { email },
  })
  expect(invited.status()).toBe(201)
  const { data: member } = await invited.json()
  const accepted = await request.post(
    api + "/users/me/invitations/" + member.id + "/respond",
    {
      headers: staffHeaders,
      data: { action: "accept", expected_version: member.version },
    }
  )
  expect(accepted.status()).toBe(200)
  return member
}
