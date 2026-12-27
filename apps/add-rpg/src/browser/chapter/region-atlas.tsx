import { createSignal, Index, Show } from "solid-js"
import { REGION_HOLDERS, REGION_PLACES, type Region } from "@aedventure/add-runtime-client"

// A local equirectangular projection shared with scripts/region-import.mjs.
const pins = REGION_PLACES.map((place, i) => ({
  ...place,
  x: ((place.lon - 0.4) * 800) / 0.35,
  y: ((47.5 - place.lat) * 600) / 0.18,
  below: [0, 1, 6, 7, 8, 10].includes(i),
}))

// Original ink marks. Charting a site reveals its landmark.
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
  fr: boolean
  selected: number
  select: (id: number) => void
  trail: number[]
}) {
  const [zoom, setZoom] = createSignal(false)
  const scale = () => (zoom() ? 1.85 : 1)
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
          left: offset(pins[p.selected].x / 8),
          top: offset(pins[p.selected].y / 6),
        }}
      >
        <svg viewBox="0 0 800 600" aria-hidden="true">
          <g class="rg-river">
            <text transform="translate(456 404) rotate(-17)">LA LOIRE</text>
            <text transform="translate(597 451) rotate(4)">LE CHER</text>
          </g>
          <Index each={p.region.routes}>
            {(route) => {
              const a = () => route()[0],
                b = () => route()[1]
              const site = () => p.region.sites[a()],
                peer = () => p.region.sites[b()]
              const active = () => site().connected && peer().connected
              const hostile = () => site().holder === "rebel" || peer().holder === "rebel"
              const near = () => a() === p.selected || b() === p.selected
              const guided = () =>
                p.trail.some(
                  (stop, i, route) =>
                    (stop === a() && route[i + 1] === b()) || (stop === b() && route[i + 1] === a()),
                )
              const path = () => `M${pins[a()].x} ${pins[a()].y}L${pins[b()].x} ${pins[b()].y}`
              return (
                <g
                  class="rg-route"
                  classList={{ live: active(), hostile: hostile(), near: near(), guided: guided() }}
                >
                  <path d={path()} stroke-width="5" />
                  <path d={path()} stroke-width="2" />
                </g>
              )
            }}
          </Index>
        </svg>
        <Index each={pins}>
          {(pin, i) => {
            const state = () => p.region.sites[i]
            const target = () => p.region.target === i
            const title = () =>
              pin().name +
              " · " +
              (state().charted
                ? REGION_HOLDERS[state().holder][p.fr ? 1 : 0]
                : state().offers.length
                  ? local("Ready to chart", "À cartographier")
                  : local("Chart a route first", "Trace un itinéraire d’abord"))
            return (
              <button
                type="button"
                class="rg-pin"
                data-site={i}
                data-holder={state().holder}
                classList={{
                  charted: state().charted,
                  below: pin().below,
                  target: target(),
                  reachable: state().offers.length > 0,
                  waypoint: p.trail.length > 1 && p.trail[0] === i,
                }}
                style={{ left: pin().x / 8 + "%", top: pin().y / 6 + "%" }}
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
                    <path
                      d={state().charted ? stamps[i] : "M7 9C7 2 17 2 17 9C17 13 12 12 12 16M12 20V21"}
                      stroke-width={state().charted ? 1.65 : 2.6}
                    />
                  </g>
                </svg>
                <span>{pin().name}</span>
                <Show when={target()}>
                  <i aria-hidden="true">⚑</i>
                </Show>
              </button>
            )
          }}
        </Index>
      </div>
      <Compass />
      <span class="rg-cartouche">Touraine</span>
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
      <div class="rg-scale" style={{ width: 7.6 * scale() + "%" }}>
        2 km
      </div>
    </div>
  )
}
