import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { Index, Show } from "solid-js"
import type { Town, TownBuilding } from "@aedventure/add-runtime-client"

// In the painting's native 2:1 frame. Leave the Crystal visible in the gap.
export const LOTS = [
  [151, 119],
  [346, 100],
  [588, 109],
  [790, 156],
  [111, 261],
  [295, 296],
  [711, 234],
  [874, 289],
  [197, 384],
  [413, 371],
  [652, 365],
  [800, 405],
] as const

const engravings = {
  garden: "M4 20h16l-2 7H6z M2 17h20v3H2z M12 17v-6Q12 4 21 3q0 10-9 10 M12 16Q12 9 3 8q0 7 9 8 M12 12l5-5",
  yard: "M2 25h20 M4 24v-7l5-4v4l6-4v4l5-4v11 M4 16L5 6h3l1 7 M8 21h2m4 0h2 M7 3q3 1 4-1",
  forge: "M2 14h7v-2h13v6h-4q-3 3 1 6v2H8v-2q3-3 0-5-4 0-6-5z M13 11l-3-5 M5 5l8-4 2 4-8 4z",
  depot: "M2 13h20v13H2z M2 13l4-5h12l4 5 M9 13l1-5m5 5-1-5 M9 13v5h6v-5 M7 5V2h10v3 M5 22h4",
  school: "M12 10Q8 6 2 7v16q6-1 10 3 4-4 10-3V7q-6-1-10 3v16 M5 12l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1 M12 6V2",
  loft: "M2 13 12 4l10 9 M5 11v15h14V11 M10 26v-7h4v7 M9 12h6v4H9z M17 8V5h2v5",
  belfry: "M3 9 12 2l9 7 M5 8v18m14 0V8 M3 26h18 M12 8v2q-3 0-3 5l-2 4h10l-2-4q0-5-3-5 M11 21q1 2 2 0",
  food: "M13 8Q5 3 3 12c-2 6 3 15 7 14l3-1 3 1q5-1 5-12 0-8-8-6z M13 8q-2-6 6-7-1 5-6 7L9 3 M6 16q-1-4 2-5",
  scrap: "M2 12 12 5l10 6-10 7z M2 12v5l10 7 10-7v-6 M12 18v6 M9 10l5 3",
  gears:
    "M9 6V3h6v3l3 2 3-1 1 5-2 2v3l2 2-3 4-3-1-2 1v3H9v-3l-2-1-3 1-2-4 2-2v-3l-2-2 2-5 3 1z M16 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  notes: "M5 5h14v19H5z M9 10h6m-6 5h6m-6 5h3 M3 7v19h14 M8 3h13v18",
  supplies: "M7 10Q3 10 3 17v6q0 3 4 3h10q4 0 4-3v-6q0-7-4-7l2-5H5z M7 10h10 M12 5V2 M3 16h18 M7 16v5m10-5v5",
  trust: "M12 25 3 14Q0 6 7 5q3 0 5 4 2-4 5-4 7 1 4 9z M4 15h4l2-3 3 6 2-3h5",
  beds: "M3 24V9m18 15v-7H3m0 4h18 M3 17v-5h6v5m0-4h9q3 0 3 4",
  add: "M4 14h16m-8-8v16",
  lock: "M5 12h14v12H5z M8 12V8a4 4 0 0 1 8 0v4 M12 17v3",
}

export function Engraving(props: { kind: keyof typeof engravings; size?: number }) {
  return (
    <UI.Drawing
      width={props.size ?? 21}
      height={(props.size ?? 21) * 1.15}
      viewBox="0 0 24 28"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <UI.Path d={engravings[props.kind]} />
    </UI.Drawing>
  )
}

const coats = ["#96c09b", "#c17f54", "#657889", "#e9ab4e", "#82abaf", "#a25b47", "#cdb289", "#638579"]
const paints = ["#f0bb84", "#c58a60", "#aa6755", "#e9ae70", "#915744", "#bf8069", "#f6c491", "#ad7851"]
const streaks = ["#cf7548", "#222531", "#5b4034", "#281b1a", "#c8b787", "#842922", "#dbab6e", "#392c26"]
export function Portrait(props: { i: number }) {
  return (
    <UI.Drawing aria-hidden="true" viewBox="0 0 52 52" width="48" height="48" class="tw-portrait">
      <UI.Circle cx="26" cy="26" r="26" fill="#2f4142" />
      <UI.Path d="M4 53Q4 39 22 36h9q15 4 19 17" fill={coats[props.i]} />
      <UI.Path d="M17 37 29 51l6-13-6-3z" fill="#34404b" />
      <UI.Path d="M15 15Q17 5 27 6q14 1 11 19l-2 6-8 9-9-5-3-7q-8-6-1-6" fill={paints[props.i]} />
      <UI.Path
        d="M20 20q4-3 6-1m5 0 5-1m-8 12h5m-4-9 2 6h-2"
        stroke="#432e29"
        fill="none"
        stroke-width="1.6"
      />
      <UI.Path d="M31 36q-9-1-13-14l-2 5 3 8 9 5z" fill="#55251e66" />
      <UI.Path
        d={
          props.i % 2
            ? "M10 24Q4 6 25 4q16-2 17 10l-5 2-16-3-5 10z"
            : "M20 13Q18 32 9 36L5 23q2-4 5-5Q9 4 26 5q14 0 15 14L30 15l4 4z"
        }
        fill={streaks[props.i]}
      />
      <UI.Path d="M20 39 16 43l9 10M32 40l3 4-4 8" stroke="#ddc478" fill="none" />
      <Show when={props.i % 3 === 0}>
        <UI.Path d="M5 15 13 4l15-3q10 1 11 11l7 6-15-3z" fill={coats[props.i]} stroke="#f8d987" />
      </Show>
    </UI.Drawing>
  )
}

function Worker(props: { i: number; kind: TownBuilding | null }) {
  return (
    <UI.Layer class="tw-worker">
      <UI.Ellipse cx="1" cy="0" rx="11" ry="3" fill="#110d0970" />
      <UI.Layer class="tw-body">
        <UI.Path
          class="tw-step"
          d="M1-13 3-1h4"
          fill="none"
          stroke="#211a20"
          stroke-linejoin="round"
          stroke-width="5"
        />
        <UI.Path
          class="tw-step tw-step-back"
          d="M-1-13 -2-2h4"
          fill="none"
          stroke="#332d2b"
          stroke-linejoin="round"
          stroke-width="5"
        />
        <UI.Path
          d="M-3-25l-4 2-2 13h15l-1-13-4-2"
          fill={coats[props.i]}
          stroke="#43252b"
          stroke-width="1.25"
        />
        <UI.Path d="M-6-14h11m-11-8 6 4" stroke="#704839" stroke-width="2.2" />
        <UI.Path d="M-6-31q4-4 11 0l1 4-3 3-5 1z" fill={paints[props.i]} />
        <UI.Path d="M-6-26q-3-10 6-9 5 0 6 6l-7-1-2 5z" fill={streaks[props.i]} />
        <UI.Path d="M-4-24 4-23" stroke="#ffcd88" stroke-width="2.2" />
        <Show when={props.kind === "garden"}>
          <UI.Path d="M-11-30h20l-5-2-3-5-5 1-2 4z" fill="#deac59" />
        </Show>
        <UI.Layer class="tw-arm">
          <UI.Path
            d="M-1-21 2-16 8-17"
            stroke={coats[props.i]}
            stroke-linecap="round"
            stroke-width="5"
            fill="none"
          />
          <UI.Path d="M7-17h3" stroke={paints[props.i]} stroke-width="3" />
          <UI.Path d="M6-14h6v7H6z" stroke="#614024" stroke-width="2" fill="#ffe5a0" />
          <UI.Circle cx="9" cy="-11" r="7" class="tw-lantern" fill="#ffb550" />
        </UI.Layer>
      </UI.Layer>
    </UI.Layer>
  )
}

// Workers carry light from the central courtyard to their current posts.
// Travel pauses during breaks. No timer or randomness drives game state here.
export function YardLife(props: { town: Town }) {
  return (
    <UI.Drawing class="tw-life" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
      <UI.Ellipse class="tw-light" cx="536" cy="196" rx="44" ry="64" fill="#88ffef" />
      <Index each={[216, 311, 731]}>
        {(x, i) => (
          <UI.Layer transform={`translate(${x()} ${[59, 51, 297][i]})`}>
            <UI.Path
              class="tw-smoke"
              stroke="#e5e2c7"
              fill="none"
              stroke-width="8"
              stroke-linecap="round"
              style={geometry.delay(-i * 1.6)}
              d="M0 0c-4-10 15-21 5-29S2-51 9-57"
            />
          </UI.Layer>
        )}
      </Index>
      <Index each={props.town.residents}>
        {(p, i) => {
          const lot = () => p().post
          const site = () => (lot() === null ? undefined : props.town.sites[lot()!])
          const working = () => site()?.status === "running" && p().fatigue < 5
          const target = () => {
            const [x, y] = LOTS[lot() ?? 5]
            return `translate(${x + (x < 500 ? 38 : -42)}px,${y + 26}px)`
          }
          return (
            <UI.Layer
              class="tw-carrier"
              classList={{ "tw-walking": working() }}
              style={geometry.courier(i, target())}
            >
              <UI.Layer transform={LOTS[lot() ?? 5][0] < 500 ? "scale(-1 1)" : undefined}>
                <Worker i={i} kind={site()?.kind ?? null} />
              </UI.Layer>
            </UI.Layer>
          )
        }}
      </Index>
      <Index each={Array.from({ length: 18 }, (_, i) => i)}>
        {(_, i) => (
          <UI.Circle
            class="tw-mote"
            cx={27 + ((i * 83) % 947)}
            cy={95 + ((i * 147) % 393)}
            r={1.2 + (i % 3) * 0.65}
            style={geometry.delay(-i * 0.85)}
            fill={i % 3 === 0 ? "#bcfffe" : "#ffe8a6"}
          />
        )}
      </Index>
    </UI.Drawing>
  )
}
