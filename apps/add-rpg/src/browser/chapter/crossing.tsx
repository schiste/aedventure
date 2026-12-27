import * as UI from "./design/elements"
import { createMemo, createSignal, onCleanup, Show } from "solid-js"
import {
  BRESME_ROAD,
  BRESME_ROUTE,
  GROTTO,
  LINDQUIST,
  type CrossingCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { preferences } from "./preferences"
import { CrossingLog } from "./crossing-log"
import { Icon } from "./glyph"
import type { FootTrip } from "./map"
import type { useJourney } from "./travel"
import { HEX_KM } from "./world-hex"
import { Impression } from "./print/impressions"
import "./design/crossing.css"

// Crossing is a sequence of deliberate adjacent moves. The worker supplies
// the one legal destination. Looking at the road never commits a step.
export function useCrossing(
  game: () => SimulationSnapshot,
  travel: ReturnType<typeof useJourney<FootTrip>>,
  send: (action: CrossingCommand, done: () => void) => void,
) {
  const trip = () => game().chapter!.crossing
  const active = createMemo(() => !!trip()?.active)
  const at = () => trip()?.at ?? 0
  const route = createMemo(() =>
    active() ? trip()!.stops.map(([q, r]) => game().hexes.findIndex((h) => h.q === q && h.r === r)) : [],
  )
  const stopId = (i: number) => {
    const id = route().indexOf(i)
    return id < 0 ? undefined : id
  }
  // Only these stops are on the inherited map. The worker alone chooses
  // which of them is a legal step, even when the entire plan is visible.
  const plan = createMemo(() => (active() ? BRESME_ROUTE.map((id) => route()[id]) : []))
  const inside = createMemo(() => active() && !!trip()?.inside)
  const next = createMemo<number | undefined>(() =>
    active() && !inside() ? trip()!.paths[at()]?.[0] : undefined,
  )
  const exits = createMemo(() => (next() == null ? [] : [route()[next()!]]))
  const remaining = () => (game().hexes[route()[at()]]?.distance ?? 0) * HEX_KM
  const [target, select] = createSignal<number>()
  const [refusal, react] = createSignal<{ cell: number; line: number }>()
  const reaction = () => refusal()?.line
  const [leaving, setLeaving] = createSignal(false)
  const [threshold, open] = createSignal(0)
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  let timer: number | undefined,
    frame = 0,
    count = 0
  onCleanup(() => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
  })
  const busy = () => travel.busy() || leaving()
  const ready = () => active() && !busy() && !document.querySelector("dialog[open]")
  const clear = () => {
    clearTimeout(timer)
    select(undefined)
    react(undefined)
  }
  const refuse = (cell = -1) => {
    if (!ready()) return
    clear()
    react({ cell: cell >= 0 ? cell : route()[at()], line: count++ % GROTTO.refusals.length })
    timer = window.setTimeout(() => react(undefined), 5200)
  }
  const tryCell = (i: number) => {
    if (!ready()) return
    if (i === route()[at()]) return clear()
    if (!exits().includes(i)) return refuse(i)
    clear()
    select(next())
  }
  const leave = () => {
    if (!inside() || !ready()) return
    clear()
    setLeaving(true)
    const start = performance.now()
    const reveal = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 820))
      if (t < 1 && !preferences().reducedMotion && !reduced.matches) {
        open(t * t * (3 - 2 * t))
        frame = requestAnimationFrame(reveal)
        return
      }
      send("leave", () => {
        setLeaving(false)
        open(0)
      })
    }
    reveal(start)
  }
  const step = (i: number) => {
    if (!ready()) return
    const to = next()
    if (to == null || !exits().includes(i)) return refuse(i)
    clear()
    const from = at()
    const path = [route()[from], i]
    travel.start({ from: path[0], path, seconds: 60, local: false }, 60, (ack) =>
      send({ go: { from, to } }, ack),
    )
  }
  const confirm = () => (inside() ? leave() : step(exits()[0]))
  return {
    active,
    inside,
    at,
    next,
    remaining,
    plan,
    refusal,
    stopId,
    exits,
    step,
    tryCell,
    target,
    reaction,
    refuse,
    busy,
    threshold,
    confirm,
  }
}

export type CrossingController = ReturnType<typeof useCrossing>
type RoadProps = { road: CrossingController; fr: boolean }

export function RoadHeader(p: RoadProps & { menu: () => void; open: () => void }) {
  return (
    <UI.Header class="skyline road-bar">
      <UI.Button data-paper onClick={p.open} disabled={p.road.busy()} aria-haspopup="dialog">
        <Icon name="map" />
        {p.fr ? "Vieille carte" : "Old map"}
      </UI.Button>
      <UI.Group>
        Studio Echo <UI.Inline>· {p.road.remaining()} km</UI.Inline>
      </UI.Group>
      <UI.Button
        data-game-menu="open"
        aria-label="Menu"
        aria-haspopup="dialog"
        disabled={p.road.busy()}
        onClick={p.menu}
      >
        <Icon name="more" />
      </UI.Button>
    </UI.Header>
  )
}

export function RoadStory(p: RoadProps & { game: SimulationSnapshot; compact: boolean; fold: () => void }) {
  const road = p.road
  const stop = () => (road.inside() ? GROTTO : BRESME_ROAD[road.at()])
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const reaction = () => road.reaction()
  return (
    <UI.Sheet
      class="here road"
      classList={{ folded: p.compact }}
      data-at={road.at()}
      data-inside={String(road.inside())}
    >
      <UI.Group class="road-heading">
        <UI.Button class="road-fold" aria-expanded={!p.compact} onClick={p.fold}>
          <Impression id={road.at()} />
          <UI.Strong>{text(...stop().name)}</UI.Strong>
          <Show when={road.at() !== 0}>
            <UI.Inline>{p.game.chapter!.crossing!.trail.length - 1} h</UI.Inline>
          </Show>
          <UI.Drawing width="16" height="12" aria-hidden="true">
            <UI.Path
              stroke="currentColor"
              fill="none"
              stroke-width="2"
              d={p.compact ? "M2 9 8 3 14 9" : "M2 3 8 9 14 3"}
            />
          </UI.Drawing>
        </UI.Button>
        <CrossingLog game={p.game} fr={p.fr} disabled={road.busy()} />
      </UI.Group>
      <Show when={!p.compact}>
        <UI.Paragraph class="road-scene" aria-live="polite">
          {text(...stop().scene)}
        </UI.Paragraph>
      </Show>
      <UI.Group
        class="road-feeling"
        data-skill="fear"
        role="status"
        aria-atomic="true"
        classList={{ blocked: reaction() != null }}
      >
        <Icon name="warning" size={16} />
        <UI.Inline>
          <UI.Bold>{text(...LINDQUIST.fear)}</UI.Bold>
          <Show when={reaction() != null} fallback={text(" · Stay on the road", " · Reste sur la route")}>
            <UI.Inline class="road-denied">{text(" · Path blocked", " · Passage bloqué")}</UI.Inline>
            <UI.Emphasis>{text(...GROTTO.refusals[reaction()!])}</UI.Emphasis>
          </Show>
        </UI.Inline>
      </UI.Group>
      <UI.Group class="road-exits">
        <Show
          when={!road.inside()}
          fallback={
            <UI.Button data-crossing="leave" disabled={road.busy()} onClick={road.confirm}>
              {text(...GROTTO.leave)} <Icon name="arrow" />
            </UI.Button>
          }
        >
          <Show when={road.next()} keyed>
            {(id) => (
              <UI.Button
                data-go={id}
                disabled={road.busy()}
                onClick={road.confirm}
                classList={{ aimed: road.target() === id }}
              >
                <UI.Inline>
                  {road.busy() ? text("Walking", "En marche") : text("Walk", "Marcher")} ·{" "}
                  {text(...BRESME_ROAD[id].name)}
                </UI.Inline>
                <UI.Hint>3 km · 1 h</UI.Hint>
                <Icon name="arrow" />
              </UI.Button>
            )}
          </Show>
        </Show>
      </UI.Group>
    </UI.Sheet>
  )
}
