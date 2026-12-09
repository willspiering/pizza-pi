import { expect, test } from "vitest"
import { fits, sauceOf, shown, slicesUnder, toppings } from "./toppings"

test("a bigger pizza shows more toppings, and keeps the ones a smaller one had", () => {
  let before = new Set<number>()
  let pepperoni = 0
  for (let size = 4; size <= 36; size++) {
    const now = shown(size)
    const ids = new Set(now.map((t) => t.i))
    for (const i of before) expect(ids.has(i)).toBe(true)
    const p = now.filter((t) => t.kind === "pepperoni").length
    expect(p).toBeGreaterThanOrEqual(pepperoni)
    before = ids
    pepperoni = p
  }
  expect(shown(18).filter((t) => t.kind === "pepperoni").length).toBeGreaterThan(
    shown(10).filter((t) => t.kind === "pepperoni").length,
  )
})

test("even a small pizza gets a pepperoni", () => {
  expect(shown(6).some((t) => t.kind === "pepperoni")).toBe(true)
})

test("toppings stay on the sauce", () => {
  for (const t of shown(14)) expect(t.d + t.r).toBeLessThan(sauceOf(14))
})

test("the layout is the same every time", () => {
  const a = toppings()
  expect(a.length).toBeGreaterThan(300)
  expect(a.every((t, i) => t.i === i)).toBe(true)
  expect(fits(a[0], 36)).toBe(true)
})

test("each topping lands on the slices it lies across", () => {
  const all = toppings()
  for (const n of [1, 4, 6, 8, 12]) {
    for (const t of all.slice(0, 80)) {
      const under = slicesUnder(t, n)
      expect(under.length).toBeGreaterThan(0)
      const own = Math.floor(t.angle / ((Math.PI * 2) / n)) % n
      expect(under).toContain(own)
    }
  }
})
