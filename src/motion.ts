// One requestAnimationFrame loop for everything that moves. It stops when nothing does.

const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined
export const reduced = () => query?.matches ?? false

type Tick = (dt: number) => boolean
const ticks = new Set<Tick>()
let raf = 0
let last = 0

function frame(ts: number) {
  const dt = Math.min(0.05, last ? (ts - last) / 1000 : 1 / 60)
  last = ts
  let moving = false
  for (const t of ticks) if (t(dt)) moving = true
  raf = moving ? requestAnimationFrame(frame) : 0
  if (!moving) last = 0
}

export function onFrame(t: Tick) {
  ticks.add(t)
  return () => void ticks.delete(t)
}

export function kick() {
  if (!raf) raf = requestAnimationFrame(frame)
}

/** A value that chases its target with a bit of bounce. Reduced motion jumps straight there. */
export class Spring {
  vel = 0
  constructor(
    public v: number,
    public target = v,
    private k = 260,
    private c = 13,
  ) {}
  step(dt: number) {
    if (reduced()) {
      this.v = this.target
      this.vel = 0
      return false
    }
    this.vel += (-this.k * (this.v - this.target) - this.c * this.vel) * dt
    this.v += this.vel * dt
    if (Math.abs(this.v - this.target) < 0.002 && Math.abs(this.vel) < 0.01) {
      this.v = this.target
      this.vel = 0
      return false
    }
    return true
  }
  snap() {
    this.v = this.target
    this.vel = 0
  }
}

export const easeOut = (x: number) => 1 - (1 - x) ** 3

/** Goes past 1 and settles back, for a pop. */
export function backOut(x: number, s = 2.2) {
  return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2
}
