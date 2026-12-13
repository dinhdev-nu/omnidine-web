import { expect, test, type Page } from "@playwright/test"

export async function exerciseImageUpload(
  page: Page,
  resource: string,
  saved: Record<string, unknown>,
  field: "logo_url" | "image_url"
) {
  await test.step(
    "replace " + field + " without saving or losing the draft",
    async () => {
      const logo = field === "logo_url"
      const label = logo ? "Ảnh nhà hàng" : "Ảnh món ăn"
      const input = page.getByLabel(label, { exact: true })
      const current = page.getByAltText(label + " hiện tại")
      const save = page.getByRole("button", {
        name: logo ? "Lưu thay đổi" : "Cập nhật",
        exact: true,
      })
      const upload = page.getByRole("button", { name: "Tải ảnh lên" })
      const png = {
        name: "photo.png",
        mimeType: "image/png",
        buffer: await page.screenshot({
          clip: { x: 0, y: 0, width: 2, height: 2 },
        }),
      }

      // Exercise both outcomes without sending files to an external provider.
      const src = new URL("/" + field + ".png", page.url()).href
      await page.route(src, (route) =>
        route.fulfill({ contentType: png.mimeType, body: png.buffer })
      )
      let attempts = 0
      await page.route(resource + "/image", async (route) => {
        const request = route.request()
        expect(request.method()).toBe("POST")
        const form = await new Response(request.postDataBuffer(), {
          headers: { "Content-Type": request.headers()["content-type"] },
        }).formData()
        expect([...form.keys()]).toEqual(["file"])
        const file = form.get("file")
        if (!(file instanceof File)) throw new Error("Missing file")
        expect(file.type).toBe(png.mimeType)
        expect(Buffer.from(await file.arrayBuffer())).toEqual(png.buffer)
        attempts++
        if (attempts === 1)
          return route.fulfill({
            json: { success: true, data: { ...saved, [field]: src } },
          })
        await route.fulfill({
          status: 503,
          json: {
            success: false,
            details: { reason: "DEPENDENCY_UNAVAILABLE" },
          },
        })
      })

      if (logo) {
        await input.setInputFiles({
          ...png,
          buffer: Buffer.from("invalid image"),
        })
        await expect(page.getByText(/Chọn ảnh JPEG/)).toBeVisible()
        await input.setInputFiles({
          ...png,
          buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
        })
        await expect(page.getByText(/Ảnh quá lớn/)).toBeVisible()
        await expect(upload).toHaveCount(0)
      }
      await input.setInputFiles(png)
      await expect(upload).toBeEnabled()
      await expect(save).toBeDisabled()
      expect(attempts).toBe(0)
      await upload.click()
      await expect(current).toHaveAttribute("src", src)
      await expect(save).toBeEnabled()

      await input.setInputFiles(png)
      await upload.click()
      await expect(
        page.getByText(/Dịch vụ tải ảnh hiện không khả dụng/)
      ).toBeVisible()
      await expect(current).toHaveAttribute("src", src)
      await expect(save).toBeEnabled()
      // A failed upload is independent of the profile draft. Selecting a new
      // file clears the error and cancelling it must not issue another POST.
      const choose = page.getByRole("button", { name: "Đổi ảnh", exact: true })
      await choose.focus()
      await input.setInputFiles(png)
      await expect(upload).toBeFocused()
      await expect(
        page.getByText(/Dịch vụ tải ảnh hiện không khả dụng/)
      ).toHaveCount(0)
      await page.getByRole("button", { name: "Hủy chọn", exact: true }).click()
      await expect(choose).toBeFocused()
      await expect(save).toBeEnabled()
      expect(attempts).toBe(2)
    }
  )
}
