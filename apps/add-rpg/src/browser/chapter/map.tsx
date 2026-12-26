import { createMemo, createSignal, Index, Show } from "solid-js"
import { TOURAINE, type FieldCommand, type SimulationSnapshot } from "@aedventure/add-runtime-client"

import "./field.css"

// Flat-topped axial coordinates. Compress only the vertical dimension of this
// sketch. The same transform places every tile, frontier, marker and route.
const hx = (q: number) => q * 17.32
const hy = (q: number, r: number) => (r + q / 2) * 16.8
const corners = [
  [11.55, 0],
  [5.775, 8.4],
  [-5.775, 8.4],
  [-11.55, 0],
  [-5.775, -8.4],
  [5.775, -8.4],
]
const directions = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
]
const hex = "M" + corners.join(" ") + "Z"
const inks = ["#9da664", "#a4ad70", "#9cab78", "#a8ae72", "#9fa56a"]
const dusk = ["#525b4a", "#535847", "#5d614b", "#515949", "#59604b"]
function Landmarks() {
  return (
    <defs>
      <radialGradient id="mist">
        <stop stop-color="#647965" />
        <stop offset=".73" stop-color="#293d38" />
        <stop offset="1" stop-color="#142326" />
      </radialGradient>
      <linearGradient id="bank" x2="0" y2="1">
        <stop stop-color="#cfdcb8" stop-opacity=".24" />
        <stop offset="1" stop-color="#011817" stop-opacity=".28" />
      </linearGradient>
      <pattern
        id="shadow-lines"
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(32)"
      >
        <rect width="1" height="4" fill="#192328" opacity=".7" />
      </pattern>
      <pattern id="field-fleck" width="22" height="18" patternUnits="userSpaceOnUse">
        <path d="M1 4h3m8 7h3m-8 3h1m8-11h1m-4 3h2" stroke="#fef3b6" opacity=".25" stroke-width=".34" />
        <path d="M0 9h3m7-7h4m-9 4h2m12 6h2" stroke="#171819" opacity=".27" stroke-width=".45" />
      </pattern>
      <g id="field-basis">
        <path d={hex} fill="url(#bank)" stroke="#d0cc90" stroke-opacity=".16" stroke-width=".34" />
        <path d={hex} fill="url(#field-fleck)" stroke="none" />
      </g>
      <g id="field-pine">
        <ellipse cy="3" rx="3.3" ry="1.3" fill="#142c2b" opacity=".6" />
        <path d="M0 4V0" stroke="#302221" stroke-width="1" />
        <path d="M0-6 -2.2-2 -1.2-2 -3 .3 -1.8 .2 -3.4 2.4 3 2 1.5 .2 2.6.1 1-2.2 2-2Z" fill="#142f2b" />
        <path d="M0-6 -2.2-2 -1.2-2 -3 .3 -1.8 .2 -3.4 2.4 -.8 1.3Z" fill="#78955d" />
      </g>
      <g id="scrub_patch">
        <use href="#field-pine" x="-4" y="-2" />
        <use href="#field-pine" x="3.6" y="-3" />
        <use href="#field-pine" transform="translate(-.6 1.6) scale(1.34)" />
        <use href="#field-pine" x="5.6" y="2" />
      </g>
      <g id="mountain_wall">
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
      <g id="ridge_line">
        <path d="M-10 4Q-4-7 1-2L5-5 10 2" fill="#35573d" stroke="#a8ac64" />
      </g>
      <g id="river_shallows">
        <path d="M-10-4.9C-4-3 -3 3 9.5 4.7" fill="none" stroke="#b3bb8a" stroke-width="6.8" />
        <path d="M-10-4.9C-4-3 -3 3 9.5 4.7" fill="none" stroke="#437f86" stroke-width="5.1" />
        <path d="M-7-4q3 .3 4 2m.4 2q2.8 2 5 2m1.5 2 3 .3" fill="none" stroke="#b1ece9" stroke-width=".83" />
      </g>
      <g id="base_core">
        <ellipse rx="9" ry="4" cy="3" fill="#18261d" />
        <path d="M-8 4V-2L-3-7 3-2V4Z" fill="#eece86" stroke="#291f1d" />
        <path d="M-9-2 -3-8H4L9-2H2L-3-6 -8-1Z" fill="#aa482e" stroke="#342220" />
        <path d="M2-2H8V4H2Z" fill="#633625" />
        <path d="M-5 4V-1H-2V4" fill="#432b21" />
        <path d="M3 .3h3" stroke="#fff195" stroke-width="2" />
        <path d="M-6-4V-12M-8-10h4" stroke="#fff2b0" stroke-width=".8" />
      </g>
      <g id="survivor_cave">
        <path d="M-10 5 -8-3 -4-8 3-7 7-4 9 4Z" fill="#ddbc8b" stroke="#342c26" />
        <path d="M-6 5Q-4-11 3-3L6 5Z" fill="#121c1d" />
        <path d="M-6-2 -4-6 3-5" fill="none" stroke="#fff2c0" />
        <path d="M-2 4Q0-3 2 4Z" fill="#ffb365" />
      </g>
      <g id="field-walker">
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
      <g id="field-grass">
        <path
          d="M-6 1l-1-2m2 2v-3m1 3 1-2m5-2-1-2m2 2 .3-2.5M4 3l2-2m-3 2V1"
          stroke="#283b28"
          stroke-width=".72"
          opacity=".65"
        />
        <path d="M-6 3h4m1-5h4M0 5h4" stroke="#efdf99" opacity=".65" stroke-width=".5" />
      </g>
      <g id="field-oak">
        <ellipse rx="5.6" ry="1.6" cx="1" cy="3" fill="#27342b" opacity=".5" />
        <path d="M.6 4 0-2m0 4 3-4" stroke="#382c23" stroke-width="1.25" />
        <path d="M-5-3Q-7-6-3-6Q-2-9 1-7Q5-7 4-4Q8-2 4 0Q-1 2-4 0Q-7-1-5-3" fill="#354932" />
        <path d="M-5-3Q-7-6-3-6Q-2-9 1-7Q-2-6 2-5Q-4-5 -3-2" fill="#8f9b4d" />
      </g>
      <g id="field-reeds">
        <path d="M-8 1q2-2 4-1M1 3q4-3 7-1M-4-3h4M-4 4h3" stroke="#d7cc94" stroke-width=".55" fill="none" />
        <path d="M-3 3l-1-3m2 3 .6-4m3-2 1-2m1 2 1-1" stroke="#34442f" stroke-width=".83" />
      </g>
      <g id="field-hedge">
        <path d="M-7 4C-5 0 1-1 6-5" stroke="#817952" stroke-width="2" fill="none" />
        <path d="M-7 4C-5 0 1-1 6-5" stroke="#cebf81" stroke-width="1.4" fill="none" />
        <use href="#field-oak" transform="translate(-4 -1) scale(.52)" />
      </g>
      <g id="field-furrows">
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
  send: (command: FieldCommand) => void
}) {
  // The runtime uses axial coordinates. Render cells from that grid instead
  // of inferring safety from the modern villages' latitudes.
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const c = () => p.game.chapter!
  const f = () => c().field
  const [picked, pick] = createSignal(
    f().walk?.path.at(-1) ?? p.game.hexes.findIndex((h) => h.distance === 1 && h.state !== "blocked"),
  )
  const cell = () => p.game.hexes[picked()]
  const plan = () => p.game.fieldPlans?.[picked()]
  const wild = () => !!plan()?.exposed
  const trace = createMemo(() => f().walk?.path ?? plan()?.path ?? [])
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
    x: hx(q),
    y: hy(q, r),
    kind: tileId.split(".").at(-1)!,
    distance,
    variant: Math.abs(q * 7 + r * 3 + i * 11) % 5,
    neighbours: directions.map(([dq, dr]) => p.game.hexes.findIndex((h) => h.q === q + dq && h.r === r + dr)),
  }))
  const home = cells.findIndex((h) => !h.distance)
  const cave = cells.findIndex((h) => h.kind === "survivor_cave")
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
  const center = () => here() ?? picked()
  const at = (i: number) => "translate(" + cells[i].x + " " + cells[i].y + ")"
  const shield = (i: number) => p.game.hexes[i]?.state === "stabilized"
  const perimeter = createMemo(() =>
    cells
      .map(({ x, y, neighbours }, i) =>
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
  const path = createMemo(() =>
    trace()
      .map((i) => cells[i].x + "," + cells[i].y)
      .join(" "),
  )
  const coverage = (i: number) =>
    p.game.hexes[i].state === "blocked"
      ? text("Impassable", "Infranchissable")
      : shield(i)
        ? text("Covered", "À l’abri")
        : f().layers[i] === 255
          ? text("Acoustic shadow", "Ombre acoustique")
          : text("Outside the Bubble", "Hors de la Bulle")
  const hero = () => here() ?? (ready() || !p.game.roster.totalCrew ? home : undefined)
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
    pick(i)
  }
  const navigate = (e: KeyboardEvent) => {
    if (e.key === "+" || e.key === "-" || e.key === "Escape") {
      setZoom(e.key === "+")
      e.preventDefault()
      return
    }
    if (f().walk) return
    const dir = e.key === "ArrowUp" ? 4 : e.key === "ArrowDown" ? 1 : -1
    const horizontal = e.key === "ArrowLeft" || e.key === "ArrowRight"
    if (dir === -1 && !horizontal && e.key !== "Home") return
    const here = cells[picked()]
    const side = e.key === "ArrowRight" ? [0, 5] : [2, 3]
    const direction = here.y <= 0 ? side : side.reverse()
    const choice =
      e.key === "Home"
        ? home
        : horizontal
          ? (direction.map((i) => here.neighbours[i]).find((i) => i >= 0) ?? -1)
          : here.neighbours[dir]
    e.preventDefault()
    browse(choice)
  }
  return (
    <section class="field">
      <div class="field-scape">
        <div class="field-title">
          <div>
            <strong>
              {text("Bubble", "Bulle")} · {text("Ring", "Anneau")} {p.game.bubble.reachFromBase}
            </strong>
            <span>
              {p.game.bubble.targetRing < p.game.bubble.stabilizedRing
                ? text("Shrinking in ", "Contraction dans ") +
                  Math.ceil(p.game.bubble.holdSecondsRemaining) +
                  "s"
                : Math.floor(p.game.bubble.frontierProgress * 100) +
                  text("% to next ring", "% avant le prochain")}
            </span>
          </div>
          <button type="button" class="field-road" data-field="road" onClick={() => p.onCrossing()}>
            {text("Bresme road", "Route de Bresme")}{" "}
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
        <svg
          viewBox={
            zoom() ? cells[center()].x - 43 + " " + (cells[center()].y - 39) + " 86 78" : "-121 -112 242 224"
          }
          class="grid"
          ref={grid}
          role="group"
          tabindex="0"
          onKeyDown={navigate}
          aria-label={text(
            "Bubble coverage. Arrow keys inspect a hex, + and − change scale.",
            "Bulle. Les flèches explorent la carte, + et − changent d’échelle.",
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
                  role="button"
                  aria-label={describe(i)}
                  aria-pressed={picked() === i}
                  aria-disabled={!!f().walk}
                  classList={{
                    chosen: i === picked(),
                    shadow: f().layers[i] === 255 && tile().state !== "blocked",
                    way: trace().includes(i),
                    danger: f().walk?.exposed ?? wild(),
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
            <polyline points={path()} stroke="#271e19" stroke-width="3.3" fill="none" />
            <polyline
              points={path()}
              stroke={(f().walk?.exposed ?? wild()) ? "#ff9259" : "#fff7b2"}
              stroke-width="1.9"
              fill="none"
              stroke-dasharray={(f().walk?.exposed ?? wild()) ? "3.3 1.5" : "none"}
            />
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
              cx={cells[picked()].x}
              cy={cells[picked()].y}
              r="1.6"
              fill="#fff5a8"
              stroke="#392c21"
              stroke-width=".82"
              opacity={f().finds.includes(picked()) ? 0 : 1}
            />
            <Show when={hero() !== undefined}>
              <use
                href="#field-walker"
                class="hiker"
                transform={
                  at(here() ?? home) +
                  ((here() ?? home) === home ? " translate(6 -5) scale(1.22)" : " scale(1.45)")
                }
              />
            </Show>
            <Show when={!zoom()}>
              <text class="field-place" x={cells[home].x} y={cells[home].y + 12}>
                Studio Echo
              </text>
              <Show when={cave >= 0}>
                <text class="field-place" x={cells[cave].x - 7} y={cells[cave].y + 20}>
                  Bresme
                </text>
              </Show>
            </Show>
          </g>
        </svg>
      </div>
      <div class="survey">
        <Show when={!f().walk}>
          <div class="field-picks">
            <select
              aria-label={text("Search location", "Lieu de recherche")}
              onChange={(e) => browse(+e.currentTarget.value)}
            >
              <Index each={p.game.hexes}>
                {(_, i) => (
                  <option value={i} selected={picked() === i}>
                    {place(i)} ({p.game.hexes[i].q}, {p.game.hexes[i].r}){f().finds.includes(i) ? " ✓" : ""}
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
                  {route().path.length - 1} {text("hex", "hex.")} · ~{route().seconds}s{" "}
                  {text("round trip", "aller-retour")}
                </div>
              )}
            </Show>
          </div>
        </Show>
        <Show
          when={f().walk}
          fallback={
            <Show
              when={ready()}
              fallback={
                <small>
                  {text(
                    "The Hero must be home with a crew.",
                    "Le héros doit être au Studio avec une équipe.",
                  )}
                </small>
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
        <small class="field-stat">
          {text("Covered", "Couvertes")} {p.game.bubble.stabilizedHexes} / {p.game.hexes.length} ·{" "}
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
        <Show when={!f().walk}>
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
            "Inside the mint outline the Bubble covers golden fields. Black peaks block travel. Stripes mark acoustic shadows. The outlined path shows the entire crossing, including gaps in protection. A tick marks a site already searched.",
            "Le liseré turquoise délimite les champs dorés sous la Bulle. Les pics noirs bloquent le passage. Les hachures signalent les ombres acoustiques. Le trajet surligné tient compte des zones sans protection. Une coche marque un site déjà fouillé.",
          )}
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
            "Modern villages near the two sites. The six-hex journey is fictional.",
            "Les communes proches des deux sites. Le trajet de six cases est fictif.",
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
