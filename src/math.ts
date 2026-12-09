// The pizza math. Same formulas as the original app, with Math.PI in place of 3.14.

export type Order = {
  /** Diameter in inches. */
  size: number
  /** Price of one pizza. */
  price: number
  /** How many pizzas. */
  count: number
  /** Slices in each pizza. */
  slices: number
}

export type Totals = {
  /** Area of one pizza, in square inches. */
  area: number
  /** Area of every pizza together. */
  totalArea: number
  /** Price of every pizza together. */
  total: number
  /** Price per square inch. */
  perSqIn: number
  /** Price of one slice. */
  perSlice: number
}

export const areaOf = (diameter: number) => Math.PI * (diameter / 2) ** 2

export function totals({ size, price, count, slices }: Order): Totals {
  const area = areaOf(size)
  const totalArea = area * count
  const total = price * count
  return {
    area,
    totalArea,
    total,
    perSqIn: total / totalArea,
    perSlice: price / slices,
  }
}

export type Field = keyof Order
export type Draft = { [K in Field]: number | null }

/**
 * The number fields snap what's typed to the step, so the step is the finest value each takes:
 * any cent for a price, and whole inches, pizzas and slices.
 */
export const LIMITS: Record<Field, { min: number; max: number; step: number }> = {
  size: { min: 4, max: 36, step: 1 },
  price: { min: 0, max: 9999, step: 0.01 },
  count: { min: 1, max: 50, step: 1 },
  slices: { min: 1, max: 32, step: 1 },
}

export const MISSING: Record<Field, string> = {
  size: "Add a size",
  price: "Add a price",
  count: "How many pizzas?",
  slices: "How many slices?",
}

export const TOO_BIG: Record<Field, string> = {
  size: "Sizes go up to 36 inches",
  price: "Prices go up to $9,999",
  count: "Up to 50 pizzas",
  slices: "Up to 32 slices",
}

/** What to say about a field that keeps the numbers from adding up. */
export function problem(d: Draft, k: Field) {
  const v = d[k]
  return v != null && Number.isFinite(v) && v > LIMITS[k].max ? TOO_BIG[k] : MISSING[k]
}

const ORDER: Field[] = ["size", "price", "count", "slices"]

/** The first field that keeps the numbers from adding up, or null when they're all good. */
export function missing(d: Draft): Field | null {
  for (const k of ORDER) {
    const v = d[k]
    const { min, max } = LIMITS[k]
    if (v == null || !Number.isFinite(v) || v > max) return k
    // A free pizza has no price per inch to compare, so a price has to be above zero.
    if (k === "price" ? v <= 0 : v < min) return k
  }
  return null
}

export function complete(d: Draft): Order | null {
  return missing(d) ? null : (d as Order)
}

/** How much more per square inch than the best deal, as a whole percent. */
export function overBest(perSqIn: number, best: number) {
  return Math.round(((perSqIn - best) / best) * 100)
}

export const money = (v: number, digits = 2) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`

export function defaultName({ size, count }: Pick<Order, "size" | "count">) {
  return count === 1 ? `${size}-inch` : `${count} × ${size}-inch`
}
