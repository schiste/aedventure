import { createSignal, Index, Show } from "solid-js"
import {
  REGION_HOLDERS,
  REGION_PLACES,
  type Region,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { center, corners, directions, HEX_KM, outline, WORLD_RADIUS } from "./world-hex"
import { Landmarks } from "./map"

// The atlas projects the exact worker grid at the same pitch in every direction.
const pitch = 20
const edges = corners(pitch)
const width = (2 * WORLD_RADIUS + 2) * pitch
const height = (WORLD_RADIUS * Math.sqrt(3) + 2) * pitch
const tile = outline(pitch)
function xy(q: number, r: number) {
  const [x, y] = center(q, r, pitch)
  return [x + width / 2, y + height / 2]
}

// Original seals. A survey adds a solid edge to the seal.
const stamps = [
  "M12 2 19 10 12 22 5 10Z M5 10H19M12 2 10 10 12 22 14 10Z",
  "M2 19Q3 5 12 5Q21 5 22 19H17Q16 12 12 12Q8 12 7 19ZM10 5 11 8M18 7 16 10",
  "M12 21V10M8 16C-1 16 2 8 6 8C7-1 17-1 18 8C23 8 24 16 16 16M12 15 16 11M12 18 8 14M8 21H16",
  "M4 20H20M8 20 9 6H15L16 20M7 6H17L12 2ZM9 10H15M8 16H16",
  "M3 21V6H6V9H9V6H15V9H18V6H21V21H15V17Q12 13 9 17V21ZM3 12H21",
  "M2 18 6 9 10 6 19 7 22 17M3 19H21M5 19 13 10 19 19M13 10V6",
  "M12 10 5 4 2 8 10 12 4 19 8 22 12 14 19 20 22 16 14 12 20 5 16 2ZM12 10 10 12 12 14 14 12Z",
  "M4 21V8L7 2 10 8V13H14V8L17 2 20 8V21ZM4 9H10M14 9H20M10 21V17Q12 15 14 17V21",
  "M2 16Q12 19 22 16L18 21H6ZM12 16V3L20 13H12M9 6 4 14H9Z",
  "M4 18C9 13 3 6 12 5C21 6 15 13 20 18ZM12 3V5M10 20Q12 23 14 20",
  "M2 9H14Q21 9 18 4Q15 1 13 5M3 13H19Q23 13 21 9M6 17H14Q19 17 16 21Q14 23 12 20",
]

function Compass() {
  return (
    <svg class="rg-rose" viewBox="-48 -52 96 100" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle r="26" />
        <circle r="30" stroke-width="2" />
        <circle r="33" stroke-dasharray="1 3.32" stroke-width="3" />
        <path d="M-21 -21 21 21M-21 21 21 -21" />
        {[0, 90, 180, 270].map((n) => (
          <g transform={"rotate(" + n + ")"}>
            <path d="M0 -39 -7 0H7Z" fill="#ecdcac" />
            <path d="M0 -39V0H7Z" fill="currentColor" />
          </g>
        ))}
        <circle r="5" fill="#f3ce88" stroke-width="2" />
      </g>
      <text y="-40" x="-4" font-size="12" font-weight="bold" fill="currentColor">
        N
      </text>
    </svg>
  )
}

export function Atlas(p: {
  region: Region
  hexes: SimulationSnapshot["hexes"]
  fr: boolean
  selected: number
  path: number[]
  select: (id: number) => void
}) {
  const [zoom, setZoom] = createSignal(false)
  const scale = () => (zoom() ? 2.45 : 1)
  const cells = p.hexes.map(({ q, r, tileId }, i) => {
    const kind = tileId.split(".").at(-1)!
    const variant = Math.abs(q * 7 + r * 3 + i * 11) % 5
    return {
      xy: xy(q, r),
      kind,
      natural:
        kind === "plains_open"
          ? ["field-grass", "field-reeds", "field-furrows", "field-hedge", "field-oak"][variant]
          : kind,
      neighbours: directions.map(([dq, dr]) => p.hexes.findIndex((h) => h.q === q + dq && h.r === r + dr)),
    }
  })
  // Trace only exposed edges of stabilized cells. A converting hex cannot
  // carry supplies, even if the wave will reach it on the next tick.
  const protectedCell = (i: number) => p.hexes[i]?.state === "stabilized"
  const border = (i: number) =>
    !protectedCell(i)
      ? ""
      : cells[i].neighbours
          .map((n, k) => (protectedCell(n) ? "" : "M" + edges[k] + "L" + edges[(k + 1) % 6]))
          .join("")
  const point = (index: number) => {
    const cell = p.region.sites[index].cell
    const [x, y] = cell == null ? [width / 2, height / 2] : cells[cell].xy
    return { x: (100 * x) / width, y: (100 * y) / height }
  }
  const route = () => p.path.map((i) => cells[i].xy.join(",")).join(" ")
  const offset = (percent: number) => Math.min(0, Math.max(100 - scale() * 100, 50 - percent * scale())) + "%"
  const local = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <div
      class="rg-map"
      classList={{ magnified: zoom() }}
      role="group"
      aria-label={local("Relay map", "Carte des relais")}
    >
      <div
        class="rg-geography"
        style={{
          width: 100 * scale() + "%",
          height: 100 * scale() + "%",
          left: offset(point(p.selected).x),
          top: offset(point(p.selected).y),
        }}
      >
        <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`}>
          <Landmarks prefix="rg-" />
          <Index each={cells}>
            {(cell, i) => (
              <g transform={`translate(${cell().xy})`}>
                <path
                  class="rg-hex"
                  data-cell={i}
                  data-state={p.hexes[i].state}
                  data-kind={cell().kind}
                  d={tile}
                />
                <use href="#rg-field-basis" />
                <use
                  href={"#rg-" + cell().natural}
                  transform="scale(.86)"
                  opacity={protectedCell(i) || cell().kind !== "plains_open" ? 1 : 0.65}
                />
                <path class="rg-boundary" d={border(i)} />
              </g>
            )}
          </Index>
          <Show when={p.path.length > 1}>
            <polyline
              class="rg-corridor"
              classList={{ exposed: !p.region.sites[p.selected].protected }}
              points={route()}
            />
          </Show>
        </svg>
        <Index each={REGION_PLACES}>
          {(pin, i) => {
            const state = () => p.region.sites[i]
            const target = () => p.region.target === i
            const title = () =>
              pin().name +
              " · " +
              (state().charted
                ? REGION_HOLDERS[state().holder][p.fr ? 1 : 0]
                : local("Uncharted", "À relever")) +
              " · " +
              (state().protected
                ? local("Protected route", "Route protégée")
                : local("Outside the Bubble", "Hors Bulle"))
            return (
              <Show when={state().cell != null}>
                <button
                  type="button"
                  class="rg-pin"
                  data-site={i}
                  data-cell={state().cell}
                  data-holder={state().holder}
                  classList={{
                    charted: state().charted,
                    target: target(),
                    reachable: state().protected,
                  }}
                  style={{ left: point(i).x + "%", top: point(i).y + "%" }}
                  title={title()}
                  aria-label={title()}
                  aria-pressed={p.selected === i}
                  onFocus={() => {
                    if (zoom()) p.select(i)
                  }}
                  onClick={() => p.select(i)}
                >
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <g
                      stroke="currentColor"
                      fill="none"
                      stroke-width="1.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      transform="translate(4 4)"
                    >
                      <path d={stamps[i]} stroke-width={state().charted ? 2 : 1.7} />
                    </g>
                  </svg>

                  <Show when={target()}>
                    <i aria-hidden="true">⚑</i>
                  </Show>
                </button>
              </Show>
            )
          }}
        </Index>
      </div>
      <Compass />
      <button
        class="rg-zoom"
        type="button"
        aria-label={zoom() ? local("Full map", "Carte entière") : local("Zoom in", "Agrandir")}
        aria-pressed={zoom()}
        onClick={() => setZoom(!zoom())}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M15 15 22 22M6 10H14" />
          <Show when={!zoom()}>
            <path d="M10 6V14" />
          </Show>
        </svg>
      </button>
      <div class="rg-scale">
        1 hex
        <br />
        {HEX_KM} km
      </div>
    </div>
  )
}
