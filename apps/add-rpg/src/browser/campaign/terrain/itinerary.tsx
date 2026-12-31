import * as UI from "../design/elements"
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
    <UI.Layer data-road-plan="" class="itinerary" aria-hidden="true">
      <UI.Definitions>
        <UI.Gradient id="road-ink" x1="0" x2="0.6" y2="1">
          <UI.Stop stop-color="#e0cf97" stop-opacity=".27" />
          <UI.Stop offset="1" stop-color="#57766a" stop-opacity=".35" />
        </UI.Gradient>
        <UI.Pattern
          id="road-hatch"
          width="1.5"
          height="1.5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <UI.Path d="M0 0V1.5" stroke="#ffe8b5" stroke-opacity=".14" stroke-width=".24" />
        </UI.Pattern>
      </UI.Definitions>
      <Index each={p.road.plan()}>
        {(cell, i) => (
          <UI.Layer transform={locate(i)}>
            <UI.Path
              data-road-stop={BRESME_ROUTE[i]}
              d={shape}
              classList={{ "unseen-stop": p.hidden(cell()), "next-stop": i === current() + 1 }}
              fill={p.hidden(cell()) ? "url(#road-ink)" : "none"}
            />
            <Show when={p.hidden(cell())}>
              <UI.Path d={shape} fill="url(#road-hatch)" />
            </Show>
          </UI.Layer>
        )}
      </Index>
      <Index each={arcs()}>
        {(arc, i) => (
          <UI.Layer data-road-leg={i + 1}>
            <Show
              when={i === current()}
              fallback={
                <UI.Layer classList={{ "walked-ink": i < current() }}>
                  <UI.Polyline class="road-edge" points={arc()} />
                  <UI.Polyline class="road-line" points={arc()} />
                </UI.Layer>
              }
            >
              <UI.Layer class="field-leg">
                <Trail points={arc()} pixels={p.pixels} reverse={false} />
              </UI.Layer>
            </Show>
          </UI.Layer>
        )}
      </Index>
      <Index each={p.road.plan()}>
        {(_, i) => (
          <UI.Layer transform={locate(i)}>
            <Show when={i > current()}>
              <UI.Layer transform={mark()}>
                <Show when={i === BRESME_ROUTE.length - 1}>
                  <UI.Path
                    d="M1 0L-1-26Q9-31 20-25L14-21L20-17Q10-22 0-17"
                    stroke="#402a20"
                    stroke-width="3.5"
                    stroke-linejoin="round"
                    fill="none"
                  />
                  <UI.Path
                    d="M1 0L-1-26Q9-31 20-25L14-21L20-17Q10-22 0-17"
                    stroke="#ffe9ad"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                    fill="#ad3b24"
                  />
                </Show>
                <UI.Path
                  class="road-seal"
                  d="M-10-1Q-9-11 1-10Q11-9 10 1Q9 11-1 10Q-11 9-10-1Z"
                  classList={{ ahead: i === current() + 1 }}
                />
                <UI.Lettering class="road-number" y="4.3">
                  {i}
                </UI.Lettering>
              </UI.Layer>
            </Show>
          </UI.Layer>
        )}
      </Index>
      <Show when={p.pixels >= 39}>
        <UI.Lettering class="road-label" transform={label(0, -1)}>
          Bresme
        </UI.Lettering>
        <UI.Lettering class="road-label" transform={label(BRESME_ROUTE.length - 1, 1)}>
          Studio Echo
        </UI.Lettering>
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
        <UI.Lettering class="road-label" transform={label(current() + 1, 1)}>
          {BRESME_ROAD[BRESME_ROUTE[current() + 1]].name[p.fr ? 1 : 0]}
        </UI.Lettering>
      </Show>
    </UI.Layer>
  )
}

// A new attempt remounts just the red impression, even on the same cell.
// Keeping the feedback separate preserves the terrain, fog and hit target.
export function RefusedHex(p: Geometry & { still: boolean }) {
  return (
    <Show when={p.road.refusal()} keyed>
      {(hit) => (
        <UI.Layer
          transform={"translate(" + p.xy(hit.cell).join(" ") + ") scale(" + p.pitch / p.pixels + ")"}
          data-road-refusal={hit.cell}
          data-motion={p.still ? "still" : "shiver"}
        >
          <UI.Layer class="red-impression">
            <UI.Path
              d={outline(p.pixels)}
              fill="#d92c21"
              fill-opacity=".41"
              stroke="#751f19"
              stroke-width="5"
            />
            <UI.Path d={outline(p.pixels)} fill="none" stroke="#ff7865" stroke-width="2.8" />
            <UI.Layer transform={"scale(" + Math.min(1, p.pixels / 56) + ")"}>
              <UI.Path d="M-9-8L9 8M9-9L-8 9" stroke="#7d1713" stroke-width="8" stroke-linecap="round" />
              <UI.Path d="M-9-8L9 8M9-9L-8 9" stroke="#fff1d2" stroke-width="3" stroke-linecap="round" />
            </UI.Layer>
          </UI.Layer>
        </UI.Layer>
      )}
    </Show>
  )
}
