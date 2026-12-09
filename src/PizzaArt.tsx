// One pizza, drawn in inches around its center, cut into slices.
import { For, Show, createMemo, createUniqueId } from "solid-js"
import { backOut } from "./motion"
import { type Topping, crustOf, fits, saucePath, sauceOf, slicesUnder, toppings } from "./toppings"

const INK = "#2a1610"
const GROOVE = "#e09b1c"

/** How a cut pizza shows its slices. */
export type Cuts = "parted" | "scored" | "lifted"

type Props = {
  /** Diameter in inches. */
  size: number
  slices: number
  cuts?: Cuts
  /** How far the slices have come apart after a cut, 0 to 1. */
  part?: number
  /** How far the knife has run, 0 to 1. */
  knife?: number
  /** The knife's streak, 1 while it cuts, fading to 0. */
  streak?: number
  /** Thicker outlines for small drawings. */
  ink?: number
  /** How big each topping is drawn, 0 to about 1.1, while it pops in. Without it, toppings that fit are shown. */
  scale?: (t: Topping) => number
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
/** Dark bits on the crust, spread evenly however many show. */
const SPECKS = Array.from({ length: 140 }, (_, i) => ({
  a: (i * GOLDEN) % (Math.PI * 2),
  jitter: ((i * 7919) % 13) / 13,
}))

export function PizzaArt(props: Props) {
  const id = createUniqueId()
  const ink = () => props.ink ?? 1
  const r = () => props.size / 2
  const crust = () => crustOf(props.size)
  const scaleOf = (t: Topping) => (props.scale ? props.scale(t) : fits(t, props.size) ? 1 : 0)

  const wedges = createMemo(() => {
    const n = Math.max(1, Math.round(props.slices))
    const all = toppings()
    return Array.from({ length: n }, (_, k) => {
      const mid = ((k + 0.5) / n) * Math.PI * 2
      const a0 = (k / n) * Math.PI * 2
      const a1 = ((k + 1) / n) * Math.PI * 2
      const R = 40
      const large = a1 - a0 > Math.PI ? 1 : 0
      const p = (a: number) => `${(R * Math.sin(a)).toFixed(3)} ${(-R * Math.cos(a)).toFixed(3)}`
      return {
        k,
        n,
        dx: Math.sin(mid),
        dy: -Math.cos(mid),
        clip: n === 1 ? undefined : `M0 0L${p(a0)}A${R} ${R} 0 ${large} 1 ${p(a1)}Z`,
        tops: all.filter((t) => slicesUnder(t, n).includes(k)),
        from: a0,
        to: a1,
        lifted: n > 1 && k === Math.floor(0.375 * n) % n,
      }
    })
  })

  const cuts = () => props.cuts ?? "scored"
  const offset = (w: { lifted: boolean; n: number }) => {
    if (w.n === 1) return 0
    const p = backOut(props.part ?? 1)
    if (cuts() === "parted") return props.size * 0.022 * p
    if (cuts() === "lifted" && w.lifted) return (crust() + 0.55) * p
    return 0
  }
  /** A lifted slice and the gap it leaves get an outline; every other cut is a groove in the cheese. */
  const inked = (w: { k: number; n: number; lifted: boolean }, side: -1 | 1) => {
    if (cuts() !== "lifted" || (props.part ?? 1) < 0.05) return false
    const other = (((w.k + side) % w.n) + w.n) % w.n
    return w.lifted || other === Math.floor(0.375 * w.n) % w.n
  }
  const edge = (a: number) => `M0 0L${(r() * Math.sin(a)).toFixed(3)} ${(-r() * Math.cos(a)).toFixed(3)}`

  const specks = createMemo(() => SPECKS.slice(0, Math.round((Math.PI * props.size) / 0.9)))

  const knives = createMemo(() => {
    const n = Math.max(1, Math.round(props.slices))
    if (n === 1) return []
    return Array.from({ length: n }, (_, k) => (k / n) * Math.PI * 2)
  })

  return (
    <g class="pizza">
      <defs>
        <For each={wedges()}>
          {(w) => (
            <Show when={w.clip}>
              <clipPath id={`${id}-${w.n}-${w.k}`}>
                <path d={w.clip} />
              </clipPath>
            </Show>
          )}
        </For>
      </defs>
      <For each={wedges()}>
        {(w) => (
          <g transform={`translate(${(w.dx * offset(w)).toFixed(3)} ${(w.dy * offset(w)).toFixed(3)})`}>
            <g clip-path={w.clip ? `url(#${id}-${w.n}-${w.k})` : undefined}>
              <circle cx={0.35 * ink()} cy={0.45 * ink()} r={r() + 0.05} fill={INK} />
              <circle r={r()} fill="#f0a94c" stroke={INK} stroke-width={0.3 * ink()} />
              <circle r={r() - crust() * 0.45} fill="none" stroke="#f8c97a" stroke-width={crust() * 0.32} opacity="0.8" />
              <For each={specks().filter((s) => s.a >= w.from && s.a < w.to)}>
                {(s) => {
                  const rr = () => r() - crust() * (0.3 + s.jitter * 0.35)
                  return (
                    <ellipse
                      rx={0.2}
                      ry={0.09}
                      fill="#c77a2a"
                      transform={`translate(${(rr() * Math.sin(s.a)).toFixed(3)} ${(-rr() * Math.cos(s.a)).toFixed(3)}) rotate(${((s.a * 180) / Math.PI).toFixed(1)})`}
                    />
                  )
                }}
              </For>
              <path d={saucePath(sauceOf(props.size))} fill="#ffc93b" stroke={INK} stroke-width={0.26 * ink()} />
              <For each={w.tops.filter((t) => scaleOf(t) > 0)}>
                {(t) => (
                  <g
                    transform={`translate(${t.x.toFixed(3)} ${t.y.toFixed(3)}) rotate(${t.rot.toFixed(1)}) scale(${scaleOf(t).toFixed(3)})`}
                  >
                    <ToppingArt t={t} ink={ink()} />
                  </g>
                )}
              </For>
              <Show when={w.n > 1}>
                <For each={[w.from, w.to]}>
                  {(a, i) => (
                    <path
                      d={edge(a)}
                      fill="none"
                      stroke={inked(w, i() === 0 ? -1 : 1) ? INK : GROOVE}
                      stroke-width={(inked(w, i() === 0 ? -1 : 1) ? 0.34 : 0.14) * ink()}
                    />
                  )}
                </For>
              </Show>
            </g>
          </g>
        )}
      </For>
      <For each={(props.streak ?? 0) > 0 ? knives() : []}>
        {(a) => (
          <line
            class="knife"
            x1="0"
            y1="0"
            x2={((r() - 0.1) * Math.sin(a)).toFixed(3)}
            y2={(-(r() - 0.1) * Math.cos(a)).toFixed(3)}
            stroke="#fffaf0"
            stroke-width={0.2 * ink()}
            stroke-linecap="round"
            pathLength="1"
            stroke-dasharray="1 1"
            stroke-dashoffset={1 - (props.knife ?? 1)}
            opacity={props.streak ?? 0}
          />
        )}
      </For>
    </g>
  )
}

function ToppingArt(props: { t: Topping; ink: number }) {
  const t = props.t
  const [a, b, c, d] = t.seed
  switch (t.kind) {
    case "brown":
      return <ellipse rx={t.r} ry={t.r * (0.55 + a * 0.3)} fill="#f2a524" opacity="0.8" />
    case "melt":
      return <ellipse rx={t.r} ry={t.r * (0.6 + a * 0.35)} fill="#ffe27a" />
    case "pepperoni":
      return (
        <g>
          <circle r={t.r} fill="#d6392b" stroke={INK} stroke-width={0.22 * props.ink} />
          <circle r={t.r * 0.7} fill="none" stroke="#b52619" stroke-width="0.1" opacity="0.6" />
          <circle cx={(a - 0.5) * t.r} cy={(b - 0.5) * t.r} r={0.1} fill="#8f1b12" />
          <circle cx={(c - 0.5) * t.r} cy={(d - 0.5) * t.r * 0.8} r={0.08} fill="#8f1b12" />
          <circle cx={(b - 0.5) * t.r * 0.6} cy={(c - 0.2) * t.r * 0.7} r={0.09} fill="#8f1b12" />
          <path
            d={`M${-t.r * 0.55} ${-t.r * 0.2}A${t.r * 0.6} ${t.r * 0.6} 0 0 1 ${-t.r * 0.1} ${-t.r * 0.6}`}
            stroke="#fff3df"
            stroke-width="0.15"
            fill="none"
            stroke-linecap="round"
            opacity="0.85"
          />
        </g>
      )
    case "pepper":
      return (
        <g fill="none" stroke-linecap="round">
          <path d={`M${-t.r} 0A${t.r} ${t.r} 0 0 1 ${t.r} 0`} stroke={INK} stroke-width={0.38 * props.ink} />
          <path d={`M${-t.r} 0A${t.r} ${t.r} 0 0 1 ${t.r} 0`} stroke="#5bb04a" stroke-width={0.2} />
        </g>
      )
  }
}
