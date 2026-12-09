import AxeBuilder from "@axe-core/playwright"
import { type Page, expect, test } from "@playwright/test"

const size = (p: Page) => p.getByRole("textbox", { name: "Size", exact: true })
const price = (p: Page) => p.getByRole("textbox", { name: /^Price/ })
const results = (p: Page) => p.getByRole("group", { name: "Results" })

async function put(_: Page, field: ReturnType<typeof size>, v: number | string) {
  await field.fill(String(v))
  await field.press("Enter")
}

test.beforeEach(async ({ page }) => {
  await page.goto("./")
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test("a missing price says so and points to the field", async ({ page }) => {
  const add = page.getByRole("button", { name: "Add a price" })
  await expect(add).toBeVisible()
  await expect(page.getByText("NaN")).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled()
  await add.click()
  await expect(price(page)).toBeFocused()
})

test("works out an 18-inch pizza for $16", async ({ page }) => {
  await put(page, price(page), 16)
  await page.getByRole("radio", { name: "8" }).click()
  const r = results(page)
  await expect(r.getByText("$0.063")).toBeVisible()
  await expect(r.getByText("$2.00")).toBeVisible()
  await expect(r.getByText("$16.00", { exact: true })).toBeVisible()
  await expect(page.getByRole("img", { name: "One 18-inch pizza, 8 slices" })).toBeVisible()
})

test("Enter in a number field doesn't save", async ({ page }) => {
  await put(page, price(page), 16)
  await put(page, size(page), 14)
  await expect(page.getByText("Save your pizza builds here")).toBeVisible()
})

test("save, mark the best deal, edit, remove and undo", async ({ page }) => {
  await put(page, price(page), 16)
  await page.getByLabel("Name").fill("Large")
  await page.getByRole("button", { name: "Save" }).click()

  await put(page, size(page), 12)
  await put(page, price(page), 10)
  await page.getByRole("button", { name: "One more pizza" }).click()
  await page.getByRole("button", { name: "Save" }).click()

  const saved = page.getByRole("region", { name: /Saved pizzas/ })
  const rows = saved.getByRole("listitem")
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText("Large")
  await expect(rows.first()).toContainText("Best deal")
  await expect(rows.nth(1)).toContainText("2 × 12-inch")
  await expect(rows.nth(1)).toContainText("+41% per sq in")

  await saved.getByRole("button", { name: "Edit Large" }).click()
  await expect(size(page)).toHaveValue("18")
  await put(page, price(page), 30)
  await page.getByRole("button", { name: "Update" }).click()
  await expect(rows.first()).toContainText("2 × 12-inch")
  await expect(rows.first()).toContainText("Best deal")

  await saved.getByRole("button", { name: "Remove Large" }).click()
  await expect(rows).toHaveCount(1)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(rows).toHaveCount(2)
})

test("remembers the last inputs and the saved list after a reload", async ({ page }) => {
  await put(page, size(page), 14)
  await put(page, price(page), 12.5)
  await page.getByRole("button", { name: "Save" }).click()
  await page.reload()
  await expect(size(page)).toHaveValue("14")
  await expect(price(page)).toHaveValue("$12.50")
  await expect(page.getByRole("region", { name: /Saved pizzas/ }).getByRole("listitem")).toHaveCount(1)
})

test("carries over the original app's saved list", async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem("pizza-pi:builds")
    localStorage.setItem(
      "PizzaList",
      JSON.stringify([{ id: "a", size: 16, unitPrice: 14, numberOfPizzas: 1, slices: 8, pricePerSqIn: 0.07 }]),
    )
  })
  await page.reload()
  await expect(page.getByRole("region", { name: /Saved pizzas/ })).toContainText("16-inch")
})

test("no axe violations, empty and filled", async ({ page }) => {
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([])
  }
  await check()
  await put(page, price(page), 16)
  await page.getByRole("button", { name: "Save" }).click()
  await check()
})

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" })
  test("shows the final pizza right away", async ({ page }) => {
    await put(page, size(page), 10)
    await page.getByRole("radio", { name: "4" }).click()
    await expect(page.getByRole("img", { name: "One 10-inch pizza, 4 slices" })).toBeVisible()
    await expect(page.getByText("10″")).toBeVisible({ timeout: 100 })
  })
})

test.describe("focus", () => {
  test.use({ viewport: { width: 390, height: 480 } })

  test("every focused control stays clear of the sticky pizza and results bar", async ({ page }) => {
    await put(page, price(page), 16)
    await page.getByLabel("Name").fill("Large")
    await page.getByRole("button", { name: "Save" }).click()
    await page.evaluate(() => {
      ;(document.activeElement as HTMLElement | null)?.blur()
      window.scrollTo(0, 0)
    })
    const seen: string[] = []
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press("Tab")
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        const stuck = [...document.querySelectorAll('[aria-label="Your pizza"], [aria-label="Results"]')]
        if (!el || el === document.body || stuck.some((s) => s.contains(el))) return null
        const b = el.getBoundingClientRect()
        const name = el.getAttribute("aria-label") || el.textContent?.trim() || el.id
        const points = [
          [b.left + b.width / 2, b.top + b.height / 2],
          [b.left + 2, b.top + 2],
          [b.right - 2, b.top + 2],
          [b.left + 2, b.bottom - 2],
          [b.right - 2, b.bottom - 2],
        ]
        const covered = points.some(([x, y]) => {
          const hit = document.elementFromPoint(x, y)
          return !hit || stuck.some((s) => s.contains(hit))
        })
        return { name, covered, inView: b.top >= 0 && b.bottom <= innerHeight }
      })
      if (!r) continue
      seen.push(r.name)
      expect(r, `focused ${r.name}`).toMatchObject({ covered: false, inView: true })
    }
    expect(seen.length).toBeGreaterThan(6)
  })

  test("Edit moves focus to the form without opening the keyboard", async ({ page }) => {
    await put(page, price(page), 16)
    await page.getByLabel("Name").fill("Large")
    await page.getByRole("button", { name: "Save" }).click()
    await page.getByRole("button", { name: "Edit Large" }).click()
    const note = page.getByText("Editing “Large”")
    await expect(note).toBeFocused()
    await expect(page.getByRole("textbox")).not.toHaveCount(0)
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("INPUT")
    await page.keyboard.press("Tab")
    await expect(size(page)).toBeFocused()
  })

  test("Remove keeps focus in the list", async ({ page }) => {
    for (const [s, p] of [
      [18, 16],
      [12, 14],
    ]) {
      await put(page, size(page), s)
      await put(page, price(page), p)
      await page.getByRole("button", { name: "Save" }).click()
    }
    await page.getByRole("button", { name: "Remove 18-inch" }).click()
    await expect(page.getByRole("button", { name: "Edit 12-inch" })).toBeFocused()
    await page.getByRole("button", { name: "Remove 12-inch" }).click()
    await expect(page.getByRole("heading", { name: /Saved pizzas/ })).toBeFocused()
  })
})

test("on a phone, every control is at least 44px to tap", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone rule")
  await page.evaluate(() =>
    localStorage.setItem(
      "pizza-pi:builds",
      JSON.stringify({ v: 1, builds: [{ id: "a", name: "Large", size: 18, price: 16, count: 1, slices: 8 }] }),
    ),
  )
  await page.reload()
  await page.getByRole("button", { name: "Remove Large" }).click()
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible()
  const small: string[] = []
  for (const role of ["button", "radio", "textbox", "link"] as const) {
    for (const el of await page.getByRole(role).all()) {
      const box = await el.boundingBox()
      if (box && (box.width < 44 || box.height < 44))
        small.push(`${role} "${await el.getAttribute("aria-label") ?? await el.textContent()}" ${box.width}×${box.height}`)
    }
  }
  expect(small).toEqual([])
})

test("an old saved pizza over the limits says what the limit is", async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem("pizza-pi:builds")
    localStorage.setItem(
      "PizzaList",
      JSON.stringify([{ id: "big", size: 40, unitPrice: 30, numberOfPizzas: 1, slices: 8 }]),
    )
  })
  await page.reload()
  await page.getByRole("button", { name: "Edit 40-inch" }).click()
  await expect(page.getByText("Sizes go up to 36 inches").first()).toBeVisible()
  await expect(page.getByText("Add a size")).toHaveCount(0)
})

for (const width of [320, 360, 390]) {
  test(`a two-digit pizza count and a $1,500.00 total fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const pizzas = page.getByRole("textbox", { name: "Pizzas" })
    await put(page, pizzas, 12)
    await expect(pizzas).toHaveValue("12")
    const fits = await pizzas.evaluate((el: HTMLInputElement) => el.scrollWidth <= el.clientWidth && el.clientWidth >= 40)
    expect(fits).toBe(true)
    await put(page, price(page), 125)
    const bar = results(page)
    const total = bar.getByText("$1,500.00")
    await expect(total).toBeVisible()
    const box = (await total.boundingBox())!
    const barBox = (await bar.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(barBox.x)
    expect(box.x + box.width).toBeLessThanOrEqual(barBox.x + barBox.width)
    expect(await total.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  })
}

test("typed prices keep their cents", async ({ page }) => {
  for (const [typed, shown, perSqIn, perSlice] of [
    ["24.99", "$24.99", "$0.098", "$4.17"],
    ["16.25", "$16.25", "$0.064", "$2.71"],
  ]) {
    await put(page, price(page), typed)
    await expect(price(page)).toHaveValue(shown)
    const r = results(page)
    await expect(r.getByText(perSqIn)).toBeVisible()
    await expect(r.getByText(perSlice)).toBeVisible()
  }
})
