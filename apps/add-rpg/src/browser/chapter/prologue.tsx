import { createMemo, For, onCleanup, onMount, Show } from "solid-js"
import {
  BRESME_ROAD,
  LINDQUIST,
  type Crossing,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import { ART } from "./art"
import { center, HEX_KM, outline } from "./world-hex"
import { bends } from "./terrain/road"
import "./prologue.css"

type Point = [number, number]
export function sketch([q, r]: Point): Point {
  const [x, y] = center(q, r, 100)
  return [x - 75, y + 100]
}

// Draw a road with the same bends whichever end we start from.
export function segment(stops: Record<number, Point>, a: number, b: number) {
  const points = bends([sketch(stops[Math.min(a, b)]), sketch(stops[Math.max(a, b)])])[0]
  return a > b ? points.reverse() : points
}

export function inkRoads(trip: Crossing) {
  return trip.paths.flatMap((exits, a) =>
    exits.filter((b) => a < b || !trip.paths[b].includes(a)).map((b) => segment(trip.stops, a, b).join(" ")),
  )
}

// These are the lines drawn on a family heirloom, never movement permissions.
// Keep the original paper intact when a road closes or a completed trip has no
// legal exits. The archived coordinates also cover saves predating the journey.
const archive: Point[] = [
  [6, 0],
  [5, 0],
  [5, 1],
  [3, 1],
  [2, 1],
  [1, 3],
  [0, 3],
  [4, 2],
  [4, 1],
  [2, 2],
  [1, 2],
  [3, 2],
  [2, 3],
]
const route = [0, 1, 8, 3, 9, 10, 6]
const stages = route.slice(1)
const branches = [
  [0, 2, 7, 11, 12, 5, 6],
  [1, 2, 8],
  [3, 4, 10],
  [4, 9, 5],
  [11, 9],
]
const roadKm = stages.length * HEX_KM
const roadStops = (trip?: Crossing | null) => (trip?.stops?.length === archive.length ? trip.stops : archive)

export function Paper(p: { trip?: Crossing | null; fr: boolean; at?: number }) {
  // The ink is permanent, only the traveller moves. Don't redraw on clock ticks.
  const stops = roadStops(p.trip)
  const line = (ids: number[]) =>
    ids
      .slice(1)
      .flatMap((b, i) => segment(stops, ids[i], b))
      .join(" ")
  const stamp = (id: number) => "translate(" + sketch(stops[id]).join(" ") + ")"
  const course = line(route)
  const grid = outline(100)
  const row = Math.sqrt(3) * 50
  return (
    <svg
      class="folded-map"
      data-old-map=""
      viewBox="0 0 600 460"
      role="img"
      aria-label={
        p.fr
          ? "De la Bresme vers l’ouest, " + roadKm + " km jusqu’au Studio Echo"
          : "From Bresme west to Studio Echo, " + roadKm + " km"
      }
    >
      <defs>
        <pattern
          id="forest-ink"
          patternUnits="userSpaceOnUse"
          width="31"
          height="27"
          patternTransform="rotate(-12)"
        >
          <path
            d="M1 22Q-1 16 6 8Q16 15 13 22L2 23M6 17L7 26M17 11Q16 5 23 0Q31 5 29 12L17 11M22 8V16"
            stroke="#394a37"
            fill="#75895c"
            stroke-width="1.5"
          />
        </pattern>
        <pattern id="furrows" patternUnits="userSpaceOnUse" width="8" height="6">
          <path d="M0 5H8" stroke="#996331" stroke-width="1" />
        </pattern>
        <pattern id="ink-hex" patternUnits="userSpaceOnUse" x="25" y="100" width="100" height={row * 2}>
          <g fill="none" stroke="#996331" stroke-width="1.25">
            <path d={grid} />
            <path d={grid} transform="translate(100 0)" />
            <path d={grid} transform={"translate(50 " + row + ")"} />
            <path d={grid} transform={"translate(0 " + row * 2 + ")"} />
            <path d={grid} transform={"translate(100 " + row * 2 + ")"} />
          </g>
        </pattern>
      </defs>
      <rect x="17" y="17" width="566" height="424" fill="url(#ink-hex)" opacity=".34" />
      <g fill="none" stroke="#674c31" stroke-linejoin="round" stroke-linecap="round">
        <path d="M16 17L583 13L586 443L14 445ZM21 22L578 18L581 438L19 440Z" />
        <path
          d="M16 195L79 178L99 154 151 163 186 129 254 172 208 198 139 176 90 255 16 267ZM182 18L334 16 342 52 304 108 249 89 226 119 207 90ZM409 272L528 219 582 233 582 345 530 339 531 314 477 335Z"
          fill="url(#forest-ink)"
          opacity=".74"
        />
        <path
          d="M160 300L197 314 168 378 127 371ZM184 404L201 353 295 372 271 428ZM310 202L352 213 323 253 288 245ZM35 313L58 250 111 269 78 312Z"
          fill="url(#furrows)"
          opacity=".68"
        />
        <path
          d="M394 16C321 95 501 79 390 121S343 219 354 262S373 333 304 390Q292 416 323 440"
          stroke="#496762"
          stroke-width="11"
          opacity=".8"
        />
        <path
          d="M391 16C318 95 498 79 387 121S340 219 351 262S370 333 301 390Q289 416 320 440"
          stroke="#aac3a4"
          stroke-width="3"
        />
        <path
          d="M208 210C339 90 295 343 352 315M564 420C569 373 485 329 350 362S190 432 35 358"
          stroke="#5d827a"
          stroke-width="3"
        />
        <g stroke-width="3" stroke="#503722">
          <path d="M40 351V331L57 314L75 332V348H40M58 315L93 318L105 334L75 332M91 318V306H96V323M77 348H100V334M52 348V336H61V348M83 338H89M41 414Q64 417 193 409" />
          <path d="M488 105L506 81L525 78L539 86L549 85L564 108M504 106Q520 62 540 106Z" fill="#705033" />
          <path d="M142 204L154 170L163 204ZM153 180L131 166M153 180L169 157M153 180L174 195M153 180L137 205" />
        </g>
        <path
          d="M473 264L488 208L503 264L480 243L496 236L483 229L491 222M468 223H508M474 215H502M475 264L497 244L481 237"
          stroke-width="2.5"
        />
        <path
          d="M340 302L329 319L309 310L320 292Z M344 295L360 303L348 321L331 316Z M333 282L348 289L356 280L337 275Z"
          fill="#91522b"
          opacity=".75"
        />
        <For each={branches}>
          {(ids) => (
            <g data-byway="">
              <polyline points={line(ids)} stroke="#f8dfa2" stroke-width="7" opacity=".75" />
              <polyline points={line(ids)} stroke-width="4.5" stroke-dasharray="1 9" stroke="#473422" />
            </g>
          )}
        </For>
        <For each={[0, 2, 4, 5, 7, 11, 12]}>
          {(id) => <circle transform={stamp(id)} r="7" stroke-width="3" stroke="#4b3521" fill="#ffedba" />}
        </For>
        <polyline points={course} stroke="#f6db98" stroke-width="12" />
        <polyline points={course} stroke="#a43c20" stroke-width="6" stroke-dasharray="11 8" />
        <For each={stages}>
          {(id, index) => (
            <g transform={stamp(id)}>
              <circle data-mark={id} r="15" stroke-width="2.5" stroke="#ffe8b8" fill="#982d18" />
              <text
                y="8"
                text-anchor="middle"
                fill="#fff1cd"
                stroke="none"
                font-family="Georgia, serif"
                font-size="24"
                font-weight="bold"
              >
                {index() + 1}
              </text>
            </g>
          )}
        </For>
        <Show when={p.at != null}>
          <g data-road-pin={p.at} transform={stamp(p.at!)}>
            <circle r="21" stroke="#fff1cd" stroke-width="9" />
            <circle r="21" stroke="#005648" stroke-width="6" />
            <path d="M-10 31L0 22L10 31Z" stroke="#005648" stroke-width="3" fill="#005648" />
          </g>
        </Show>
        <g transform="translate(89 90)" stroke-width="2">
          <circle r="37" />
          <circle r="31" />
          <path d="M0 -47L9 -7L43 0L7 7L0 44L-8 7L-43 0L-8 -7Z" fill="#ebcf93" />
          <path d="M0 -47V0L-8 -7ZM0 44V0L7 7ZM-43 0H0L-8 7ZM43 0H0L9 -7Z" fill="#4a3724" />
        </g>
        <path d="M375 399H475M375 391V406M425 393V405M475 391V406" stroke-width="3" />
      </g>
      <g font-family="Georgia,serif" font-style="italic" fill="#422717" font-weight="bold" font-size="29">
        <text x="79" y="46" font-size="23">
          N
        </text>
        <text x="455" y="65">
          Bresme
        </text>
        <text x="35" y="411" font-size="27">
          Studio Echo
        </text>
        <g font-size="24" stroke="#f2d594" stroke-width="4" style="paint-order:stroke;">
          <text x="485" y="404">
            {HEX_KM} km
          </text>
          <text x="362" y="68" transform="rotate(-9 362 68)">
            le Gué
          </text>
          <text x="491" y="157">
            Crête
          </text>
          <text x="400" y="321" transform="rotate(5 400 321)">
            Pylône
          </text>
          <text x="135" y="141" transform="rotate(-9 135 141)">
            Moulin
          </text>
          <text x="233" y="148" transform="rotate(6 233 148)">
            la borne
          </text>
          <text x="222" y="400" transform="rotate(8 222 400)">
            Verger
          </text>
        </g>
      </g>
    </svg>
  )
}

export function MapItem(p: {
  trip?: Crossing | null
  fr: boolean
  hero: SimulationSnapshot["heroMap"]
  close: () => void
}) {
  const t = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const at = createMemo(() => {
    const id = roadStops(p.trip).findIndex(([q, r]) => q === p.hero.q && r === p.hero.r)
    return id < 0 ? undefined : id
  })
  // Visits survive backtracking and clipped trails. Do not invent a journey
  // from the hero's current position or award a find for opening the map.
  const visits = () => p.trip?.visited.filter((id) => BRESME_ROAD[id]) ?? []
  let dialog!: HTMLDialogElement
  let fold!: HTMLButtonElement
  onMount(() => {
    const opener = document.activeElement
    dialog.showModal()
    fold.focus({ preventScroll: true })
    onCleanup(() => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    })
  })
  return (
    <dialog
      ref={dialog}
      class="map-item"
      aria-labelledby="map-item-name"
      onCancel={(e) => {
        e.preventDefault()
        p.close()
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <div>
          <small>Touraine · 311 AS</small>
          <h2 id="map-item-name">{t(LINDQUIST.titleMap)}</h2>
        </div>
        <button ref={fold} type="button" data-crossing="close" onClick={p.close}>
          <Icon name="close" />
          {t(["Fold", "Replier"])}
        </button>
      </header>
      <div class="map-pages">
        <div class="map-sheet">
          <Paper trip={p.trip} fr={p.fr} at={at()} />
          <div class="map-location" data-road-position="">
            <Show when={at() != null} fallback={t(["Off the marked roads", "Hors des routes tracées"])}>
              <span aria-hidden="true" />
              {t(["You are here", "Ta position"])} · {t(BRESME_ROAD[at()!].name)}
            </Show>
          </div>
        </div>
        <section class="map-margin">
          <h3>
            {t(["The west road", "La route de l’ouest"])}{" "}
            <span>
              {roadKm} km · {stages.length} h
            </span>
          </h3>
          <p>{t(LINDQUIST.instruction)}</p>
          <ol class="map-stages">
            <For each={stages}>
              {(id, i) => (
                <li data-stage={i() + 1} aria-current={at() === id ? "location" : undefined}>
                  {t(BRESME_ROAD[id].name)}
                </li>
              )}
            </For>
          </ol>
          <Show when={p.trip?.active && p.trip.at !== 6}>
            <p class="map-rule">{t(LINDQUIST.rule)}</p>
          </Show>
          <details
            data-journal=""
            onToggle={(event) => {
              const journal = event.currentTarget
              if (journal.open) journal.scrollIntoView({ block: "start" })
            }}
          >
            <summary>
              <Icon name="story" />
              {t(["Travel journal", "Carnet de voyage"])}{" "}
            </summary>
            <article class="map-origin">
              <img src={ART.bresme.src} alt={t(ART.bresme.alt)} />
              <h3>{t(LINDQUIST.title)}</h3>
              <p>{t(LINDQUIST.memory)}</p>
            </article>
            <Show when={visits().length}>
              <h3>{t(["The solo crossing", "La traversée en solitaire"])}</h3>
              <For each={visits()}>
                {(id) => (
                  <article data-journal-stop={id}>
                    <h4>{t(BRESME_ROAD[id].name)}</h4>
                    <p>{t(BRESME_ROAD[id].scene)}</p>
                    <Show when={id === 4 || id === 5}>
                      <strong data-journal-find={id}>
                        {id === 4
                          ? t(["Copper wire", "Fil de cuivre"])
                          : t(["Orchard rhythm", "Rythme du verger"])}{" "}
                        · {t(BRESME_ROAD[id].hint)}
                      </strong>
                    </Show>
                  </article>
                )}
              </For>
            </Show>
          </details>
        </section>
      </div>
    </dialog>
  )
}
