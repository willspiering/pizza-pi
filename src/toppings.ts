// Where the toppings sit, in inches from the center. They're laid out once for the biggest
// pizza, and a pizza shows the ones that fit on its sauce, so a bigger pizza shows more of
// them and the ones in the middle never move.

export type Kind = "pepperoni" | "pepper" | "melt" | "brown"

export type Topping = {
  i: number
  kind: Kind
  x: number
  y: number
  /** Distance from the center. */
  d: number
  /** How far it reaches from its own center. */
  r: number
  /** Angle from the center, 0 at the top, clockwise. */
  angle: number
  rot: number
  /** Fixed random numbers for its details. */
  seed: [number, number, number, number]
}

export const MAX_RADIUS = 18.5

export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}

/** Crust width for a pizza of this diameter. */
export const crustOf = (size: number) => Math.min(1, size * 0.11)

/** Where the sauce ends. */
export const sauceOf = (size: number) => size / 2 - crustOf(size) * 0.8

export const fits = (t: Topping, size: number) => t.d + t.r <= sauceOf(size) - 0.12

function place(R: () => number) {
  const out: Topping[] = []
  // Every gap is under one cell, so only the 3 × 3 cells around a spot need checking.
  const CELL = 3.1
  const SIDE = 16
  const grid: Topping[][] = Array.from({ length: SIDE * SIDE }, () => [])
  const at = (x: number, y: number) => [Math.floor(x / CELL) + SIDE / 2, Math.floor(y / CELL) + SIDE / 2]
  const clear = (x: number, y: number, gap: Partial<Record<Kind, number>>) => {
    const [cx, cy] = at(x, y)
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cy - 1; j <= cy + 1; j++) {
        if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue
        for (const o of grid[i * SIDE + j]) {
          const g = gap[o.kind]
          if (g !== undefined && Math.hypot(o.x - x, o.y - y) <= g) return false
        }
      }
    return true
  }
  const add = (
    kind: Kind,
    tries: number,
    radius: () => number,
    gap: Partial<Record<Kind, number>>,
    first: [number, number][] = [],
  ) => {
    for (let n = 0; n < tries + first.length; n++) {
      const [a, d] = n < first.length ? first[n] : [R() * Math.PI * 2, Math.sqrt(R()) * MAX_RADIUS]
      const x = d * Math.sin(a)
      const y = -d * Math.cos(a)
      const ok = clear(x, y, gap)
      if (!ok) continue
      const t: Topping = {
        i: out.length,
        kind,
        x,
        y,
        d,
        r: radius(),
        angle: a,
        rot: R() * 360,
        seed: [R(), R(), R(), R()],
      }
      out.push(t)
      const [cx, cy] = at(x, y)
      grid[cx * SIDE + cy].push(t)
    }
  }
  add("brown", 1600, () => 0.28 + R() * 0.22, { brown: 1.9 })
  add("melt", 1600, () => 0.35 + R() * 0.45, { melt: 1.9, brown: 0.9 })
  // Two near the middle, so even a small pizza gets pepperoni.
  add("pepperoni", 5000, () => 0.86 + R() * 0.12, { pepperoni: 3.05 }, [
    [5.2, 0.25],
    [2.1, 3.0],
  ])
  add("pepper", 4000, () => 0.62, { pepperoni: 1.75, pepper: 2.9 })
  return out
}

let cache: Topping[] | undefined
/** Every topping, back to front: browned spots, melted cheese, pepperoni, green peppers. */
export function toppings() {
  return (cache ??= place(rng(11)))
}

/** The toppings a pizza of this size shows. */
export const shown = (size: number) => toppings().filter((t) => fits(t, size))

/** Which slices a topping lies across, when the pizza is cut into n. */
export function slicesUnder(t: Topping, n: number): number[] {
  if (n <= 1) return [0]
  if (t.d <= t.r) return Array.from({ length: n }, (_, k) => k)
  const half = Math.asin(t.r / t.d)
  const span = (Math.PI * 2) / n
  const from = Math.floor((t.angle - half) / span)
  const to = Math.floor((t.angle + half) / span)
  const out: number[] = []
  for (let k = from; k <= to; k++) out.push(((k % n) + n) % n)
  return [...new Set(out)]
}

/** A wobbly closed outline around the center, like sauce. */
const WOBBLE = (() => {
  const R = rng(5)
  return Array.from({ length: 24 }, () => R())
})()
export function saucePath(radius: number) {
  const n = WOBBLE.length
  const pts = WOBBLE.map((w, i) => {
    const a = (i / n) * Math.PI * 2
    const rr = radius * (1 - 0.035 + w * 0.05)
    return [rr * Math.cos(a), rr * Math.sin(a)] as const
  })
  let d = `M${pts[0][0].toFixed(3)} ${pts[0][1].toFixed(3)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(3)} ${c1[1].toFixed(3)} ${c2[0].toFixed(3)} ${c2[1].toFixed(3)} ${p2[0].toFixed(3)} ${p2[1].toFixed(3)}`
  }
  return d + "Z"
}
