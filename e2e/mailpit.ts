import { expect, type APIRequestContext } from "@playwright/test"

const inbox = "http://127.0.0.1:18026/api/v1"

export async function deliveredOtp(
  request: APIRequestContext,
  email: string,
  subject: string
) {
  let otp = ""
  await expect
    .poll(
      async () => {
        const search = await request.get(`${inbox}/search`, {
          params: { query: `to:${email}` },
          failOnStatusCode: true,
        })
        const { messages }: { messages: { ID: string; Subject: string }[] } =
          await search.json()
        const mail = messages.find((message) => message.Subject === subject)
        if (!mail) return false

        const response = await request.get(`${inbox}/message/${mail.ID}`, {
          failOnStatusCode: true,
        })
        const { HTML }: { HTML: string } = await response.json()
        otp = HTML.match(/\b\d{6}\b/)?.[0] ?? ""
        return Boolean(otp)
      },
      { timeout: 15_000, message: `Mailpit should receive "${subject}"` }
    )
    .toBe(true)
  return otp
}
