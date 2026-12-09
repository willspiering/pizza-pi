import { describe, expect, test } from "vitest"
import { LIMITS, areaOf, complete, defaultName, missing, money, overBest, problem, totals } from "./math"

describe("totals", () => {
  test("one 18-inch pizza for $16", () => {
    const t = totals({ size: 18, price: 16, count: 1, slices: 8 })
    expect(t.area).toBeCloseTo(254.469, 3)
    expect(t.totalArea).toBeCloseTo(254.469, 3)
    expect(t.total).toBe(16)
    expect(t.perSqIn).toBeCloseTo(0.06288, 5)
    expect(t.perSlice).toBe(2)
  })

  test("two 12-inch pizzas at $10 each", () => {
    const t = totals({ size: 12, price: 10, count: 2, slices: 6 })
    expect(t.totalArea).toBeCloseTo(226.195, 3)
    expect(t.total).toBe(20)
    expect(t.perSqIn).toBeCloseTo(0.08842, 5)
    expect(t.perSlice).toBeCloseTo(1.6667, 4)
  })

  test("matches the old app's formulas, apart from pi", () => {
    // Old app: area = 3.14 * r * r, perSqIn = (price * n) / (area * n), perSlice = price / slices.
    const old = (size: number, price: number, n: number, slices: number) => {
      const area = 3.14 * (size / 2) * (size / 2)
      return { perSqIn: (price * n) / (area * n), perSlice: price / slices, total: price * n }
    }
    for (const [size, price, n, slices] of [
      [18, 16, 1, 8],
      [12, 10, 2, 6],
      [10, 7.5, 3, 4],
      [30, 40, 1, 12],
    ]) {
      const now = totals({ size, price, count: n, slices })
      const was = old(size, price, n, slices)
      expect(now.perSlice).toBe(was.perSlice)
      expect(now.total).toBe(was.total)
      expect(now.perSqIn / was.perSqIn).toBeCloseTo(3.14 / Math.PI, 10)
    }
  })

  test("price per square inch doesn't depend on how many pizzas", () => {
    const one = totals({ size: 14, price: 12, count: 1, slices: 8 })
    const five = totals({ size: 14, price: 12, count: 5, slices: 8 })
    expect(five.perSqIn).toBeCloseTo(one.perSqIn, 12)
  })

  test("area grows with the square of the size", () => {
    expect(areaOf(20) / areaOf(10)).toBeCloseTo(4, 12)
  })
})

describe("missing", () => {
  const ok = { size: 18, price: 16, count: 1, slices: 8 }

  test("nothing missing", () => {
    expect(missing(ok)).toBeNull()
    expect(complete(ok)).toEqual(ok)
  })

  test("points at the first missing field", () => {
    expect(missing({ ...ok, price: null })).toBe("price")
    expect(missing({ ...ok, size: null, price: null })).toBe("size")
    expect(missing({ ...ok, slices: null })).toBe("slices")
    expect(complete({ ...ok, count: null })).toBeNull()
  })

  test("the old NaN and Infinity cases are caught", () => {
    expect(missing({ ...ok, count: 0 })).toBe("count")
    expect(missing({ ...ok, slices: 0 })).toBe("slices")
    expect(missing({ ...ok, size: -4 })).toBe("size")
    expect(missing({ ...ok, price: 0 })).toBe("price")
    expect(missing({ ...ok, price: Number.NaN })).toBe("price")
  })
})

test("overBest", () => {
  expect(overBest(0.088, 0.063)).toBe(40)
  expect(overBest(0.063, 0.063)).toBe(0)
})

test("money", () => {
  expect(money(16)).toBe("$16.00")
  expect(money(0.06288, 3)).toBe("$0.063")
  expect(money(1234.5)).toBe("$1,234.50")
})

test("defaultName", () => {
  expect(defaultName({ size: 18, count: 1 })).toBe("18-inch")
  expect(defaultName({ size: 12, count: 2 })).toBe("2 × 12-inch")
})

test("a value over the limit says so, instead of asking for one", () => {
  const d = { size: 40, price: 30, count: 1, slices: 48 }
  expect(missing(d)).toBe("size")
  expect(problem(d, "size")).toBe("Sizes go up to 36 inches")
  expect(problem(d, "slices")).toBe("Up to 32 slices")
  expect(problem({ ...d, price: null }, "price")).toBe("Add a price")
})

describe("prices keep their cents", () => {
  test("the price field steps by a cent, so a typed price is never rounded", () => {
    expect(LIMITS.price.step).toBe(0.01)
    for (const p of [24.99, 16.25, 9.99, 0.01]) expect(Math.abs(Math.round(p / 0.01) * 0.01 - p)).toBeLessThan(1e-9)
  })

  test("whole inches, pizzas and slices", () => {
    expect([LIMITS.size.step, LIMITS.count.step, LIMITS.slices.step]).toEqual([1, 1, 1])
  })

  test("$24.99 and $16.25 work out with the old formulas", () => {
    for (const price of [24.99, 16.25]) {
      const t = totals({ size: 18, price, count: 1, slices: 6 })
      expect(t.total).toBe(price)
      expect(t.perSlice).toBe(price / 6)
      expect(t.perSqIn).toBe(price / (Math.PI * 81))
    }
    expect(money(totals({ size: 18, price: 24.99, count: 1, slices: 6 }).perSqIn, 3)).toBe("$0.098")
    expect(money(totals({ size: 18, price: 16.25, count: 1, slices: 6 }).perSqIn, 3)).toBe("$0.064")
  })
})
