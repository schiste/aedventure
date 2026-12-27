import { createMemo, Index, Show } from "solid-js"
import { BRESME_ROAD, BRESME_ROUTE } from "@aedventure/add-runtime-client"
import type { CrossingController } from "../crossing"
import { outline } from "../world-hex"
import { roadArcs } from "./roads"
import { Trail } from "./trail"

type Point = [number, number]
type Geometry = {
  road: CrossingController
  pitch: number
  pixels: number
  xy: (cell: number) => Point
}

// The ink on the old map is a plan, independent of sight and discovery.
// Project every mark through the real grid and use the exact tracks that
// the walker follows. No world terrain or site art is drawn here.
export function Itinerary(p: Geometry & { hidden: (cell: number) => boolean; fr: boolean }) {
  const shape = outline(p.pitch)
  const points = createMemo(() => p.road.plan().map(p.xy))
  const arcs = createMemo(() => roadArcs(points(), p.pitch).map((arc) => arc.join(" ")))
  const current = () => BRESME_ROUTE.findIndex((id) => id === p.road.at())
  const locate = (i: number) => "translate(" + points()[i].join(" ") + ")"
  const size = () => Math.min(1.1, p.pixels / 55)
  const mark = () => "scale(" + (p.pitch / p.pixels) * size() + ")"
  const label = (i: number, side: number) => {
    const [x, y] = points()[i]
    const scale = p.pitch / p.pixels
    const dy = Math.min(p.pitch * 0.56, scale * 84) + 10 * scale
    // Keep the text inside a portrait viewport even at the last mark.
    const inset = Math.max(0, 40 - p.pixels * 0.66) * scale
    return "translate(" + (x + side * inset) + " " + (y + side * dy) + ") scale(" + scale + ")"
  }
  return (
    <g data-road-plan="" class="itinerary" aria-hidden="true">
      <defs>
        <linearGradient id="road-ink" x1="0" x2="0.6" y2="1">
          <stop stop-color="#e0cf97" stop-opacity=".27" />
          <stop offset="1" stop-color="#57766a" stop-opacity=".35" />
        </linearGradient>
        <pattern
          id="road-hatch"
          width="1.5"
          height="1.5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M0 0V1.5" stroke="#ffe8b5" stroke-opacity=".14" stroke-width=".24" />
        </pattern>
      </defs>
      <Index each={p.road.plan()}>
        {(cell, i) => (
          <g transform={locate(i)}>
            <path
              data-road-stop={BRESME_ROUTE[i]}
              d={shape}
              classList={{ "unseen-stop": p.hidden(cell()), "next-stop": i === current() + 1 }}
              fill={p.hidden(cell()) ? "url(#road-ink)" : "none"}
            />
            <Show when={p.hidden(cell())}>
              <path d={shape} fill="url(#road-hatch)" />
            </Show>
          </g>
        )}
      </Index>
      <Index each={arcs()}>
        {(arc, i) => (
          <g data-road-leg={i + 1}>
            <Show
              when={i === current()}
              fallback={
                <g classList={{ "walked-ink": i < current() }}>
                  <polyline class="road-edge" points={arc()} />
                  <polyline class="road-line" points={arc()} />
                </g>
              }
            >
              <g class="field-leg">
                <Trail points={arc()} pixels={p.pixels} reverse={false} />
              </g>
            </Show>
          </g>
        )}
      </Index>
      <Index each={p.road.plan()}>
        {(_, i) => (
          <g transform={locate(i)}>
            <Show when={i > current()}>
              <g transform={mark()}>
                <Show when={i === BRESME_ROUTE.length - 1}>
                  <path
                    d="M1 0L-1-26Q9-31 20-25L14-21L20-17Q10-22 0-17"
                    stroke="#402a20"
                    stroke-width="3.5"
                    stroke-linejoin="round"
                    fill="none"
                  />
                  <path
                    d="M1 0L-1-26Q9-31 20-25L14-21L20-17Q10-22 0-17"
                    stroke="#ffe9ad"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                    fill="#ad3b24"
                  />
                </Show>
                <path
                  class="road-seal"
                  d="M-10-1Q-9-11 1-10Q11-9 10 1Q9 11-1 10Q-11 9-10-1Z"
                  classList={{ ahead: i === current() + 1 }}
                />
                <text class="road-number" y="4.3">
                  {i}
                </text>
              </g>
            </Show>
          </g>
        )}
      </Index>
      <Show when={p.pixels >= 39}>
        <text class="road-label" transform={label(0, -1)}>
          Bresme
        </text>
        <text class="road-label" transform={label(BRESME_ROUTE.length - 1, 1)}>
          Studio Echo
        </text>
      </Show>
      <Show
        when={
          p.pixels >= 84 &&
          current() < BRESME_ROUTE.length - 2 &&
          p.road.target() == null &&
          !p.road.busy() &&
          !p.road.refusal()
        }
      >
        <text class="road-label" transform={label(current() + 1, 1)}>
          {BRESME_ROAD[BRESME_ROUTE[current() + 1]].name[p.fr ? 1 : 0]}
        </text>
      </Show>
    </g>
  )
}

// A new attempt remounts just the red impression, even on the same cell.
// Keeping the feedback separate preserves the terrain, fog and hit target.
export function RefusedHex(p: Geometry & { still: boolean }) {
  return (
    <Show when={p.road.refusal()} keyed>
      {(hit) => (
        <g
          transform={"translate(" + p.xy(hit.cell).join(" ") + ") scale(" + p.pitch / p.pixels + ")"}
          data-road-refusal={hit.cell}
          data-motion={p.still ? "still" : "shiver"}
        >
          <g class="red-impression">
            <path d={outline(p.pixels)} fill="#d92c21" fill-opacity=".41" stroke="#751f19" stroke-width="5" />
            <path d={outline(p.pixels)} fill="none" stroke="#ff7865" stroke-width="2.8" />
            <g transform={"scale(" + Math.min(1, p.pixels / 56) + ")"}>
              <path d="M-9-8L9 8M9-9L-8 9" stroke="#7d1713" stroke-width="8" stroke-linecap="round" />
              <path d="M-9-8L9 8M9-9L-8 9" stroke="#fff1d2" stroke-width="3" stroke-linecap="round" />
            </g>
          </g>
        </g>
      )}
    </Show>
  )
}
