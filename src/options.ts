// Review only: ?cuts= and ?head= pick between the options Will is choosing from.
import type { Cuts } from "./PizzaArt"

const q = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search)
const pick = <T extends string>(key: string, all: T[], fallback: T): T => {
  const v = q.get(key) as T | null
  return v && all.includes(v) ? v : fallback
}

export const CUTS: Cuts = pick<Cuts>("cuts", ["parted", "scored", "lifted"], "scored")
export const HEAD = pick("head", ["ink", "sign", "card"], "ink")
if (typeof document !== "undefined") document.documentElement.dataset.head = HEAD
