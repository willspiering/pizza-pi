import AxeBuilder from "@axe-core/playwright"
import { type Page, expect, test } from "@playwright/test"

const size = (p: Page) => p.getByRole("textbox", { name: "Size", exact: true })
const price = (p: Page) => p.getByRole("textbox", { name: /^Price/ })
const results = (p: Page) => p.getByRole("region", { name: "Pizza details" })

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
