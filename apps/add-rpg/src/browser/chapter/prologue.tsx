import { createSignal, For, Show } from "solid-js"
import { LINDQUIST, type Crossing } from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import { ART } from "./art"
import { center } from "./world-hex"
import { bends } from "./terrain/road"
import "./prologue.css"

type Point = [number, number]
export function sketch([q, r]: Point): Point {
  const [x, y] = center(q, r, 100)
  return [x - 75, y + 100]
}

// A road looks the same walked back to front. The sketch, the visible
// track, the travel animation and the completed trail use the same samples.
export function segment(stops: Record<number, Point>, a: number, b: number) {
  const points = bends([sketch(stops[Math.min(a, b)]), sketch(stops[Math.max(a, b)])])[0]
  return a > b ? points.reverse() : points
}

export function inkRoads(trip: Crossing) {
  return trip.paths.flatMap((exits, a) =>
    exits.filter((b) => a < b || !trip.paths[b].includes(a)).map((b) => segment(trip.stops, a, b).join(" ")),
  )
}

export function Paper(p: { trip: Crossing; fr: boolean }) {
  const route = [0]
  while (route.at(-1) !== 6 && route.length < p.trip.stops.length) {
    const next = p.trip.paths[route.at(-1)!]?.[0]
    if (next == null || route.includes(next)) break
    route.push(next)
  }
  const course = route.slice(1).flatMap((b, i) => segment(p.trip.stops, route[i], b))
  return (
    <svg
      class="folded-map"
      data-old-map=""
      viewBox="0 0 600 460"
      role="img"
      aria-label={
        p.fr
          ? "De la Bresme vers l’ouest, 18 km jusqu’au Studio Echo"
          : "From Bresme west to Studio Echo, 18 km"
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
      </defs>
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
        <For each={inkRoads(p.trip)}>
          {(points) => <polyline points={points} stroke-width="4" stroke-dasharray="2 6" />}
        </For>
        <polyline points={course.join(" ")} stroke="#f6db98" stroke-width="12" />
        <polyline points={course.join(" ")} stroke="#a43c20" stroke-width="6" stroke-dasharray="11 8" />
        <For each={route.slice(1)}>
          {(i) => (
            <circle
              data-mark={i}
              cx={sketch(p.trip.stops[i])[0]}
              cy={sketch(p.trip.stops[i])[1]}
              r="7"
              stroke-width="4"
              stroke="#a43c20"
              fill="#f3de9e"
            />
          )}
        </For>
        <g stroke-width="3" stroke="#503722">
          <path d="M40 351V331L57 314L75 332V348H40M58 315L93 318L105 334L75 332M91 318V306H96V323M77 348H100V334M52 348V336H61V348M83 338H89M41 392Q64 398 193 385" />
          <path d="M488 105L506 81L525 78L539 86L549 85L564 108M504 106Q520 62 540 106Z" fill="#705033" />
          <path d="M153 200L167 167L176 200ZM165 178L136 163M165 178L183 151M165 178L192 193M165 178L146 205" />
        </g>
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
        <text x="35" y="386">
          Studio Echo
        </text>
        <g font-size="21">
          <text x="485" y="404">
            3 km
          </text>
          <text x="135" y="141" transform="rotate(-9 135 141)">
            Moulin
          </text>
          <text x="267" y="144" transform="rotate(10 267 144)">
            la borne
          </text>
          <text x="199" y="398" transform="rotate(8 199 398)">
            Verger
          </text>
        </g>
      </g>
    </svg>
  )
}

export function Prologue(p: {
  trip: Crossing
  fr: boolean
  menu: () => void
  next: (done: () => void) => void
}) {
  const page = () => p.trip.page === 1
  const t = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const [busy, lock] = createSignal(false)
  return (
    <section class="recollection" data-prologue={p.trip.page}>
      <div class="memory-tools">
        <span>Touraine · 311 AS</span>
        <button data-game-menu="open" onClick={p.menu}>
          <Icon name="more" /> Menu
        </button>
      </div>
      <div class="memory-art">
        <Show when={page()} fallback={<img src={ART.bresme.src} alt={t(ART.bresme.alt)} />}>
          <Paper trip={p.trip} fr={p.fr} />
        </Show>
      </div>
      <article aria-live="polite">
        <small>
          {page() ? "II" : "I"} / II　·　
          {page() ? t(["Family papers", "Archives familiales"]) : "Grottes de la Bresme"}
        </small>
        <h1>{t(page() ? LINDQUIST.titleMap : LINDQUIST.title)}</h1>
        <p>{t(page() ? LINDQUIST.instruction : LINDQUIST.memory)}</p>
        <Show when={page()}>
          <p class="fear">
            <b>{t(LINDQUIST.fear)}</b> · {t(LINDQUIST.rule)}
          </p>
        </Show>
        <button
          data-story="next"
          disabled={busy()}
          onClick={() => {
            lock(true)
            p.next(() => lock(false))
          }}
        >
          <Icon name={page() ? "route" : "map"} />
          {page()
            ? t(["Leave the caves", "Quitter les grottes"])
            : t(["Unfold the old map", "Déplier la vieille carte"])}{" "}
          <Icon name="arrow" />
        </button>
      </article>
    </section>
  )
}
