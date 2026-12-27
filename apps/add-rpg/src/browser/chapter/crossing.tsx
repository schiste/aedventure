import { createMemo, createSignal, onCleanup, For, Show } from "solid-js"
import {
  BRESME_ROAD,
  LINDQUIST,
  type CrossingCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import type { FootTrip } from "./map"
import type { useJourney } from "./travel"
import { HEX_KM } from "./world-hex"
import "./crossing.css"

const studio = 6

// Translate authored stop IDs to cells once per snapshot. Only the worker
// decides which edges of the road are open, including on an older save.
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
  const options = createMemo(() => (active() ? trip()!.paths[at()] : []))
  const exits = createMemo(() => options().map((id) => route()[id]))
  const shortcuts = createMemo(() => {
    const [first, ...others] = options()
    const fresh = (id: number) => !trip()!.visited.includes(id)
    const second = others.find((id) => (id === 4 || id === 5) && fresh(id)) ?? others.find(fresh) ?? others[0]
    return [first, second].filter((i) => i != null)
  })
  const remaining = () => {
    let count = 0,
      id = at()
    const paths = trip()?.paths
    while (paths && id !== studio && count < paths.length && paths[id]?.length) {
      id = paths[id][0]
      count++
    }
    return count * HEX_KM
  }
  const [auto, follow] = createSignal(false)
  const [blocked, warn] = createSignal(false)
  let timer: number | undefined
  onCleanup(() => clearTimeout(timer))
  const step = (to?: number) => {
    if (!active() || travel.busy() || document.querySelector("dialog[open]")) return
    if (to == null || !options().includes(to)) {
      warn(true)
      clearTimeout(timer)
      timer = window.setTimeout(() => warn(false), 3000)
      return
    }
    warn(false)
    const from = at()
    const path = [route()[from], route()[to]]
    travel.start({ from: path[0], path, seconds: 60, local: false }, 60, (ack) => {
      send(auto() && to === studio ? "direct" : { go: { from, to } }, () => {
        ack()
        if (auto())
          queueMicrotask(() => {
            if (active() && at() === to && !document.querySelector("dialog[open]") && !document.hidden)
              step(options()[0])
            else follow(false)
          })
      })
    })
  }
  const toggle = () => {
    if (auto()) return follow(false)
    if (travel.busy()) return
    follow(true)
    step(options()[0])
  }
  return {
    active,
    at,
    trip,
    remaining,
    stopId,
    exits,
    shortcuts,
    step,
    tryCell: (i: number) => step(stopId(i)),
    auto,
    toggle,
    blocked,
    busy: travel.busy,
  }
}

export type CrossingController = ReturnType<typeof useCrossing>
type RoadProps = { road: CrossingController; fr: boolean }

export function RoadHeader(p: RoadProps & { menu: () => void; open: () => void }) {
  return (
    <header class="skyline road-bar">
      <button data-paper onClick={p.open} disabled={p.road.busy()} aria-haspopup="dialog">
        <Icon name="map" />
        {p.fr ? "Vieille carte" : "Old map"}
      </button>
      <div>
        Studio Echo <span>· {p.road.remaining()} km</span>
      </div>
      <button
        data-game-menu="open"
        aria-label="Menu"
        aria-haspopup="dialog"
        disabled={p.road.busy()}
        onClick={p.menu}
      >
        <Icon name="more" />
      </button>
    </header>
  )
}

export function RoadStory(p: RoadProps & { compact: boolean; fold: () => void }) {
  const road = p.road
  const stop = () => BRESME_ROAD[road.at()]
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <aside class="here road" classList={{ folded: p.compact }} data-at={road.at()}>
      <button class="road-fold" aria-expanded={!p.compact} onClick={p.fold}>
        <strong>{text(...stop().name)}</strong>
        <span>3 km · 1 h</span>
        <svg width="16" height="12" aria-hidden="true">
          <path
            stroke="currentColor"
            fill="none"
            stroke-width="2"
            d={p.compact ? "M2 9 8 3 14 9" : "M2 3 8 9 14 3"}
          />
        </svg>
      </button>
      <Show when={!p.compact}>
        <p class="road-scene" aria-live="polite">
          {text(...stop().scene)}
        </p>
        <div class="road-exits">
          <For each={road.shortcuts()}>
            {(id) => (
              <button data-go={id} disabled={road.busy()} onClick={() => road.step(id)}>
                {text(...BRESME_ROAD[id].name)} <Icon name="arrow" />
              </button>
            )}
          </For>
        </div>
      </Show>
      <div class="road-foot">
        <span data-skill="fear" role="status" classList={{ blocked: road.blocked() }}>
          <Show when={road.trip()?.scaredOfEverything}>
            <b>{text(...LINDQUIST.fear)}</b>
            {road.blocked()
              ? text("Stay on the marked roads.", "Reste sur les routes marquées.")
              : text("Roads only until Studio Echo", "Sur la route jusqu’au Studio")}
          </Show>
        </span>
        <button
          data-crossing="direct"
          aria-pressed={road.auto()}
          disabled={road.busy() && !road.auto()}
          onClick={road.toggle}
        >
          {road.auto() ? text("Stop walking", "Arrêter") : text("Auto-walk", "Marche auto")}
        </button>
      </div>
    </aside>
  )
}
