import { Trail } from "./terrain/trail"
import { sketch as xy, segment, inkRoads, Paper } from "./prologue"
import { alongRoad } from "./terrain/roads"
import { sightPaths } from "./vision"
import { animate, crossingScene } from "./terrain/weather"
import { arrowInput, useJourney, type Bearing } from "./travel"
import { createEffect, createMemo, createSignal, For, on, onMount, onCleanup, Show } from "solid-js"
import {
  BRESME_ROAD,
  LINDQUIST,
  type Crossing,
  type CrossingCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon, type Glyph } from "./glyph"
import painting from "./bresme-road.webp"
import "./crossing.css"

import { directions, outline, HEX_KM } from "./world-hex"

// One shared camera for the terrain, walker, landmarks and trace. The
// viewport spans six horizontal pitches around the route midpoint.
type Coord = [number, number]
const pitch = 100
const shape = outline(pitch)
const coords = (qr: Coord) => {
  const [x, y] = xy(qr)
  return { left: x / 6 + "%", top: y / 4.6 + "%" }
}
const position = (qr: Coord) => "translate(" + xy(qr).join(" ") + ")"
// A pre-crossing save has no trip record. Show the read-only original
// six-step path, without claiming the Hero passed any of its stops.
const fallback: Record<number, Coord> = {
  0: [6, 0],
  1: [5, 0],
  8: [4, 1],
  3: [3, 1],
  9: [2, 2],
  10: [1, 2],
  6: [0, 3],
}
const marks: Record<number, Glyph> = {
  0: "depths",
  1: "chorus",
  2: "depths",
  3: "memory",
  4: "chorus",
  5: "bass",
  6: "studio",
  7: "orders",
}
const studio = 6
const finds = [4, 5]
const order = [0, 1, 2, 7, 8, 3, 11, 4, 9, 12, 5, 10, 6]

export function CrossingMap(props: {
  trip?: Crossing | null
  access?: SimulationSnapshot["bresmeAccess"]
  hexes: SimulationSnapshot["hexes"]
  survival: SimulationSnapshot["heroSurvival"]
  fr: boolean
  menu: () => void
  reveal: boolean
  toggleLanguage: () => void
  sound: boolean
  toggleSound: () => void
  close: () => void
  move: (command: CrossingCommand, ack?: () => void) => void
}) {
  const stops = () => props.trip?.stops ?? fallback
  const all = order.filter((i) => !!stops()[i])
  const live = () => !!props.trip?.active
  const [reading, read] = createSignal(props.trip?.at ?? 0)
  const [folded, fold] = createSignal(false)
  const at = createMemo(() => (live() ? props.trip!.at : reading()))
  const ride = useJourney<number>()
  const [auto, follow] = createSignal(false)
  const [mapOpen, unfold] = createSignal(false)
  const [frame, resize] = createSignal({ left: 0, top: 0, scale: 1 })
  let grid!: HTMLDivElement
  let land!: HTMLDivElement
  const restricted = () => live() && !props.reveal
  const paths = createMemo(() => {
    const [q, r] = stops()[at()]
    const pos = (u: number, v: number): Coord => {
      const [x, y] = xy([q + u, r + v])
      return [frame().left + x * frame().scale, frame().top + y * frame().scale]
    }
    return sightPaths(
      [pos(0, 0)],
      directions.map(([u, v]) => pos(u, v)),
      pitch * frame().scale,
    )
  })
  const fogged = (i: number) => restricted() && !visited(i) && !destination(i) && i !== studio
  const route = createMemo(() => (props.trip && live() ? inkRoads(props.trip) : []))
  const arc = createMemo(() => (ride.trip() == null ? [] : [segment(stops(), at(), ride.trip()!)]))
  const walker = () => {
    if (!ride.busy()) return coords(stops()[at()])
    const [x, y] = alongRoad(arc(), ride.progress())
    return { left: x / 6 + "%", top: y / 4.6 + "%" }
  }
  const stop = () => BRESME_ROAD[at()]
  const text = (en: string, fr: string) => (props.fr ? fr : en)
  const name = (id: number) => text(...BRESME_ROAD[id].name)
  const visited = (id: number) => !!props.trip?.visited.includes(id)
  const exits = () => (live() ? props.trip!.paths[at()] : all)
  const reward = () =>
    finds
      .filter(visited)
      .map((id) => text(...BRESME_ROAD[id].hint))
      .join(" · ")
  const steps = () => Math.max(0, (props.trip?.trail.length ?? 1) - Math.max(1, props.trip?.legacyCount ?? 0))
  const distance = (i: number) => {
    const [q, r] = stops()[i],
      [a, b] = stops()[studio]
    return Math.max(Math.abs(q - a), Math.abs(r - b), Math.abs(q + r - a - b))
  }
  // The worker orders the first option by the shortest walk to shelter.
  // Show a fresh detour if one exists. Every other legal exit stays tappable.
  const shortcuts = createMemo(() => {
    const [first, ...rest] = exits()
    const second =
      rest.find((i) => finds.includes(i) && !visited(i)) ?? rest.find((i) => !visited(i)) ?? rest[0]
    return [first, second].filter((i) => i !== undefined)
  })
  // The return atlas keeps the historic trail separate from the current
  // protected corridor. Use only consecutive coverage certified by the worker.
  const protectedRoad = createMemo(() => {
    if (live() || !props.access) return []
    return props.access.path.slice(0, props.access.protectedSteps + 1).map((i) => props.hexes[i])
  })
  const trace = createMemo(() => {
    const trail = props.trip?.trail.slice(Math.max(0, (props.trip?.legacyCount ?? 0) - 1)) ?? []
    return trail.slice(1).map((id, i) => segment(stops(), trail[i], id).join(" "))
  })
  const browse = (offset: number) => choose(all[(all.indexOf(at()) + offset + all.length) % all.length])
  const choose = (to: number) => {
    if (!live()) return read(to)
    if (ride.busy() || !exits().includes(to)) return
    const from = at()
    ride.start(to, 60, (ack) => {
      if (auto() && to === studio) return props.move("direct", ack)
      props.move({ go: { from, to } }, () => {
        ack()
        if (auto())
          queueMicrotask(() => {
            const next = exits()[0]
            if (live() && at() === to && next != null && !document.querySelector("dialog[open]")) choose(next)
            else follow(false)
          })
      })
    })
  }
  const arrows = arrowInput((b: Bearing) => {
    if (!live() || ride.busy() || document.querySelector("dialog[open]")) return
    const [x, y] = xy(stops()[at()])
    const score = (i: number) => {
      const [u, v] = xy(stops()[i])
      return (u - x) * b.x + (v - y) * b.y
    }
    const next = [...exits()].sort((a, b) => score(b) - score(a))[0]
    if (next != null && score(next) > 0) choose(next)
  })
  let heading!: HTMLHeadingElement
  let close!: HTMLButtonElement
  let breeze!: HTMLCanvasElement
  onMount(() => {
    const keys = (e: KeyboardEvent) => {
      if (!live() || e.defaultPrevented || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]"))
        return
      if (ride.busy()) {
        if (e.key.startsWith("Arrow")) e.preventDefault()
        return
      }
      if (arrows.down(e)) return
      if (e.key === "Enter" && !e.repeat && at() === studio && !(e.target as Element)?.closest?.("button")) {
        e.preventDefault()
        props.move("enter")
      }
    }
    window.addEventListener("keydown", keys)
    onCleanup(() => window.removeEventListener("keydown", keys))
    const align = () => {
      const { x, y, width } = grid.getBoundingClientRect()
      resize({ left: x, top: y, scale: width / 600 })
    }
    const size = new ResizeObserver(align)
    size.observe(grid)
    size.observe(land)
    align()
    onCleanup(() => size.disconnect())
    const air = animate(breeze, crossingScene())
    onCleanup(() => air.dispose())
    if (!live()) close.focus({ preventScroll: true })
  })
  createEffect(
    on(at, (_, before) => {
      if (before === undefined) return
      fold(false)
      if (
        document.activeElement === document.body ||
        document.activeElement?.matches("[data-point],[data-go]")
      )
        heading.focus({ preventScroll: true })
    }),
  )
  const destination = (i: number) => at() !== i && exits().includes(i)
  const hint = (i: number) => (visited(i) ? text("Return", "Revenir") : text(...BRESME_ROAD[i].hint))
  return (
    <section
      class="road"
      data-at={at()}
      data-travel={ride.trip()}
      classList={{ atlas: !live(), folded: folded() }}
      aria-label={text("The road to Studio Echo", "La route de Studio Echo")}
    >
      <Show when={mapOpen() && props.trip}>
        <dialog
          ref={(el) => queueMicrotask(() => el.isConnected && el.showModal())}
          class="ink-reader"
          onCancel={() => unfold(false)}
        >
          <Paper trip={props.trip!} fr={props.fr} />
          <p>{text(...LINDQUIST.instruction)}</p>
          <p>
            <b>{text(...LINDQUIST.fear)}</b> · {text(...LINDQUIST.rule)}
          </p>
          <button onClick={() => unfold(false)}>
            <Icon name="back" />
            {text("Back to the road", "Retour à la route")}
          </button>
        </dialog>
      </Show>
      <header class="road-tools">
        <button
          data-game-menu="open"
          onClick={() => {
            follow(false)
            props.menu()
          }}
          aria-label="Menu"
        >
          <Icon name="more" />
        </button>
        <span>
          <Show when={live()} fallback="311 AS">
            <button
              data-paper=""
              aria-label={text(...LINDQUIST.titleMap)}
              onClick={() => {
                follow(false)
                unfold(true)
              }}
            >
              <Icon name="map" />
              <b>{text("Map", "Carte")}</b>
            </button>
          </Show>
        </span>
        <button data-lang="" onClick={props.toggleLanguage} aria-label={text("Français", "English")}>
          {props.fr ? "EN" : "FR"}
        </button>
        <button
          aria-pressed={props.sound}
          aria-label={text("Adaptive sound", "Son adaptatif")}
          onClick={props.toggleSound}
        >
          <Icon name={props.sound ? "sound" : "muted"} />
        </button>
        <Show
          when={live()}
          fallback={
            <button ref={close} data-crossing="close" onClick={props.close}>
              <Icon name="back" size={15} />
              {text("Map", "Carte")}
            </button>
          }
        >
          <Show when={!reward() && at() !== studio} fallback={<output class="road-cargo">{reward()}</output>}>
            <button
              data-crossing="direct"
              disabled={ride.busy() && !auto()}
              onClick={() => {
                follow(!auto())
                if (auto()) choose(exits()[0])
              }}
            >
              {auto() ? text("Stop", "Arrêt") : text("Auto-walk", "Marche auto")}
              <Icon name="arrow" size={14} />
            </button>
          </Show>
        </Show>
      </header>
      <Show when={restricted()}>
        <div class="mist" aria-hidden="true" style={{ "clip-path": paths().fog }} />
      </Show>
      <div class="road-plane" style={{ "clip-path": restricted() ? paths().land : undefined }}>
        <img
          onError={(e) => {
            e.currentTarget.hidden = true
          }}
          src={painting}
          alt={text(
            "The Bresme valley, from the cave door to the farmhouse beyond the river",
            "La vallée de la Bresme, des grottes à la ferme au-delà de la rivière",
          )}
          fetchpriority="high"
        />
        <canvas aria-hidden="true" ref={breeze} data-breeze="" />
      </div>

      <div class="road-land" ref={land}>
        <div class="road-grid" ref={grid}>
          <svg class="road-paths" aria-hidden="true" viewBox="0 0 600 460">
            <For each={props.hexes}>
              {(h) => (
                <path
                  d={shape}
                  transform={position([h.q, h.r])}
                  data-terrain={h.tileId}
                  class="road-land-hex"
                  visibility={restricted() ? "hidden" : "visible"}
                />
              )}
            </For>
            <g class="sketch-roads">
              <For each={route()}>{(points) => <polyline points={points} />}</For>
              <For each={arc()}>
                {(points) => <polyline class="current-road" points={points.join(" ")} />}
              </For>
            </g>
            <For each={all}>
              {(i) => (
                <path
                  d={shape}
                  transform={position(stops()[i])}
                  class="road-step"
                  visibility={fogged(i) ? "hidden" : "visible"}
                  classList={{
                    walked: visited(i),
                    open: live() && destination(i),
                    here: i === at(),
                    walking: i === ride.trip(),
                    goal: i === studio,
                  }}
                />
              )}
            </For>
            <For each={protectedRoad()}>
              {(h) => <path class="road-protected" d={outline(91)} transform={position([h.q, h.r])} />}
            </For>
            <g class="field-leg">
              <For each={trace()}>{(arc) => <Trail points={arc} pixels={90} reverse={false} />}</For>
            </g>
          </svg>
          <For each={all}>
            {(i) => (
              <button
                data-point={i}
                data-sight={at() === i ? "clear" : destination(i) ? "near" : fogged(i) ? "hidden" : "known"}
                aria-hidden={fogged(i) ? "true" : undefined}
                data-qr={stops()[i].join(",")}
                style={coords(stops()[i])}
                disabled={!destination(i) || ride.busy()}
                classList={{
                  open: destination(i),
                  seen: visited(i),
                  goal: i === studio,
                  here: at() === i,
                }}
                aria-current={at() === i ? "location" : undefined}
                aria-label={
                  fogged(i)
                    ? undefined
                    : name(i) + (live() && destination(i) ? " · " + hint(i) + " · 1 h" : "")
                }
                title={fogged(i) ? undefined : name(i)}
                onClick={() => choose(i)}
              >
                <Show when={at() !== i && !fogged(i)}>
                  <Icon
                    name={visited(i) && i !== studio && i !== 0 ? "save" : (marks[i] ?? "route")}
                    size={i === studio || destination(i) ? 21 : 15}
                  />
                  <Show when={i !== 0 && i !== studio}>
                    <span class="road-site">{name(i)}</span>
                  </Show>
                </Show>
              </button>
            )}
          </For>
          <span class="road-anchor cave-end">Bresme</span>
          <span class="road-anchor farm-end">Studio Echo</span>
          <div class="road-walker" aria-hidden="true" style={walker()}>
            <svg viewBox="0 0 40 48">
              <ellipse cx="20" cy="40" rx="17" ry="4" fill="#14161799" stroke="#ffd484" stroke-width="1.5" />
              <path
                d="M11 40h3l4-16h3l3 15 3 1M23 17l7 5 4-13-5 32"
                stroke="#171617"
                stroke-width="3"
                stroke-linejoin="round"
                fill="none"
              />
              <path
                d="M5 31Q12 24 13 16L17 13Q12 7 20 4Q27 7 23 14L26 16 24 20 27 31Q18 28 5 31Z"
                stroke="#ffda91"
                fill="#192027"
              />
              <path d="M13 14Q20 17 26 14Q22 20 15 18Q8 23 1 17Q10 19 13 14" fill="#ed8138" />
              <rect x="28" y="12" width="7" height="9" rx="2" fill="#fff3ab" stroke="#ac5719" />
            </svg>
          </div>
        </div>
        <div class="road-scale">
          <span>
            {text("1 hex", "1 case")} · {HEX_KM} km · 1 h
          </span>
          <span>
            {live()
              ? text("Viral load", "Charge virale") +
                " " +
                Math.round(props.survival.viralLoadRatio * 100) +
                "%"
              : props.access
                ? text("Protected", "Protégé") +
                  " · " +
                  props.access.protectedSteps +
                  "/" +
                  (props.access.protectedSteps + props.access.exposedSteps)
                : text("Atlas", "Atlas")}
          </span>
        </div>
        <div class="road-position">
          <span role="status">
            {ride.busy() ? text("Walking to", "Vers") : text("At", "Position")} (
            {stops()[ride.trip() ?? at()].join(", ")})
          </span>
          <span>
            {distance(at()) * HEX_KM} km {text("to Studio", "du Studio")}
          </span>
        </div>
      </div>
      <article class="road-page">
        <button
          class="road-fold"
          aria-expanded={!folded()}
          aria-label={
            folded()
              ? text("Show details", "Afficher les détails")
              : text("Hide details", "Masquer les détails")
          }
          onClick={() => fold(!folded())}
        >
          <svg
            width="20"
            height="20"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M5 9 12 16 19 9" />
          </svg>
        </button>
        <div aria-live="polite" aria-atomic="true">
          <div class="road-place">
            <Show when={!live()}>
              {visited(at()) ? text("Visited", "Visité") : text("Atlas", "Atlas")} ·{" "}
            </Show>
            {name(at())}
            <Show when={live()}>
              <span>{steps()} h</span>
            </Show>
          </div>
          <h1 ref={heading} tabindex="-1">
            {text(...stop().title)}
          </h1>
          <p hidden={folded()}>{text(...stop().scene)}</p>
          <Show when={!folded() && props.trip?.scaredOfEverything && at() !== studio}>
            <button
              data-skill="fear"
              onClick={() => {
                follow(false)
                unfold(true)
              }}
            >
              <Icon name="route" size={15} />
              {text(...LINDQUIST.fear)} · {text("Roads only", "Routes seules")}
            </button>
          </Show>
        </div>
        <Show
          when={live()}
          fallback={
            <div class="road-options" hidden={folded()}>
              <button onClick={() => browse(-1)}>
                <Icon name="back" size={16} />
                {text("Previous", "Précédent")}
              </button>
              <button onClick={() => browse(1)}>
                {text("Next", "Suivant")}
                <Icon name="arrow" size={16} />
              </button>
            </div>
          }
        >
          <Show
            when={at() === studio}
            fallback={
              <div class="road-options" hidden={folded()}>
                <For each={shortcuts()}>
                  {(i) => (
                    <button
                      data-go={i}
                      disabled={ride.busy()}
                      classList={{ walking: i === ride.trip() }}
                      onClick={() => choose(i)}
                    >
                      <span>
                        {name(i)}
                        <small>{hint(i)}</small>
                      </span>
                      <Icon name="arrow" size={16} />
                    </button>
                  )}
                </For>
              </div>
            }
          >
            <button
              class="road-enter"
              data-crossing="enter"
              disabled={ride.busy()}
              onClick={() => props.move("enter")}
            >
              <span>
                {text("Enter Studio Echo", "Entrer au Studio Echo")}
                <small>{reward()}</small>
              </span>
              <Icon name="arrow" />
            </button>
          </Show>
        </Show>
      </article>
    </section>
  )
}
