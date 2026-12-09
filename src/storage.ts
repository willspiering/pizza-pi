// Everything stays in this browser's localStorage.
import { type Draft, type Order, defaultName } from "./math"

export type Build = Order & { id: string; name: string }

const LAST = "pizza-pi:last"
const BUILDS = "pizza-pi:builds"
/** The original app's list. Read once, never written. */
const OLD = "PizzaList"

export const FIRST_DRAFT: Draft = { size: 18, price: null, count: 1, slices: 6 }

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null)

function read(key: string, store: Storage): unknown {
  try {
    const raw = store.getItem(key)
    return raw == null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

function write(key: string, value: unknown, store: Storage) {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be full or switched off; the app still works for this visit.
  }
}

export function loadDraft(store: Storage = localStorage): Draft {
  const v = read(LAST, store) as Partial<Record<keyof Draft, unknown>> | undefined
  if (!v || typeof v !== "object") return { ...FIRST_DRAFT }
  return { size: num(v.size), price: num(v.price), count: num(v.count), slices: num(v.slices) }
}

export const saveDraft = (d: Draft, store: Storage = localStorage) => write(LAST, d, store)

function valid(b: Partial<Build>): b is Build {
  return (
    typeof b.id === "string" &&
    typeof b.name === "string" &&
    [b.size, b.price, b.count, b.slices].every((n) => typeof n === "number" && Number.isFinite(n) && n > 0)
  )
}

type OldBuild = { id?: unknown; size?: unknown; unitPrice?: unknown; numberOfPizzas?: unknown; slices?: unknown }

/** Builds saved by the original app, renamed to the new shape. */
export function fromOld(list: unknown): Build[] {
  if (!Array.isArray(list)) return []
  const out: Build[] = []
  for (const [i, o] of (list as OldBuild[]).entries()) {
    const size = num(o?.size)
    const price = num(o?.unitPrice)
    const count = num(o?.numberOfPizzas)
    const slices = num(o?.slices)
    const b = {
      id: typeof o?.id === "string" ? o.id : `old-${i}`,
      name: size && count ? defaultName({ size, count }) : "",
      size,
      price,
      count,
      slices,
    }
    if (valid(b as Partial<Build>)) out.push(b as Build)
  }
  return out
}

export function loadBuilds(store: Storage = localStorage): Build[] {
  const v = read(BUILDS, store) as { v?: number; builds?: unknown } | undefined
  if (v && v.v === 1 && Array.isArray(v.builds)) return (v.builds as Partial<Build>[]).filter(valid)
  const old = fromOld(read(OLD, store))
  if (old.length) saveBuilds(old, store)
  return old
}

export const saveBuilds = (builds: Build[], store: Storage = localStorage) =>
  write(BUILDS, { v: 1, builds }, store)
