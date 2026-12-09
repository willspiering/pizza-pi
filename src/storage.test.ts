import { beforeEach, expect, test } from "vitest"
import { FIRST_DRAFT, fromOld, loadBuilds, loadDraft, saveBuilds, saveDraft } from "./storage"

class Memory implements Storage {
  m = new Map<string, string>()
  get length() {
    return this.m.size
  }
  clear() {
    this.m.clear()
  }
  getItem(k: string) {
    return this.m.get(k) ?? null
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.m.delete(k)
  }
  setItem(k: string, v: string) {
    this.m.set(k, v)
  }
}

let store: Memory
beforeEach(() => {
  store = new Memory()
})

test("first visit starts from the old app's defaults, with no price", () => {
  expect(loadDraft(store)).toEqual(FIRST_DRAFT)
})

test("remembers the last inputs, empty ones too", () => {
  saveDraft({ size: 14, price: 11.5, count: 2, slices: null }, store)
  expect(loadDraft(store)).toEqual({ size: 14, price: 11.5, count: 2, slices: null })
})

test("bad JSON falls back to the defaults", () => {
  store.setItem("pizza-pi:last", "{nope")
  expect(loadDraft(store)).toEqual(FIRST_DRAFT)
})

test("saved builds round-trip", () => {
  const b = { id: "a", name: "Game night", size: 18, price: 16, count: 1, slices: 8 }
  saveBuilds([b], store)
  expect(loadBuilds(store)).toEqual([b])
})

test("builds from the original app carry over and keep the old key as it was", () => {
  const old = [
    { id: "x1", size: 18, unitPrice: 16, numberOfPizzas: 1, slices: 6, areaOfPizza: 254.34, pricePerSqIn: 0.06 },
    { id: "x2", size: 12, unitPrice: 10, numberOfPizzas: 2, slices: 8 },
    { id: "x3", size: 12, unitPrice: 0, numberOfPizzas: 0, slices: 8 },
  ]
  store.setItem("PizzaList", JSON.stringify(old))
  expect(loadBuilds(store)).toEqual([
    { id: "x1", name: "18-inch", size: 18, price: 16, count: 1, slices: 6 },
    { id: "x2", name: "2 × 12-inch", size: 12, price: 10, count: 2, slices: 8 },
  ])
  expect(store.getItem("PizzaList")).toBe(JSON.stringify(old))
  expect(JSON.parse(store.getItem("pizza-pi:builds")!).builds).toHaveLength(2)
})

test("once the new list exists, the old one is not read again", () => {
  saveBuilds([], store)
  store.setItem("PizzaList", JSON.stringify([{ id: "x", size: 10, unitPrice: 8, numberOfPizzas: 1, slices: 6 }]))
  expect(loadBuilds(store)).toEqual([])
})

test("fromOld ignores junk", () => {
  expect(fromOld("nope")).toEqual([])
  expect(fromOld([null, 3, { size: "18" }])).toEqual([])
})
