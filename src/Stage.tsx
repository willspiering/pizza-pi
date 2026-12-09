// The table: every pizza in the order, at its real size against a fixed ruler, so a 10-inch
// looks small next to an 18. Changing the size grows the pizza and its toppings pop on; changing
// the slices runs a knife through it and pulls the slices apart.
import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js"
import { PizzaArt } from "./PizzaArt"
import { Spring, backOut, easeOut, kick, onFrame, reduced } from "./motion"
import { type Topping, fits, toppings } from "./toppings"

/** The table never shows less than this many inches across. */
const TABLE = 22
export const MAX_DRAWN = 9
const CUT_MS = 480
const HEAL_MS = 140

type Pie = {
  key: number
  size: Spring
  appear: Spring
  x: Spring
  y: Spring
  alive: boolean
  /** Per topping: 0 hidden to 1 shown, and whether it's on its way in. */
  pop: Float32Array
  rising: Uint8Array
}

function layout(count: number, size: number) {
  const shown = Math.min(count, MAX_DRAWN)
  const cols = Math.ceil(Math.sqrt(shown))
  const rows = Math.ceil(shown / cols)
  const sp = size * 1.1
  const pos: [number, number][] = []
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / cols)
    const inRow = row === rows - 1 ? shown - row * cols : cols
    const col = i % cols
    pos.push([(col - (inRow - 1) / 2) * sp, (row - (rows - 1) / 2) * sp])
  }
  return { pos, w: cols * sp, h: rows * sp }
}

type Props = { size: number; count: number; slices: number; label: string }

export function Stage(props: Props) {
  const [tick, setTick] = createSignal(0)
  const [pies, setPies] = createSignal<Pie[]>([])
  const cam = new Spring(TABLE)
  const cut = { n: 1, t: 1, healing: false, target: 1 }
  let nextKey = 0
  const all = toppings()

  const newPie = (size: number, x: number, y: number, first: boolean): Pie => {
    const pie: Pie = {
      key: nextKey++,
      size: new Spring(first ? size : size * 0.6, size),
      appear: new Spring(first ? 1 : 0, 1),
      x: new Spring(x, x, 170, 26),
      y: new Spring(y, y, 170, 26),
      alive: true,
      pop: new Float32Array(all.length),
      rising: new Uint8Array(all.length),
    }
    if (first || reduced()) for (const t of all) pie.pop[t.i] = fits(t, size) ? 1 : 0
    return pie
  }

  const step = (dt: number) => {
    let moving = cam.step(dt)
    const still = reduced()
    let removed = false
    for (const p of pies()) {
      for (const s of [p.size, p.appear, p.x, p.y]) if (s.step(dt)) moving = true
      for (const t of all) {
        const on = fits(t, p.size.v) ? 1 : 0
        const v = p.pop[t.i]
        if (v === on) continue
        if (still) {
          p.pop[t.i] = on
          continue
        }
        p.rising[t.i] = on
        p.pop[t.i] = on ? Math.min(1, v + dt / 0.32) : Math.max(0, v - dt / 0.16)
        moving = true
      }
      if (!p.alive && p.appear.v < 0.02) removed = true
    }
    if (removed) setPies((ps) => ps.filter((p) => p.alive || p.appear.v >= 0.02))
    if (cut.healing) {
      cut.t = still ? 0 : Math.max(0, cut.t - (dt * 1000) / HEAL_MS)
      if (cut.t === 0) {
        cut.healing = false
        cut.n = cut.target
      }
      moving = true
    } else if (cut.t < 1) {
      cut.t = still ? 1 : Math.min(1, cut.t + (dt * 1000) / CUT_MS)
      moving = true
    }
    setTick((n) => n + 1)
    return moving
  }

  onSettled(() => onFrame(step))

  createEffect(
    () => [props.size, props.count, props.slices] as const,
    ([size, count, slices]) => {
      const lay = layout(count, size)
      // More rows need more headroom for the size label above the first one.
      const rows = Math.round(lay.h / (size * 1.1))
      cam.target = Math.max(TABLE, lay.w * 1.06, lay.h * 1.06 + size * (rows > 1 ? 0.32 : 0.14))
      const first = pies().length === 0
      const alive = pies().filter((p) => p.alive)
      const next = [...pies()]
      lay.pos.forEach(([x, y], i) => {
        let p = alive[i]
        if (!p) {
          p = newPie(size, x, y, first)
          next.push(p)
        }
        p.size.target = size
        p.x.target = x
        p.y.target = y
      })
      for (const p of alive.slice(lay.pos.length)) {
        p.alive = false
        p.appear.target = 0
      }
      if (first) cam.snap()
      if (slices !== cut.target) {
        cut.target = slices
        if (first || reduced()) Object.assign(cut, { n: slices, t: 1, healing: false })
        else if (cut.n === 1 && cut.t >= 1 && !cut.healing) Object.assign(cut, { n: slices, t: 0 })
        else cut.healing = true
      }
      setPies(next)
      kick()
    },
  )

  const view = () => (tick(), cam.v)
  const viewBox = () => {
    const v = view()
    return `${(-v / 2).toFixed(3)} ${(-v / 2).toFixed(3)} ${v.toFixed(3)} ${v.toFixed(3)}`
  }
  const ruler = createMemo(() => {
    const half = view() / 2
    const out: number[] = []
    for (let i = Math.ceil(-half); i <= Math.floor(half); i++) out.push(i)
    return out
  })
  const cutState = () => {
    tick()
    const knife = Math.min(1, cut.t / 0.55)
    const part = Math.max(0, Math.min(1, (cut.t - 0.35) / 0.65))
    return { n: cut.n, knife: easeOut(knife), part, streak: cut.n > 1 && cut.t < 1 ? 1 - part : 0 }
  }
  const lead = () => (tick(), pies().find((p) => p.alive))

  return (
    <div class="stage">
      <svg viewBox={viewBox()} role="img" aria-label={props.label} preserveAspectRatio="xMidYMid meet">
        <g class="ruler" aria-hidden="true">
          <For each={ruler()}>
            {(i) => {
              const y = () => view() / 2 - view() * 0.035
              const major = i % 6 === 0
              return <line x1={i} x2={i} y1={y()} y2={y() - view() * (major ? 0.022 : 0.01)} />
            }}
          </For>
        </g>
        <For each={pies()}>
          {(p) => {
            const size = () => (tick(), p.size.v)
            const scale = (t: Topping) => {
              tick()
              const v = p.pop[t.i]
              return p.rising[t.i] ? backOut(v) : v
            }
            return (
              <g
                transform={`translate(${(tick(), p.x.v).toFixed(3)} ${p.y.v.toFixed(3)}) scale(${Math.max(0, p.appear.v).toFixed(4)})`}
              >
                <PizzaArt
                  size={size()}
                  slices={cutState().n}
                  part={cutState().part}
                  knife={cutState().knife}
                  streak={cutState().streak}
                  scale={scale}
                />
              </g>
            )
          }}
        </For>
        <Show when={lead()}>
          {(p) => {
            const r = () => (tick(), p().size.v / 2)
            const y = () => p().y.v - r() - Math.max(0.6, view() * 0.03)
            const tickH = () => view() * 0.012
            return (
              <g class="dim" aria-hidden="true">
                <line x1={p().x.v - r()} x2={p().x.v + r()} y1={y()} y2={y()} />
                <line x1={p().x.v - r()} x2={p().x.v - r()} y1={y() - tickH()} y2={y() + tickH()} />
                <line x1={p().x.v + r()} x2={p().x.v + r()} y1={y() - tickH()} y2={y() + tickH()} />
                <text x={p().x.v} y={y() - view() * 0.02} font-size={String(view() * 0.05)} text-anchor="middle">
                  {Math.round(r() * 20) / 10}″
                </text>
              </g>
            )
          }}
        </Show>
      </svg>
      <Show when={props.count > MAX_DRAWN}>
        <span class="more">+{props.count - MAX_DRAWN} more</span>
      </Show>
    </div>
  )
}
