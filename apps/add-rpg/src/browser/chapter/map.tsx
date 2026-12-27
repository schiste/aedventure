import { createMemo, createSignal, Index, Show } from "solid-js"
import { TOURAINE, type FieldCommand, type SimulationSnapshot } from "@aedventure/add-runtime-client"

import {
  center as hexCenter,
  corners as hexCorners,
  directions,
  outline,
  HEX_KM,
  WORLD_RADIUS,
} from "./world-hex"
import "./field.css"

// All terrain, hit targets, frontier edges, routes and the scale bar share
// one projection. The viewBox scales equally on both axes at every zoom.
const pitch = 20
const corners = hexCorners(pitch)
const hex = outline(pitch)
const xEdge = pitch * (WORLD_RADIUS + 0.7)
const yEdge = hexCenter(0, WORLD_RADIUS, pitch)[1] + pitch / Math.sqrt(3) + 4
const fullView = [-xEdge, -yEdge, xEdge * 2, yEdge * 2].join(" ")
const price = (n: number) => Math.ceil(n * 10) / 10
const duration = (s: number) =>
  [s >= 60 ? Math.floor(s / 60) + " min" : "", s % 60 ? Math.ceil(s % 60) + " s" : ""]
    .filter(Boolean)
    .join(" ")
const inks = ["#9da664", "#a4ad70", "#9cab78", "#a8ae72", "#9fa56a"]
const dusk = ["#525b4a", "#535847", "#5d614b", "#515949", "#59604b"]
export function Landmarks(props: { prefix?: string }) {
  // The regional atlas can be mounted while the field is still present.
  // Local references must survive either map being hidden or unmounted.
  const key = (name: string) => (props.prefix ?? "") + name
  return (
    <defs id={key("field-art")}>
      <radialGradient id={key("mist")}>
        <stop stop-color="#647965" />
        <stop offset=".73" stop-color="#293d38" />
        <stop offset="1" stop-color="#142326" />
      </radialGradient>
      <linearGradient id={key("bank")} x2="0" y2="1">
        <stop stop-color="#cfdcb8" stop-opacity=".24" />
        <stop offset="1" stop-color="#011817" stop-opacity=".28" />
      </linearGradient>
      <pattern
        id={key("shadow-lines")}
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(32)"
      >
        <rect width="1" height="4" fill="#192328" opacity=".7" />
      </pattern>
      <pattern id={key("field-fleck")} width="22" height="18" patternUnits="userSpaceOnUse">
        <path d="M1 4h3m8 7h3m-8 3h1m8-11h1m-4 3h2" stroke="#fef3b6" opacity=".25" stroke-width=".34" />
        <path d="M0 9h3m7-7h4m-9 4h2m12 6h2" stroke="#171819" opacity=".27" stroke-width=".45" />
      </pattern>
      <g id={key("field-basis")}>
        <path
          d={hex}
          fill={"url(#" + key("bank") + ")"}
          stroke="#d0cc90"
          stroke-opacity=".16"
          stroke-width=".34"
        />
        <path d={hex} fill={"url(#" + key("field-fleck") + ")"} stroke="none" />
      </g>
      <g id={key("field-pine")}>
        <ellipse cy="3" rx="3.3" ry="1.3" fill="#142c2b" opacity=".6" />
        <path d="M0 4V0" stroke="#302221" stroke-width="1" />
        <path d="M0-6 -2.2-2 -1.2-2 -3 .3 -1.8 .2 -3.4 2.4 3 2 1.5 .2 2.6.1 1-2.2 2-2Z" fill="#142f2b" />
        <path d="M0-6 -2.2-2 -1.2-2 -3 .3 -1.8 .2 -3.4 2.4 -.8 1.3Z" fill="#78955d" />
      </g>
      <g id={key("scrub_patch")}>
        <use href={"#" + key("field-pine")} x="-4" y="-2" />
        <use href={"#" + key("field-pine")} x="3.6" y="-3" />
        <use href={"#" + key("field-pine")} transform="translate(-.6 1.6) scale(1.34)" />
        <use href={"#" + key("field-pine")} x="5.6" y="2" />
      </g>
      <g id={key("mountain_wall")}>
        <ellipse cy="4" rx="8" ry="2.8" fill="#08171c" opacity=".7" />
        <path
          d="M-10 3 -5-6 -2-3 1-11 5-2 7-4 10 4 3 6Z"
          fill="#101c22"
          stroke="#182123"
          stroke-linejoin="round"
        />
        <path
          d="M-10 3 -5-6 -6-1 -5-.3 -3-2 -1 2 -4 1 -6 3M-6 4 1-11 1-6 -.4-4 .2-1 -2 1 -2 4M6 4 7-4 8.5 2Z"
          fill="#7d918c"
        />
        <path d="M-1.6-5.3 1-11 3.5-5 1-7 0-5.5 -.3-6.2Z" fill="#e2dfb6" />
        <path d="M-3.5 3 -1 0m3-4 2 5m-2.6-2 2 4" stroke="#485953" stroke-width=".6" />
      </g>
      <g id={key("ridge_line")}>
        <path d="M-10 4Q-4-7 1-2L5-5 10 2" fill="#35573d" stroke="#a8ac64" />
      </g>
      <g id={key("river_shallows")}>
        <path d="M-10-4.9C-4-3 -3 3 9.5 4.7" fill="none" stroke="#b3bb8a" stroke-width="6.8" />
        <path d="M-10-4.9C-4-3 -3 3 9.5 4.7" fill="none" stroke="#437f86" stroke-width="5.1" />
        <path d="M-7-4q3 .3 4 2m.4 2q2.8 2 5 2m1.5 2 3 .3" fill="none" stroke="#b1ece9" stroke-width=".83" />
      </g>
      <g id={key("base_core")}>
        <ellipse rx="9" ry="4" cy="3" fill="#18261d" />
        <path d="M-8 4V-2L-3-7 3-2V4Z" fill="#eece86" stroke="#291f1d" />
        <path d="M-9-2 -3-8H4L9-2H2L-3-6 -8-1Z" fill="#aa482e" stroke="#342220" />
        <path d="M2-2H8V4H2Z" fill="#633625" />
        <path d="M-5 4V-1H-2V4" fill="#432b21" />
        <path d="M3 .3h3" stroke="#fff195" stroke-width="2" />
        <path d="M-6-4V-12M-8-10h4" stroke="#fff2b0" stroke-width=".8" />
      </g>
      <g id={key("survivor_cave")}>
        <path d="M-10 5 -8-3 -4-8 3-7 7-4 9 4Z" fill="#ddbc8b" stroke="#342c26" />
        <path d="M-6 5Q-4-11 3-3L6 5Z" fill="#121c1d" />
        <path d="M-6-2 -4-6 3-5" fill="none" stroke="#fff2c0" />
        <path d="M-2 4Q0-3 2 4Z" fill="#ffb365" />
      </g>
      <g id={key("field-walker")}>
        <ellipse cy="4" rx="4" ry="1.5" fill="#152120" />
        <path
          d="M-1.8-2 -4 3 2.5 3 1-3 M-1 2 -2 5M1 2 2 5M4-3 3 5"
          stroke="#191d20"
          stroke-width="1.5"
          fill="#ffad3f"
        />
        <circle cy="-4" r="2.4" fill="#ffd691" stroke="#311e1a" />
        <path d="M-2-2Q-4 0 -7-1" stroke="#ff7940" stroke-width="1.6" fill="none" />
      </g>
      <g id={key("field-grass")}>
        <path
          d="M-6 1l-1-2m2 2v-3m1 3 1-2m5-2-1-2m2 2 .3-2.5M4 3l2-2m-3 2V1"
          stroke="#283b28"
          stroke-width=".72"
          opacity=".65"
        />
        <path d="M-6 3h4m1-5h4M0 5h4" stroke="#efdf99" opacity=".65" stroke-width=".5" />
      </g>
      <g id={key("field-oak")}>
        <ellipse rx="5.6" ry="1.6" cx="1" cy="3" fill="#27342b" opacity=".5" />
        <path d="M.6 4 0-2m0 4 3-4" stroke="#382c23" stroke-width="1.25" />
        <path d="M-5-3Q-7-6-3-6Q-2-9 1-7Q5-7 4-4Q8-2 4 0Q-1 2-4 0Q-7-1-5-3" fill="#354932" />
        <path d="M-5-3Q-7-6-3-6Q-2-9 1-7Q-2-6 2-5Q-4-5 -3-2" fill="#8f9b4d" />
      </g>
      <g id={key("field-reeds")}>
        <path d="M-8 1q2-2 4-1M1 3q4-3 7-1M-4-3h4M-4 4h3" stroke="#d7cc94" stroke-width=".55" fill="none" />
        <path d="M-3 3l-1-3m2 3 .6-4m3-2 1-2m1 2 1-1" stroke="#34442f" stroke-width=".83" />
      </g>
      <g id={key("field-hedge")}>
        <path d="M-7 4C-5 0 1-1 6-5" stroke="#817952" stroke-width="2" fill="none" />
        <path d="M-7 4C-5 0 1-1 6-5" stroke="#cebf81" stroke-width="1.4" fill="none" />
        <use href={"#" + key("field-oak")} transform="translate(-4 -1) scale(.52)" />
      </g>
      <g id={key("field-furrows")}>
        <path
          d="M-9 2Q-4-1 -5-4M-6 4Q-1 1 -2-5M-3 5Q2 2 1-6M1 6Q6 1 4-5M5 6Q9 1 7-2"
          stroke="#dfcf89"
          fill="none"
          opacity=".4"
          stroke-width=".65"
        />
      </g>
    </defs>
  )
}

export function FieldMap(p: {
  game: SimulationSnapshot
  fr: boolean
  onCrossing: () => void
  focusBresme?: boolean
  onStory?: () => void
  onPlay?: () => void
  send: (command: FieldCommand) => void
}) {
  // The runtime uses axial coordinates. Render cells from that grid instead
  // of inferring safety from the modern villages' latitudes.
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const c = () => p.game.chapter!
  const f = () => c().field
  const access = () => p.game.bresmeAccess!
  const bubble = () => p.game.bubble
  const awaitingCrew = () => !p.game.roster.totalCrew
  const arriving = () => c().scene === "arrival"
  const incoming = () => c().crewArrival > 0
  // The worker owns both the countdown and the path. Do not start a
  // browser animation that can run ahead during a pause or reload.
  const partyStep = () =>
    Math.min(routeSteps(), Math.ceil((routeSteps() * c().crewArrival) / access().crewSeconds))
  const routeSteps = () => access().path.length - 1
  const storyStep = () => (arriving() ? "restore" : "recruit")
  const nextStory = () => p.game.chapterActions?.find((o) => o.action === storyStep())
  const playable = () => p.game.chapterActions?.find((o) => o.action === "play")?.enabled
  const cave = p.game.hexes.findIndex((h) => h.tileId === "tile.survivor_cave")
  const [picked, pick] = createSignal(
    f().walk?.path.at(-1) ??
      (cave >= 0 && (p.focusBresme || awaitingCrew())
        ? cave
        : p.game.hexes.findIndex((h) => h.distance === 1 && h.state !== "blocked")),
  )
  const cell = () => p.game.hexes[picked()]
  const plan = () => p.game.fieldPlans?.[picked()]
  const wild = () => !!plan()?.exposed
  // The recruitment corridor is distinct from a discretionary scouting
  // trip. A protected scouting detour must never imply access for settlers.
  const [scoutCave, showScout] = createSignal(false)
  const onRoad = () => picked() === cave && !scoutCave() && !f().walk
  const trace = createMemo(() => f().walk?.path ?? (onRoad() ? access().path : plan()?.path) ?? [])
  const here = () => {
    const walk = f().walk
    return walk?.path[walk.cursor]
  }
  const first = (exposed: boolean) => {
    const plans = p.game.fieldPlans
    if (!plans) return -1
    let best = -1
    for (const [i, route] of plans.entries()) {
      if (!route || route.exposed !== exposed || f().finds.includes(i)) continue
      if (best < 0 || route.seconds < plans[best]!.seconds) best = i
    }
    return best
  }
  const relay = () => f().relays.includes(picked())
  const room = () => 1 + c().chronicle.coils
  const ready = () => p.game.roster.heroAssigned && ["home", "departure", "retreat"].includes(c().scene)
  // Topology never changes during an expedition. Recompute just the boundary
  // edges when coverage changes, including every hole in the Bubble.
  const cells = p.game.hexes.map(({ q, r, tileId, distance }, i) => ({
    xy: hexCenter(q, r, pitch),
    kind: tileId.split(".").at(-1)!,
    distance,
    variant: Math.abs(q * 7 + r * 3 + i * 11) % 5,
    neighbours: directions.map(([dq, dr]) => p.game.hexes.findIndex((h) => h.q === q + dq && h.r === r + dr)),
  }))
  const home = cells.findIndex((h) => !h.distance)
  const [zoom, setZoom] = createSignal(false)
  const place = (i: number) => {
    const h = cells[i]
    if (h.kind === "base_core") return "Studio Echo"
    if (h.kind === "survivor_cave") return "Bresme"
    if (h.kind === "ridge_line") return text("Ridge", "Crête")
    if (h.kind === "river_shallows") return text("Bresme ford", "Gué de la Bresme")
    if (h.kind === "scrub_patch") return text("Gâtine thicket", "Fourré de Gâtine")
    if (h.kind === "mountain_wall") return text("Limestone cliff", "Falaise calcaire")
    if (h.kind !== "plains_open") return h.kind.replaceAll("_", " ")
    // Local details distinguish fields in the sketch. They all keep the
    // plains rule for movement, shelter and acoustic costs in the simulation.
    return [
      text("Meadow", "Prairie"),
      text("Reed bed", "Roseaux"),
      text("Old field", "Jachère"),
      text("Hedgerow", "Haie"),
      text("Oak grove", "Chênaie"),
    ][h.variant]
  }
  let grid!: SVGSVGElement
  const center = () => (incoming() && onRoad() ? access().path[partyStep()] : (here() ?? picked()))
  const at = (i: number) => "translate(" + cells[i].xy.join(" ") + ")"
  const shield = (i: number) => p.game.hexes[i]?.state === "stabilized"
  const perimeter = createMemo(() =>
    cells
      .map(({ xy: [x, y], neighbours }, i) =>
        !shield(i)
          ? ""
          : neighbours
              .map((n, k) => {
                if (shield(n)) return ""
                const a = corners[k],
                  b = corners[(k + 1) % 6]
                return "M" + (x + a[0]) + "," + (y + a[1]) + "L" + (x + b[0]) + "," + (y + b[1])
              })
              .join(""),
      )
      .join(""),
  )
  const legs = createMemo(() =>
    trace()
      .slice(1)
      .map((id, i) => {
        const from = trace()[i]
        const covered = onRoad() ? i < access().protectedSteps : shield(id) && shield(from)
        return { from, id, covered, points: cells[from].xy.join(",") + " " + cells[id].xy.join(",") }
      }),
  )
  const coverage = (i: number) =>
    p.game.hexes[i].state === "blocked"
      ? text("Impassable", "Infranchissable")
      : shield(i)
        ? text("Covered", "À l’abri")
        : f().layers[i] === 255
          ? text("Acoustic shadow", "Ombre acoustique")
          : text("Outside the Bubble", "Hors de la Bulle")
  const hero = createMemo(() => {
    const { q, r } = p.game.heroMap
    return here() ?? p.game.hexes.findIndex((h) => h.q === q && h.r === r)
  })
  const describe = (i: number) => {
    const h = p.game.hexes[i]
    return [
      place(i) + " (" + h.q + ", " + h.r + ")",
      coverage(i),
      f().finds.includes(i) ? text("Searched", "Fouillé") : "",
      f().relays.includes(i) ? text("Relay", "Relais") : "",
      hero() === i ? text("Hero", "Héros") : "",
    ]
      .filter(Boolean)
      .join(" · ")
  }
  const browse = (i: number) => {
    if (i < 0 || f().walk) return
    showScout(false)
    pick(i)
  }
  const navigate = (e: KeyboardEvent) => {
    if (e.key === "+" || e.key === "-" || e.key === "Escape") {
      setZoom(e.key === "+")
      e.preventDefault()
      return
    }
    if (f().walk) return
    const tile = cells[picked()]
    // Left/right follow the east-west axis. Up/down alternate diagonals
    // around the meridian, with Shift choosing the opposite diagonal.
    const east = e.shiftKey ? tile.xy[0] > 0 : tile.xy[0] <= 0
    const keys: Record<string, number[]> = {
      ArrowRight: [0],
      ArrowLeft: [3],
      ArrowUp: east ? [5, 4] : [4, 5],
      ArrowDown: east ? [1, 2] : [2, 1],
    }
    const candidates = keys[e.key]
    if (!candidates && e.key !== "Home" && e.key !== "End") return
    const choice =
      e.key === "Home"
        ? home
        : e.key === "End"
          ? cave
          : (candidates.map((n) => tile.neighbours[n]).find((id) => id >= 0) ?? -1)
    e.preventDefault()
    browse(choice)
  }
  const corridor = () => {
    const a = access()
    if (incoming()) return text("Two survivors are on their way.", "Deux survivants sont en route.")
    if (arriving())
      return text("Restore Studio Echo to contact Bresme.", "Restaure le Studio pour joindre la Bresme.")
    if (!awaitingCrew()) {
      if (hero() === cave) return text("Your Hero is at Bresme.", "Ton héros est à la Bresme.")
      if (!a.recruitReady)
        return (
          text("Cover the route to ring ", "Protège le trajet jusqu’à l’anneau ") +
          a.requiredRing +
          text(" for the next expedition.", " avant la prochaine expédition.")
        )
      return a.travelReady
        ? text("Bresme is within reach.", "La Bresme est à portée.")
        : text("Recover at the Studio before leaving.", "Récupère au Studio avant de partir.")
    }
    if (a.recruitReady)
      return nextStory()?.enabled
        ? text("The survivors can cross now.", "Les survivants peuvent traverser.")
        : text("Path open. Save ", "Voie ouverte. Stocke ") +
            nextStory()?.bass +
            text(" Bassline to recruit.", " Basses pour recruter.")
    return (
      text("Recruit at ring ", "Recrute à l’anneau ") +
      a.requiredRing +
      " · " +
      price(a.recruitmentBass) +
      text(" Bassline", " Basses")
    )
  }
  return (
    <section class="field">
      <div class="field-scape">
        <div class="field-title">
          <div>
            <strong>
              {text("Bubble", "Bulle")} · {text("Ring", "Anneau")} {bubble().stabilizedRing}/{WORLD_RADIUS}
            </strong>
            <span data-field="threshold">
              {bubble().targetRing < bubble().stabilizedRing
                ? text("Shrinking in ", "Contraction dans ") + Math.ceil(bubble().holdSecondsRemaining) + "s"
                : bubble().stabilizedRing >= WORLD_RADIUS
                  ? text("Full reach", "Portée maximale")
                  : text("Next at ", "Suivant à ") + price(access().nextBass) + text(" Bassline", " Basses")}
            </span>
          </div>
          <button type="button" class="field-road" data-field="road" onClick={() => p.onCrossing()}>
            {text("Road log", "Carnet")}{" "}
            <svg
              aria-hidden="true"
              viewBox="0 0 14 14"
              width="13"
              height="13"
              stroke="currentColor"
              fill="none"
              stroke-width="1.6"
            >
              <path d="M2 12 12 2M4 2h8v8" />
            </svg>
          </button>
          <button
            type="button"
            data-field="zoom"
            aria-pressed={zoom()}
            aria-label={
              zoom()
                ? text("Show whole map", "Voir toute la carte")
                : text("Zoom on selection", "Agrandir la sélection")
            }
            onClick={() => setZoom(!zoom())}
          >
            <svg
              width="23"
              height="23"
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="M15 15 21 21M7 10h6" />
              {!zoom() && <path d="M10 7v6" />}
            </svg>
          </button>
        </div>
        <div class="field-progress" style={{ "--rings": WORLD_RADIUS }} aria-hidden="true">
          <div
            style={{
              width: (100 * (bubble().stabilizedRing + bubble().frontierProgress)) / WORLD_RADIUS + "%",
            }}
          />
        </div>
        <svg
          viewBox={
            zoom() ? [cells[center()].xy[0] - 43, cells[center()].xy[1] - 39, 86, 78].join(" ") : fullView
          }
          class="grid"
          ref={grid}
          role="group"
          tabindex="0"
          onKeyDown={navigate}
          aria-label={text(
            "Bubble coverage. Arrow keys inspect hexes, Shift changes diagonal. Home for Studio, End for Bresme. + and − change scale.",
            "Bulle. Flèches pour explorer, Maj pour changer de diagonale. Début pour le Studio, Fin pour la Bresme. + et − pour zoomer.",
          )}
        >
          <Landmarks />
          <g pointer-events="none" aria-hidden="true">
            <circle r="155" fill="url(#mist)" />
            {Array.from({ length: 18 }, (_, i) => (
              <ellipse
                rx={110 + i * 3}
                ry={62 + i * 2.7}
                transform={"rotate(" + (-31 + i * 0.6) + ")"}
                fill="none"
                stroke="#e9dd9e"
                stroke-width=".28"
                opacity=".16"
              />
            ))}
          </g>
          <Index each={p.game.hexes}>
            {(tile, i) => {
              const h = cells[i]
              const natural =
                h.kind === "plains_open"
                  ? ["field-grass", "field-reeds", "field-furrows", "field-hedge", "field-oak"][h.variant]
                  : h.kind
              return (
                <g
                  data-hex={i}
                  data-q={tile().q}
                  data-r={tile().r}
                  role="button"
                  aria-label={describe(i)}
                  aria-pressed={picked() === i}
                  aria-disabled={!!f().walk}
                  classList={{
                    chosen: i === picked(),
                    shadow: f().layers[i] === 255 && tile().state !== "blocked",
                    way: trace().includes(i),
                    danger: onRoad()
                      ? trace().indexOf(i) > access().protectedSteps
                      : (f().walk?.exposed ?? wild()),
                  }}
                  onClick={() => browse(i)}
                  transform={at(i)}
                >
                  <title>{describe(i)}</title>
                  <path
                    class={tile().state}
                    d={hex}
                    style={{
                      fill:
                        tile().state === "blocked"
                          ? "#333e3e"
                          : shield(i)
                            ? inks[h.variant]
                            : dusk[h.variant],
                    }}
                  />
                  <use href="#field-basis" pointer-events="none" />
                  <use
                    href={"#" + natural}
                    transform="scale(.86)"
                    pointer-events="none"
                    opacity={shield(i) || h.kind !== "plains_open" ? 1 : 0.62}
                  />
                  <Show when={f().layers[i] === 255 && tile().state !== "blocked"}>
                    <path d={hex} style="fill:url(#shadow-lines);stroke:none" />
                  </Show>
                </g>
              )
            }}
          </Index>
          <g class="field-trace" pointer-events="none" aria-hidden="true">
            <path d={perimeter()} class="field-shield" />
            <path d={perimeter()} class="field-rim" />
            <Index each={legs()}>
              {(leg) => (
                <g class="field-leg" classList={{ protected: leg().covered }}>
                  <polyline points={leg().points} stroke="#172021" stroke-width="4" fill="none" />
                  <polyline
                    points={leg().points}
                    stroke="currentColor"
                    stroke-width="2.1"
                    fill="none"
                    stroke-dasharray={leg().covered ? "none" : "3.5 1.5"}
                  />
                  <circle
                    transform={at(leg().from)}
                    r={2.2}
                    fill="currentColor"
                    stroke="#13211d"
                    stroke-width="1"
                  />
                </g>
              )}
            </Index>
            <Index each={f().finds}>
              {(id) => (
                <g transform={at(id())}>
                  <circle r="5" fill="#152728" />
                  <path class="visited" d="M-3 0l2 2 4-5" />
                </g>
              )}
            </Index>
            <Index each={f().relays}>
              {(id) => (
                <g transform={at(id())}>
                  <circle
                    cx="5"
                    cy="-4"
                    r="3"
                    stroke="#162b26"
                    fill={f().powered.includes(id()) ? "#acfceb" : "#d3a585"}
                  />
                  <path d="M5-5v7" stroke="#19201c" stroke-width="1.2" />
                </g>
              )}
            </Index>
            <path class="field-chosen" transform={at(picked())} d={hex} />
            <circle
              class="field-marker"
              cx={cells[picked()].xy[0]}
              cy={cells[picked()].xy[1]}
              r="1.6"
              fill="#fff5a8"
              stroke="#392c21"
              stroke-width=".82"
              opacity={f().finds.includes(picked()) ? 0 : 1}
            />
            <Show when={hero() >= 0}>
              <use
                href="#field-walker"
                class="hiker"
                transform={
                  at(hero()) +
                  (hero() === home || hero() === cave ? " translate(6 -5) scale(1.22)" : " scale(1.45)")
                }
              />
            </Show>
            <Show when={incoming()}>
              <g data-field="crew" transform={at(access().path[partyStep()])}>
                <circle r="9" stroke="#1b2c2d" stroke-width="1.5" fill="#b3f4db" />
                <use href="#field-walker" transform="translate(-2.9 1) scale(.93)" />
                <use href="#field-walker" transform="translate(2.8 -1) scale(.86)" />
              </g>
            </Show>
            <Show when={!zoom()}>
              <g class="field-scale" transform={`translate(${-xEdge + 7} ${yEdge - 11})`}>
                <line x2={pitch} stroke="currentColor" stroke-width="1.5" />
                <line y1="-3" y2="2" stroke="currentColor" stroke-width="1.5" />
                <line x1={pitch} x2={pitch} y1="-3" y2="2" stroke="currentColor" stroke-width="1.5" />
                <text x="0" y="-6" fill="currentColor">
                  {HEX_KM} km
                </text>
              </g>
              <text class="field-place" x={cells[home].xy[0]} y={cells[home].xy[1] + 19}>
                Studio Echo
              </text>
              <Show when={cave >= 0}>
                <text class="field-place" x={cells[cave].xy[0] - 10} y={cells[cave].xy[1] - 16}>
                  Bresme
                </text>
              </Show>
            </Show>
          </g>
        </svg>
      </div>
      <div class="survey">
        <Show when={onRoad()}>
          <section class="field-corridor" data-field="bresme">
            <h2>{text("Bresme path", "Route de Bresme")}</h2>
            <div class="field-distance">
              {routeSteps()} {text("hexes", "cases")} · {routeSteps() * HEX_KM} km · {access().hours} h
            </div>
            <div class="field-protection">
              <span>
                {text("Covered", "À l’abri")} {access().protectedSteps}/{routeSteps()}
              </span>
              <span>
                {text("Exposed", "À découvert")} {access().exposedSteps} · {text("crew max", "max.")}{" "}
                {access().safeLimit}
              </span>
            </div>
            <p>
              <span role="status">{corridor()}</span>{" "}
              <Show when={incoming()}>
                <span data-field="arrival">{Math.ceil(c().crewArrival)} s</span>
              </Show>
            </p>
            <div class="field-decisions">
              <Show when={awaitingCrew() && !incoming() && !nextStory()?.enabled && p.onPlay}>
                <button
                  class="action gold"
                  disabled={!playable()}
                  data-field="play"
                  onClick={() => p.onPlay?.()}
                >
                  {text("Play a phrase", "Jouer une phrase")}
                  <Show when={c().cooldown > 0}>
                    <span>{Math.ceil(c().cooldown)} s</span>
                  </Show>
                </button>
              </Show>
              <Show when={p.onStory}>
                <button
                  class="action"
                  classList={{ gold: awaitingCrew() && nextStory()?.enabled }}
                  data-field="story"
                  onClick={() => p.onStory?.()}
                >
                  {nextStory()?.enabled
                    ? arriving()
                      ? text("Repair in Story", "Réparer dans Récit")
                      : text("Recruit in Story", "Recruter dans Récit")
                    : text("Story", "Récit")}{" "}
                  →
                </button>
              </Show>
              <Show when={ready() && plan() && !f().finds.includes(cave)}>
                <button class="action" data-field="scout-cave" onClick={() => showScout(true)}>
                  {text("Plan a search", "Préparer une fouille")}
                </button>
              </Show>
            </div>
          </section>
        </Show>
        <Show when={!f().walk}>
          <div class="field-picks">
            <select
              aria-label={text("Search location", "Lieu de recherche")}
              onChange={(e) => browse(+e.currentTarget.value)}
            >
              <Index each={p.game.hexes}>
                {(_, i) => (
                  <option value={i} selected={picked() === i}>
                    ({p.game.hexes[i].q}, {p.game.hexes[i].r}) {place(i)}{f().finds.includes(i) ? " ✓" : ""}
                  </option>
                )}
              </Index>
            </select>
            <button data-pick="covered" disabled={first(false) < 0} onClick={() => browse(first(false))}>
              {text("Nearest safe", "À l’abri")}
            </button>
            <button data-pick="frontier" disabled={first(true) < 0} onClick={() => browse(first(true))}>
              {text("Nearest wild", "À découvert")}
            </button>
          </div>
          <Show when={!onRoad()}>
            <div class="field-readout" role="status">
              <Show
                when={plan()}
                fallback={
                  <small>
                    {cell().distance === 0
                      ? text("Home · select a destination", "Refuge · choisis un lieu")
                      : coverage(picked()) + " · " + text("No route", "Aucun trajet")}
                  </small>
                }
              >
                {(route) => (
                  <div class="field-route" classList={{ exposed: route().exposed }}>
                    <span class="field-place-read">{place(picked())} · </span>
                    {f().layers[picked()] === 255 ? coverage(picked()) + " · " : ""}
                    {route().exposed ? text("Exposed", "Exposé") : text("Covered", "À l’abri")} ·{" "}
                    {route().path.length - 1} {text("hex", "cases")} · {(route().path.length - 1) * HEX_KM} km
                    <span class="field-duration">
                      {duration(route().seconds)} {text("round trip", "aller-retour")}
                    </span>
                  </div>
                )}
              </Show>
            </div>
          </Show>
        </Show>
        <Show
          when={f().walk}
          fallback={
            <Show
              when={ready() && !onRoad()}
              fallback={
                <Show when={!onRoad()}>
                  <small>
                    {text(
                      "The Hero must be home with a crew.",
                      "Le héros doit être au Studio avec une équipe.",
                    )}
                  </small>
                </Show>
              }
            >
              {/* Replacing the actual button prevents a covered pointer-down
                  from becoming an exposed departure on pointer-up. */}
              <Show when={plan() && (wild() ? "wild" : "safe")} keyed>
                {(consent) => (
                  <Show
                    when={!f().finds.includes(picked())}
                    fallback={<small>{text("Already searched this cycle.", "Déjà fouillé ce cycle.")}</small>}
                  >
                    <button
                      class="action"
                      data-field="walk"
                      classList={{ risky: wild() }}
                      onClick={() => p.send({ walk: { cell: picked(), exposed: consent === "wild" } })}
                    >
                      <span>
                        <strong>
                          {wild()
                            ? text("Risk the Silence", "Braver le Silence")
                            : text("Scout under cover", "Explorer à l’abri")}{" "}
                          · +{plan()?.cargo}{" "}
                          {text(
                            plan()?.cargo === 1 ? "memory" : "memories",
                            plan()?.cargo === 1 ? "souvenir" : "souvenirs",
                          )}
                        </strong>
                        <small>
                          {wild()
                            ? text(
                                "Forced return possible. Collapse on return costs cargo and leaves a scar. Pauses offline.",
                                "Retour forcé possible. Effondrement au retour · butin perdu et cicatrice. Pause hors ligne.",
                              )
                            : text(
                                "Safe route · returns if the Bubble shrinks. No wild bonus.",
                                "Trajet sûr · retour si la Bulle se rétracte. Pas de prime.",
                              )}
                        </small>
                      </span>
                    </button>
                  </Show>
                )}
              </Show>
            </Show>
          }
        >
          {(w) => (
            <div>
              <strong>
                {place(w().path.at(-1)!)} ·{" "}
                {w().forced
                  ? text("Forced return", "Retour forcé")
                  : w().returning
                    ? text("Heading home", "Retour")
                    : text("Searching", "Recherche")}{" "}
                · {w().cursor} / {w().path.length - 1}
              </strong>
              <Show when={!w().returning}>
                <button class="plain" data-field="recall" onClick={() => p.send("recall")}>
                  {text("Recall Hero", "Rappeler le héros")}
                </button>
              </Show>
            </div>
          )}
        </Show>
        <Show when={!onRoad() && !f().walk}>
          <button data-field="focus-bresme" class="field-access" onClick={() => browse(cave)}>
            Bresme · {access().protectedSteps}/{routeSteps()} {text("covered", "à l’abri")} →
          </button>
        </Show>
        <small class="field-stat">
          {text("Covered", "Couvertes")} {bubble().stabilizedHexes} / {p.game.hexes.length} ·{" "}
          {text("Exposure", "Exposition")} {Math.round(p.game.heroSurvival.viralLoadRatio * 100)}% ·{" "}
          {text("Scars", "Cicatrices")} {p.game.heroSurvival.echoScars}
        </small>
        <Show when={!f().walk && f().last}>
          {(result) => (
            <small class="field-last" role="status">
              {result().forced
                ? text("Forced return", "Retour forcé")
                : text("Last search", "Dernière sortie")}{" "}
              · {place(result().cell)} · +{result().cargo}{" "}
              {text(
                result().cargo === 1 ? "memory" : "memories",
                result().cargo === 1 ? "souvenir" : "souvenirs",
              )}
            </small>
          )}
        </Show>
        <Show when={!f().walk && f().finds.length}>
          <details class="field-guide finds">
            <summary>
              {text("Discoveries", "Découvertes")} · {f().finds.length}
            </summary>
            <Index each={f().finds}>
              {(id) => (
                <button
                  type="button"
                  onClick={() => {
                    browse(id())
                    setZoom(true)
                    grid.focus()
                    grid.scrollIntoView({ block: "center" })
                  }}
                >
                  {describe(id())}
                </button>
              )}
            </Index>
          </details>
        </Show>
        <Show when={!f().walk && !awaitingCrew()}>
          <button
            class="action"
            data-field="relay"
            disabled={
              !relay() &&
              (cell().state !== "stabilized" ||
                !cell().distance ||
                !p.game.roster.totalCrew ||
                f().relays.length >= room() ||
                p.game.resources.chorus < 6)
            }
            onClick={() => p.send({ relay: picked() })}
          >
            <span>
              <strong>
                {relay() ? text("Remove relay", "Retirer le relais") : text("Place relay", "Poser un relais")}{" "}
                · {f().relays.length}/{room()}
              </strong>
              <small>
                {relay()
                  ? f().powered.includes(picked())
                    ? text("Powered", "Alimenté")
                    : text("Disconnected · store more sound", "Hors réseau · stocke plus de son")
                  : text("6 Chorus · covered hex · live crew", "6 Chœur · case protégée · équipe")}
              </small>
            </span>
          </button>
          <small>
            {text(
              "Relays share the field budget and cost 0.012 Chorus/s each. More slots in Reels.",
              "Les relais partagent la Bulle et coûtent 0,012 Chœur/s chacun. Autres places dans Bandes.",
            )}
          </small>
        </Show>
      </div>
      <details class="field-guide">
        <summary>{text("How the Bubble travels", "Portée et obstacles")}</summary>
        <p>
          {text(
            "The mint outline encloses covered ground. Solid mint paths are protected. Dashed amber paths cross exposed ground. Peaks block travel. Stripes mark acoustic shadows. A tick marks a site already searched.",
            "Le liseré turquoise délimite la Bulle. Les traits pleins indiquent les tronçons à l’abri, les pointillés orange les tronçons exposés. Les pics bloquent le passage. Les hachures signalent les ombres acoustiques, les coches les fouilles déjà faites.",
          )}
        </p>
        <p>
          {text("Each hex spans ", "Chaque case représente ")}
          {HEX_KM} km. {text("Survivors can cross up to ", "Les survivants peuvent parcourir au maximum ")}
          {access().safeLimit}{" "}
          {text("unprotected hexes to reach the Bubble.", "cases à découvert pour atteindre la Bulle.")}{" "}
          {text("Farthest covered ring", "Dernier anneau atteint")} · {bubble().reachFromBase}.
        </p>
        <p>
          {text(
            "Stored Bassline pushes the field across the terrain. Harmonics make it travel further. Spending can shrink it after a 10-second hold.",
            "Les Basses stockées étendent la Bulle sur le terrain. Les Harmoniques renforcent la portée. Une dépense peut la réduire après 10 secondes.",
          )}
        </p>
      </details>
      <details class="field-guide">
        <summary>{text("Before the Silence", "Avant le Silence")}</summary>
        <p>
          {text(
            "Modern villages near the two sites. The game uses hex distances for travel and protection.",
            "Les communes proches des deux sites. Le trajet et la protection se mesurent en cases.",
          )}
        </p>
        {TOURAINE.map((t) => (
          <div class="places">
            <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/relation/" + t.relation}>
              {t.name} ↗
            </a>
            <a target="_blank" rel="noreferrer" href={"https://www.wikidata.org/wiki/" + t.wikidata}>
              {t.wikidata}
            </a>
            <small>
              {t.lat.toFixed(5)}° N · {t.lon.toFixed(5)}° E
            </small>
          </div>
        ))}
        <a class="source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors · ODbL
        </a>
      </details>
    </section>
  )
}
