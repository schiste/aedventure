import { createMemo, For, onCleanup, onMount, Show } from "solid-js"
import {
  BRESME_ROAD,
  BRESME_ROUTE,
  GROTTO,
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
function sketch([q, r]: Point): Point {
  const [x, y] = center(q, r, 100)
  return [x - 75, y + 100]
}

// The paper describes one historical road. Reading it never consults the
// live movement options or grants knowledge of the cells around the Studio.
const archive: Record<number, Point> = {
  0: [6, 0],
  1: [5, 0],
  8: [4, 1],
  3: [3, 1],
  9: [2, 2],
  10: [1, 2],
  6: [0, 3],
}
const stages = BRESME_ROUTE.slice(1)
const roadKm = stages.length * HEX_KM

export function Paper(p: { trip?: Crossing | null; fr: boolean; at?: number }) {
  const stops = p.trip?.stops ?? archive
  const label = (id: number) => BRESME_ROAD[id].name[p.fr ? 1 : 0]
  const stamp = (id: number) => "translate(" + sketch(stops[id]).join(" ") + ")"
  const course = bends(BRESME_ROUTE.map((id) => sketch(stops[id])))
    .flat()
    .join(" ")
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
          <Show when={p.trip && !p.trip.active && p.trip.visited.includes(6)}>
            <path
              data-studio-sketch=""
              d="M40 351V331L57 314L75 332V348H40M58 315L93 318L105 334L75 332M91 318V306H96V323M77 348H100V334M52 348V336H61V348M83 338H89M41 414Q64 417 193 409"
            />
          </Show>
          <path d="M488 105L506 81L525 78L539 86L549 85L564 108M504 106Q520 62 540 106Z" fill="#705033" />
          <path d="M215 201L218 174Q226 162 236 173L239 200ZM218 180L235 179" fill="#e1c383" />
          <path d="M223 186L223 194M228 185L233 194M233 185L228 194" stroke-width="1.8" />
          <g transform="translate(273 246) rotate(-6)" stroke-width="2.5">
            <path d="M-21 -10H24L19 4H-16ZM-18 -3H20M0 4H37L48 -2" fill="#ae7247" />
            <circle cx="-10" cy="8" r="9" fill="#efcb86" />
            <circle cx="14" cy="8" r="7" fill="#efcb86" />
            <path d="M-16 2L-4 14M-16 14L-4 2M10 4L18 12M18 4L10 12" stroke-width="1.6" />
          </g>
          <path
            d="M49 288L47 262H53L54 288ZM88 287L87 259H93L94 288ZM53 267L87 265M54 280L86 279M54 280L87 265"
            fill="#ae7247"
          />
        </g>
        <polyline points={course} stroke="#f6db98" stroke-width="12" />
        <polyline points={course} stroke="#983f29" stroke-width="4.5" />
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
          <text x="439" y="58" text-anchor="end" transform="rotate(-8 439 58)">
            {label(1)}
          </text>
          <text x="409" y="191" transform="rotate(5 409 191)" font-size="22">
            {label(8)}
          </text>
          <text x="232" y="140" transform="rotate(5 232 140)">
            {label(3)}
          </text>
          <text x="206" y="352" transform="rotate(-9 206 352)">
            {label(9)}
          </text>
          <text x="60" y="240" transform="rotate(-6 60 240)">
            {label(10)}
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
    const stops = p.trip?.stops ?? archive
    return BRESME_ROUTE.find((id) => {
      const [q, r] = stops[id]
      return q === p.hero.q && r === p.hero.r
    })
  })
  // Both sides of the threshold share a coordinate. Do not write a daylight
  // entry in the journal until the player has actually left the grotto.
  const place = (id: number) => (id === 0 && p.trip?.inside ? GROTTO : BRESME_ROAD[id])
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
            <Show when={at() != null} fallback={t(["Beyond this road", "Hors de cette route"])}>
              <span aria-hidden="true" />
              {t(["You are here", "Ta position"])} · {t(place(at()!).name)}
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
                    <h4>{t(place(id).name)}</h4>
                    <Show when={id === 0 && !p.trip?.inside}>
                      <p>{t(GROTTO.scene)}</p>
                    </Show>
                    <p>{t(place(id).scene)}</p>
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
