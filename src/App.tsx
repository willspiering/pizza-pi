import { Button } from "@ui-sdk/solid/button"
import { Field, FieldError, FieldLabel } from "@ui-sdk/solid/field"
import { Input, createInputController } from "@ui-sdk/solid/input"
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  createNumberInputController,
} from "@ui-sdk/solid/number-input"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from "@ui-sdk/solid/slider"
import { For, Show, createEffect, createMemo, createSignal, flush, lazy, onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Logo } from "./Logo"
import { PizzaArt } from "./PizzaArt"
import { Stage } from "./Stage"
import { installable, promptInstall } from "./install"
import {
  type Draft,
  type Field as Key,
  LIMITS,
  problem,
  complete,
  defaultName,
  missing,
  money,
  overBest,
  totals,
} from "./math"
import { type Build, loadBuilds, loadDraft, saveBuilds, saveDraft } from "./storage"

const SLICE_PICKS = ["4", "6", "8", "12"]

const Toasts = lazy(() => import("./Toasts").then((m) => ({ default: m.Toasts })))
type ToastOptions = Parameters<typeof import("./Toasts").toast>[1]

const Minus = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14" />
  </svg>
)
const Plus = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M12 5v14" />
  </svg>
)

export function App() {
  const first = loadDraft()
  const [size, setSize] = createSignal<number | null>(first.size)
  const [price, setPrice] = createSignal<number | null>(first.price)
  const [count, setCount] = createSignal<number | null>(first.count)
  const [slices, setSlices] = createSignal<number | null>(first.slices)
  const [name, setName] = createSignal("")
  const [builds, setBuilds] = createSignal<Build[]>(loadBuilds())
  const [editing, setEditing] = createSignal<string | null>(null)
  const [flash, setFlash] = createSignal<string | null>(null)

  const controllers = {
    size: createNumberInputController(),
    price: createNumberInputController(),
    count: createNumberInputController(),
    slices: createNumberInputController(),
  }
  const nameInput = createInputController()

  const [toasting, setToasting] = createSignal(false)
  const notify = (title: string, options?: ToastOptions) => {
    setToasting(true)
    void import("./Toasts").then((m) => m.toast(title, options))
  }

  // The pizza and the results bar stick to the screen on a phone. Their heights become the
  // page's scroll padding, so a focused field never scrolls in under them.
  let table: HTMLElement | undefined
  let bar: HTMLElement | undefined
  onSettled(() => {
    const root = document.documentElement
    const measure = () => {
      root.style.setProperty("--stuck-top", `${table?.offsetHeight ?? 0}px`)
      root.style.setProperty("--stuck-bottom", `${bar?.offsetHeight ?? 0}px`)
    }
    const ro = new ResizeObserver(measure)
    if (table) ro.observe(table)
    if (bar) ro.observe(bar)
    measure()
    return () => ro.disconnect()
  })

  const editButtons = new Map<string, HTMLButtonElement>()
  let savedHeading: HTMLHeadingElement | undefined
  let editingNote: HTMLParagraphElement | undefined
  const editingName = () => builds().find((b) => b.id === editing())?.name

  const draft = createMemo<Draft>(() => ({ size: size(), price: price(), count: count(), slices: slices() }))
  const gap = createMemo(() => missing(draft()))
  const order = createMemo(() => complete(draft()))
  const result = createMemo(() => {
    const o = order()
    return o ? totals(o) : null
  })

  createEffect(draft, (d) => saveDraft(d))
  createEffect(builds, (b) => saveBuilds(b))

  // The table keeps showing the last good value while a field is empty.
  const ok = (k: Key, v: number | null) => v != null && missing({ size: 18, price: 1, count: 1, slices: 1, [k]: v }) !== k
  const stageSize = createMemo<number>((prev) => (ok("size", size()) ? size()! : (prev ?? 18)))
  const stageCount = createMemo<number>((prev) => (ok("count", count()) ? count()! : (prev ?? 1)))
  const stageSlices = createMemo<number>((prev) => (ok("slices", slices()) ? slices()! : (prev ?? 1)))
  const caption = () => {
    const n = stageCount()
    const s = stageSlices()
    const pies = n === 1 ? `One ${stageSize()}-inch pizza` : `${n} ${stageSize()}-inch pizzas`
    return `${pies}, ${s} ${s === 1 ? "slice" : "slices"}${n === 1 ? "" : " each"}`
  }

  const ranked = createMemo(() => {
    const rows = builds()
      .map((b) => ({ b, t: totals(b) }))
      .sort((a, z) => a.t.perSqIn - z.t.perSqIn)
    return rows.map((row, i) => ({ ...row, best: i === 0, over: overBest(row.t.perSqIn, rows[0].t.perSqIn) }))
  })

  const pointTo = (k: Key) => {
    controllers[k].focus()
  }

  const save = () => {
    const o = order()
    if (!o) {
      const k = gap()
      if (k) pointTo(k)
      return
    }
    const id = editing() ?? crypto.randomUUID()
    const b: Build = { id, name: name().trim() || defaultName(o), ...o }
    setBuilds((list) => (list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? b : x)) : [...list, b]))
    notify(editing() ? `Updated ${b.name}` : `Saved ${b.name}`, { duration: 2200 })
    setEditing(null)
    setName("")
    setFlash(id)
  }

  const edit = (b: Build) => {
    setSize(b.size)
    setPrice(b.price)
    setCount(b.count)
    setSlices(b.slices)
    setName(b.name)
    setEditing(b.id)
    flush()
    // Focus the note, not a field: a field would open the keyboard on a phone.
    editingNote?.focus()
  }

  const cancel = () => {
    setEditing(null)
    setName("")
  }

  const remove = (b: Build) => {
    const at = builds().findIndex((x) => x.id === b.id)
    const order = ranked().map((row) => row.b.id)
    const i = order.indexOf(b.id)
    const next = order[i + 1] ?? order[i - 1]
    setBuilds((list) => list.filter((x) => x.id !== b.id))
    if (editing() === b.id) cancel()
    flush()
    // Focus would fall to the page with the row gone: keep it in the list.
    const target = next ? editButtons.get(next) : savedHeading
    target?.focus()
    notify(`Removed ${b.name}`, {
      duration: 6000,
      action: {
        label: "Undo",
        onAction: () =>
          setBuilds((list) => (list.some((x) => x.id === b.id) ? list : [...list.slice(0, at), b, ...list.slice(at)])),
      },
    })
  }

  const onSubmit: JSX.EventHandler<HTMLFormElement, SubmitEvent> = (e) => {
    e.preventDefault()
    save()
  }
  // Enter in a number field only commits the number. It saves from the name field or the button.
  const onKeyDown: JSX.EventHandler<HTMLFormElement, KeyboardEvent> = (e) => {
    const el = e.target as HTMLElement
    if (e.key === "Enter" && el.closest('[data-slot="number-input"]')) e.preventDefault()
  }

  return (
    <>
      <header class="top">
        <h1 class="title">
          <a class="brand" href="./">
            <Logo />
            <span>Pizza Pi</span>
          </a>
        </h1>
        <Show when={installable()}>
          <Button class="install" onClick={() => promptInstall()}>
            Install
          </Button>
        </Show>
      </header>

      <main class="app">
        <section class="table" aria-label="Your pizza" ref={(el) => (table = el)}>
          <Stage size={stageSize()} count={stageCount()} slices={stageSlices()} label={caption()} />
          <p class="cap" aria-hidden="true">
            {caption()}
          </p>
        </section>

        <section class="panel" aria-label="Pizza details">
          <form onSubmit={onSubmit} onKeyDown={onKeyDown} novalidate>
            <Show when={editingName()}>
              {(n) => (
                <p class="editing-note" tabindex="-1" ref={(el) => (editingNote = el)}>
                  Editing “{n()}”
                </p>
              )}
            </Show>
            <Field class="f size" invalid={gap() === "size" ? true : undefined}>
              <FieldLabel>Size</FieldLabel>
              <NumberInput
                controller={controllers.size}
                value={size()}
                onValueChange={(v) => setSize(v)}
                {...LIMITS.size}
                smallStep={0.5}
              >
                <NumberInputGroup class="ctl">
                  <NumberInputDecrement class="step" aria-label="One inch smaller">
                    <Minus />
                  </NumberInputDecrement>
                  <NumberInputControl inputmode="decimal" />
                  <span class="unit" aria-hidden="true">
                    in
                  </span>
                  <NumberInputIncrement class="step" aria-label="One inch bigger">
                    <Plus />
                  </NumberInputIncrement>
                </NumberInputGroup>
              </NumberInput>
              <FieldError match={gap() === "size"} class="callout">
                {problem(draft(), "size")}
              </FieldError>
            </Field>
            <Slider
              class="range"
              value={Math.min(30, Math.max(6, stageSize()))}
              onValueChange={(v) => setSize(v as number)}
              min={6}
              max={30}
              step={1}
            >
              <SliderControl class="range-control">
                <SliderTrack class="range-track">
                  <SliderIndicator class="range-fill" />
                  <SliderThumb class="range-thumb" aria-label="Size in inches" />
                </SliderTrack>
              </SliderControl>
            </Slider>

            <Field class="f price" invalid={gap() === "price" ? true : undefined}>
              <FieldLabel>
                Price <span class="hint">each</span>
              </FieldLabel>
              <NumberInput
                controller={controllers.price}
                value={price()}
                onValueChange={(v) => setPrice(v)}
                {...LIMITS.price}
                smallStep={0.01}
                format={{ style: "currency", currency: "USD" }}
              >
                <NumberInputGroup class="ctl">
                  <NumberInputControl inputmode="decimal" placeholder="$0.00" />
                </NumberInputGroup>
              </NumberInput>
              <FieldError match={gap() === "price"} class="callout">
                {problem(draft(), "price")}
              </FieldError>
            </Field>

            <Field class="f count" invalid={gap() === "count" ? true : undefined}>
              <FieldLabel>Pizzas</FieldLabel>
              <NumberInput
                controller={controllers.count}
                value={count()}
                onValueChange={(v) => setCount(v)}
                {...LIMITS.count}
              >
                <NumberInputGroup class="ctl">
                  <NumberInputDecrement class="step" aria-label="One fewer pizza">
                    <Minus />
                  </NumberInputDecrement>
                  <NumberInputControl inputmode="numeric" />
                  <NumberInputIncrement class="step" aria-label="One more pizza">
                    <Plus />
                  </NumberInputIncrement>
                </NumberInputGroup>
              </NumberInput>
              <FieldError match={gap() === "count"} class="callout">
                {problem(draft(), "count")}
              </FieldError>
            </Field>

            <Field class="f slices" invalid={gap() === "slices" ? true : undefined}>
              <FieldLabel>
                Slices <span class="hint">each</span>
              </FieldLabel>
              <NumberInput
                controller={controllers.slices}
                value={slices()}
                onValueChange={(v) => setSlices(v)}
                {...LIMITS.slices}
              >
                <NumberInputGroup class="ctl">
                  <NumberInputDecrement class="step" aria-label="One fewer slice">
                    <Minus />
                  </NumberInputDecrement>
                  <NumberInputControl inputmode="numeric" />
                  <NumberInputIncrement class="step" aria-label="One more slice">
                    <Plus />
                  </NumberInputIncrement>
                </NumberInputGroup>
              </NumberInput>
              <FieldError match={gap() === "slices"} class="callout">
                {problem(draft(), "slices")}
              </FieldError>
            </Field>
            <SegmentedControl
              class="chips"
              aria-label="Common slice counts"
              value={SLICE_PICKS.includes(String(slices())) ? String(slices()) : null}
              onValueChange={(v) => v && setSlices(Number(v))}
            >
              <SegmentedControlIndicator class="chip-on" />
              <For each={SLICE_PICKS}>{(n) => <SegmentedControlItem value={n}>{n}</SegmentedControlItem>}</For>
            </SegmentedControl>

            <p class="vh" aria-live="polite">
              {result() ? `${money(result()!.perSqIn, 3)} per square inch` : problem(draft(), gap()!)}
            </p>
            <div class="results" role="group" aria-label="Results" ref={(el) => (bar = el)}>
              <Show
                when={result()}
                fallback={
                  <>
                    <div class="r hero">
                      <span class="k">per square inch</span>
                      <Button class="missing" onClick={() => pointTo(gap()!)}>
                        {problem(draft(), gap()!)}
                      </Button>
                    </div>
                    <div class="r">
                      <span class="k">a slice</span>
                      <b>—</b>
                    </div>
                    <div class="r">
                      <span class="k">total</span>
                      <b>—</b>
                    </div>
                    <div class="r">
                      <span class="k">of pizza</span>
                      <b>—</b>
                    </div>
                  </>
                }
              >
                {(t) => (
                  <>
                    <div class="r hero">
                      <span class="k">per square inch</span>
                      <b>{money(t().perSqIn, 3)}</b>
                    </div>
                    <div class="r">
                      <span class="k">a slice</span>
                      <b>{money(t().perSlice)}</b>
                    </div>
                    <div class="r">
                      <span class="k">total</span>
                      <b>{money(t().total)}</b>
                    </div>
                    <div class="r">
                      <span class="k">of pizza</span>
                      <b>{Math.round(t().totalArea).toLocaleString("en-US")} sq in</b>
                    </div>
                  </>
                )}
              </Show>
            </div>

            <div class="save-row">
              <Field class="name">
                <FieldLabel class="vh">Name</FieldLabel>
                <Input
                  controller={nameInput}
                  value={name()}
                  onValueChange={(v) => setName(v)}
                  placeholder="Name it (optional)"
                  autocomplete="off"
                  maxlength={40}
                />
              </Field>
              <Button type="submit" class="save" disabled={!result()}>
                {editing() ? "Update" : "Save"}
              </Button>
              <Show when={editing()}>
                <Button class="cancel" onClick={cancel}>
                  Cancel
                </Button>
              </Show>
            </div>
          </form>
        </section>

        <section class="saved" aria-labelledby="saved-h">
          <h2 id="saved-h" tabindex="-1" ref={(el) => (savedHeading = el)}>
            Saved pizzas <span class="n">{builds().length}</span>
          </h2>
          <Show when={ranked().length} fallback={<p class="empty">Save your pizza builds here</p>}>
            <ol class="list">
              <For each={ranked()} keyed={(row) => row.b.id}>
                {(row) => (
                  <li
                    class={[
                      "build",
                      { best: row().best, editing: editing() === row().b.id, flash: flash() === row().b.id },
                    ]}
                    onAnimationEnd={() => setFlash(null)}
                  >
                    <svg class="thumb" viewBox={thumbView(row().b.size)} aria-hidden="true">
                      <PizzaArt size={row().b.size} slices={row().b.slices} ink={2.4} />
                    </svg>
                    <div class="meta">
                      <div class="name-row">
                        <span class="bname">{row().b.name}</span>
                        <Show when={row().best} fallback={<span class="worse">+{row().over}% per sq in</span>}>
                          <span class="badge">Best deal</span>
                        </Show>
                      </div>
                      <div class="detail">
                        {row().b.count} × {row().b.size}″ · {money(row().b.price)}
                        {row().b.count > 1 ? " each" : ""} · {row().b.slices} slices
                      </div>
                    </div>
                    <div class="nums">
                      <b>{money(row().t.perSqIn, 3)}</b>
                      <span>per sq in</span>
                      <small>{money(row().t.perSlice)} a slice</small>
                    </div>
                    <div class="acts">
                      <Button
                        class="edit"
                        aria-label={`Edit ${row().b.name}`}
                        ref={(el: HTMLButtonElement) => {
                          editButtons.set(row().b.id, el)
                        }}
                        onClick={() => edit(row().b)}
                      >
                        Edit
                      </Button>
                      <Button
                        class="rm"
                        aria-label={`Remove ${row().b.name}`}
                        data-agent-confirm={`Removes ${row().b.name} from your saved pizzas`}
                        onClick={() => remove(row().b)}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                      </Button>
                    </div>
                  </li>
                )}
              </For>
            </ol>
          </Show>
        </section>
      </main>

      <Show when={toasting()}>
        <Toasts />
      </Show>
    </>
  )
}

/** Thumbnails share a scale, so a small pizza looks small next to a big one. */
function thumbView(size: number) {
  const v = 18 + size * 0.55
  return `${-v / 2} ${-v / 2} ${v} ${v}`
}

