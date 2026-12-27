import { Trail } from "./trail"
import { bends } from "./road"
import { createEffect, createMemo, createSignal, For, Show, onMount, onCleanup } from "solid-js"
import { along, arrowInput } from "../travel"
import { directStep, LocalStep } from "./on-foot"
import { Discovery, Landmarks, LandmarkDefs, stopsAt } from "./discovery"
import type { SimulationSnapshot, FootCommand, FootRoutes } from "@aedventure/add-runtime-client"
import { center, outline } from "../world-hex"
import {
  sectionOffset as offset,
  areaOf,
  atlasURL,
  key,
  osmCredit,
  percent,
  type Atlas,
  type Section,
} from "./geography"
import { paintDetail } from "./landscape"
import type { PaintedCell } from "./variants"
import { animate, surveyMarks } from "./weather"
import "./ground.css"

export function GroundMap(p: {
  inspect: boolean
  moving?: { path: number[]; progress: number }
  game: SimulationSnapshot
  sync: (n: number) => void
  options?: FootRoutes
  commit: (action: FootCommand) => void
  startIndex?: number
  atlas: Atlas
  world: HTMLCanvasElement
  cells: PaintedCell[]
  index: number
  name: string
  site: number
  fr: boolean
  back: () => void
}) {
  // Snapshot the surveyed cell. A returning scout may change the live
  // selection while the survey is open, but never changes this footprint.
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const { atlas, name, site } = p
  const { pitch, local } = atlas
  const parent = p.index
  const cell = p.cells[parent]
  const [x, y] = center(cell.q, cell.r, pitch)
  const survey = atlas.terrain[key(cell.q, cell.r)]
  const { sections } = survey
  const commune = atlas.places[survey.nearest]
  const reference = atlas.places[site]
  const points = survey.marks.map((i) => {
    const [u, v, label, kind, source] = atlas.landmarks[i]
    // Give boundary points a single owner even if the metre rounding
    // puts them exactly on a shared edge.
    let index = -1,
      nearest = Infinity
    sections.forEach((s, j) => {
      const [a, b] = offset(s, local)
      const d = (u - x - a) ** 2 + (v - y - b) ** 2
      if (d < nearest) {
        nearest = d
        index = j
      }
    })
    return { x: u - x, y: v - y, label, kind, index, source }
  })
  const [choice, choose] = createSignal(p.startIndex ?? -1)
  const picked = () => sections[choice()]
  const total = () => picked()?.[2] ?? areaOf(pitch)
  const share = (i: number) => percent(picked()?.[3 + i] ?? survey.area[i], total(), p.fr)
  const landmarks = () => points.filter((mark) => choice() === mark.index)
  const target = (s: Section) => "translate(" + offset(s, local).join(" ") + ")"
  const localName = (s: Section) => text("Cell ", "Case ") + (s[0] + 4) + " · " + (s[1] + 5)
  const run = () => p.game.chapter?.discovery?.run
  const onSite = () => p.options?.from === parent && p.options?.discovery.section === choice()
  const moving = createMemo(() => !!p.moving)
  const canWalk = () => !p.inspect && !run() && p.options?.from === parent && !!p.options.sections.length
  const origin = () => (p.options?.from === parent ? p.options.trailhead : 22)
  const cursor = () => (choice() < 0 ? origin() : choice())
  const at = (i: number) => offset(sections[i], local)
  const walker = () => {
    const trip = p.moving
    const point = trip ? along(trip.path, trip.progress, at) : at(origin())
    return "translate(" + point.join(" ") + ") translate(110 -70) scale(18)"
  }
  let info!: HTMLDivElement
  let pressed = 0,
    held = false
  const trail = createMemo(() =>
    p.options?.from === parent
      ? bends((p.options.sections[choice()]?.path ?? []).map(at)).map((arc) => arc.join(" "))
      : [],
  )
  const toggle = (i: number) =>
    i === choice() && (onSite() || p.inspect || p.options?.from !== parent) ? -1 : i
  let reverse: { from: number; to: number; dy: number; shift: boolean } | undefined
  function go(index: number, preview: boolean) {
    if (run() || moving()) return
    reverse = undefined
    choose(index)
    p.sync(index)
    info?.scrollTo(0, 0)
    const cmd = !preview && canWalk() && index >= 0 && directStep(p.options, parent, index)
    if (cmd) p.commit(cmd)
  }
  const arrows = arrowInput(({ x: dx, y: dy, alt, shift }) => {
    if (moving() || run()) return
    const preview = alt || !canWalk()
    const i = preview ? cursor() : origin()
    const [x] = at(i)
    const row = sections[i][1]
    // Chords request one exact diagonal. Single vertical presses alternate
    // sides on staggered rows, including a return from a clipped edge.
    const side = dx || ((row % 2 === 0) !== shift ? 1 : -1)
    const neighbour = (sign: number) =>
      sections.findIndex((s, j) => s[1] === row + dy && at(j)[0] === x + sign * (dy ? local / 2 : local))
    let next = neighbour(side)
    if (!dx) {
      if (reverse?.from === i && reverse.dy === dy && reverse.shift === shift) next = reverse.to
      else if (next < 0) next = neighbour(-side)
    }
    if (next >= 0) {
      go(next, preview)
      if (!dx) reverse = { from: next, to: i, dy: -dy, shift }
      dialog.querySelector<SVGElement>('[data-local-cell="' + next + '"]')?.focus({ preventScroll: true })
    }
  })
  createEffect(() => {
    if (moving()) arrows.reset()
  })
  let dialog!: HTMLDialogElement
  let painting!: HTMLCanvasElement
  let air!: HTMLCanvasElement
  const [failed, fail] = createSignal(false)
  onMount(() => {
    dialog.showModal()
    const keys = (e: KeyboardEvent) => {
      if (moving() && e.key.startsWith("Arrow")) e.preventDefault()
      else arrows.down(e)
    }
    dialog.addEventListener("keydown", keys)
    onCleanup(() => dialog.removeEventListener("keydown", keys))
    void paintDetail(painting, p.cells, cell, atlas, p.world).catch(() => fail(true))
    const motion = animate(air, {
      marks: surveyMarks(atlas, p.cells).filter(
        (m) => Math.abs(m.x - x / pitch) < 0.7 && Math.abs(m.y - y / pitch) < 0.8,
      ),
      hearths: () => [],
      view: (w, h) => ({ x: w * (0.5 - x / pitch), y: h / 2 - (w * y) / pitch, px: w }),
    })
    onCleanup(() => {
      motion.dispose()
      dialog.close()
    })
  })
  return (
    <dialog
      data-ground=""
      class="ground"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        if (!moving()) p.back()
      }}
      aria-busy={moving()}
      aria-labelledby="ground-name"
    >
      <div class="ground-heading">
        <button type="button" data-ground-back="" disabled={moving()} onClick={p.back}>
          <span aria-hidden="true">←</span> {text("World", "Monde")}
        </button>
        <div>
          <div class="ground-overline">
            {text("Local map", "Carte locale")} · {cell.q}, {cell.r}
          </div>
          <h2 id="ground-name">{name}</h2>
        </div>
      </div>
      <div class="ground-plate" style={{ "pointer-events": moving() ? "none" : undefined }}>
        <div class="ground-sheet">
          <canvas aria-hidden="true" ref={painting} data-ground-art="" />
          <canvas aria-hidden="true" ref={air} data-breeze="" />
          <svg
            role="group"
            aria-label={
              canWalk()
                ? text("Walk to a hex", "Marcher vers une case")
                : text("Inspect a hex", "Examiner une case")
            }
            viewBox={[-pitch / 2, -pitch / Math.sqrt(3), pitch, (pitch * 2) / Math.sqrt(3)].join(" ")}
          >
            <defs>
              <LandmarkDefs prefix="local-point-" />
              <clipPath id="local-boundary">
                <path d={outline(pitch)} />
              </clipPath>
            </defs>
            <g clip-path="url(#local-boundary)">
              <Show when={failed()}>
                <g transform={"translate(" + -x + " " + -y + ")"} fill-rule="evenodd">
                  <path fill="#456753" d={atlas.paths.woods} />
                  <path fill="#6399aa" d={atlas.paths.water} />
                </g>
              </Show>
              <For each={sections}>
                {(s, i) => (
                  <path
                    role="button"
                    d={outline(local)}
                    transform={target(s)}
                    data-local-cell={i()}
                    data-local-row={s[1]}
                    data-water={s[3] / s[2]}
                    aria-pressed={i() === choice()}
                    aria-disabled={moving()}
                    tabindex={i() === cursor() ? 0 : -1}
                    aria-label={localName(s) + " · " + percent(s[3], s[2], p.fr) + text(" water", " d’eau")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        if (!e.repeat) go(toggle(i()), e.altKey)
                      }
                    }}
                    onPointerDown={(e) => {
                      pressed = e.timeStamp
                      held = false
                    }}
                    onPointerUp={(e) => {
                      held = e.timeStamp - pressed >= 450
                    }}
                    onClick={(e) => go(toggle(i()), e.altKey || e.shiftKey || !!(e.detail && held))}
                  />
                )}
              </For>
              <Show when={picked()}>
                {(s) => <path class="ground-selection" transform={target(s())} d={outline(local)} />}
              </Show>
              <For each={points}>
                {(m) => (
                  <g pointer-events="none" transform={"translate(" + m.x + " " + m.y + ")"}>
                    <circle
                      r={m.index === choice() ? 35 : 24}
                      stroke="#3b2b1f"
                      stroke-width="12"
                      fill={m.index === choice() ? "#ffbb58" : "#fff7de"}
                    />
                  </g>
                )}
              </For>
              <g
                pointer-events="none"
                class="field-leg local-trail"
                classList={{ protected: p.game.hexes[parent].state === "stabilized" }}
              >
                <For each={trail()}>{(arc) => <Trail points={arc} pixels={70} reverse={false} />}</For>
              </g>
              <Landmarks
                here={p.options?.from === parent ? p.options.trailhead : undefined}
                parent={parent}
                fr={p.fr}
                prefix="local-point-"
                sites={stopsAt(cell.q, cell.r)}
                book={p.game.chapter?.discovery}
                offset={at}
                atlas={atlas}
                size={local * 0.86}
              />
              <Show when={moving() || (p.options?.from === parent && p.options.sections.length)}>
                <use pointer-events="none" href="#field-walker" transform={walker()} />
              </Show>
            </g>
            <path d={outline(pitch)} fill="none" stroke="#f4da94" stroke-width="10" pointer-events="none" />
          </svg>
          <span data-ground-scale="">{local} m</span>
        </div>
      </div>
      <div class="ground-info" inert={moving()} ref={info}>
        <Show
          when={onSite() || run()}
          fallback={
            <LocalStep options={p.options} parent={parent} commit={p.commit} index={choice()} fr={p.fr} />
          }
        >
          <Discovery
            standalone
            game={p.game}
            fr={p.fr}
            parent={parent}
            index={p.options?.trailhead ?? choice()}
            commit={p.commit}
            atlas={atlas}
            aim={(n) => go(n, true)}
          />
        </Show>
        <div data-ground-readout="" aria-live="polite">
          <div class="ground-caption">
            <Show when={picked()} fallback={<span>{text("Whole hex", "Case entière")} · 3 km</span>}>
              {(s) => (
                <span>
                  {localName(s())} ·{" "}
                  {(total() / 10000).toLocaleString(p.fr ? "fr-FR" : "en-US", { maximumFractionDigits: 1 })}{" "}
                  ha
                </span>
              )}
            </Show>
            <Show
              when={picked()}
              fallback={
                <small>
                  {canWalk()
                    ? text("Tap to walk · Hold to inspect", "Touche pour marcher · Appui long pour observer")
                    : text("Tap to inspect", "Touche pour observer")}
                </small>
              }
            >
              <button type="button" onClick={() => choose(-1)}>
                {text("Whole hex", "Case entière")} ↗︎
              </button>
            </Show>
          </div>
          <div class="ground-landmarks">
            <For
              each={landmarks()}
              fallback={
                <span>
                  {choice() < 0
                    ? points.length + text(" mapped places", " lieux répertoriés")
                    : text("Near ", "Près de ") + commune.name}
                </span>
              }
            >
              {(m) => (
                <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/" + m.source}>
                  {m.label} ↗︎
                </a>
              )}
            </For>
          </div>
          <div class="ground-counts">
            <For
              each={[
                text("Water", "Eau"),
                text("Woods", "Bois"),
                text("Housing", "Habitat"),
                text("Vines", "Vignes"),
                text("Fields", "Champs"),
              ]}
            >
              {(title, i) => (
                <div>
                  <strong>{share(i())}</strong>
                  {title}
                </div>
              )}
            </For>
          </div>
        </div>

        <div class="ground-sources">
          <div>
            {text("Modern place", "Localité actuelle")} ·{" "}
            <a target="_blank" rel="noreferrer" href={"https://www.wikidata.org/wiki/" + commune.qid}>
              {commune.name} ↗︎
            </a>
          </div>
          <Show when={reference && reference.qid !== commune.qid}>
            <div>
              {text("Story reference", "Repère du récit")} ·{" "}
              <a target="_blank" rel="noreferrer" href={"https://www.wikidata.org/wiki/" + reference.qid}>
                {reference.name} ↗︎
              </a>
            </div>
          </Show>
          <div>
            <a target="_blank" rel="noreferrer" href={osmCredit}>
              © OpenStreetMap
            </a>{" "}
            ·{" "}
            <a download="touraine.geo.gz" href={atlasURL}>
              {text("ODbL data", "Données ODbL")}
            </a>{" "}
            · Wikidata CC0
          </div>
        </div>
      </div>
    </dialog>
  )
}
