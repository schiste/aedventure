import "./design/portrait.css"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { Index, Show, createSignal } from "solid-js"
import foundersA from "./voices-1.avif"
import foundersB from "./voices-2.avif"
import homesA from "./voices-3.avif"
import homesB from "./voices-4.avif"
import childrenA from "./voices-5.avif"
import childrenB from "./voices-6.avif"
import heirsA from "./voices-7.avif"
import heirsB from "./voices-8.avif"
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
// Paint at stamp scale. The silhouettes and hair colours follow the figures
// crossing the yard. Headgear and tools belong to the family, so an heir can
// inherit the portrait without looking like a renamed stranger.
const silhouettes = [
  "M11 18C7 6 30 1 36 11L35 17 26 15 28 20 20 16Q17 26 9 30L3 25Z M11 28Q20 24 16 32L11 37Q16 35 15 41L9 46 7 39 9 37 6 33Z",
  "M9 26Q3 15 13 10L11 5 18 7Q28 -2 38 8L44 8 41 13Q44 19 39 22L37 15Q30 19 21 14L18 23 14 21 13 27Z M18 29L25 33 31 32 37 29Q39 37 29 41L20 37Z",
  "M7 25Q4 19 9 13Q9 5 20 6Q24 1 30 6Q39 4 41 15L38 23 36 16 30 14Q27 19 20 17L18 24 13 23 11 31Z",
  "M10 26Q2 14 19 7Q37 1 40 14L38 21 35 15Q33 18 26 14L20 21 18 26 13 22Q14 31 7 35Z M36 32Q39 18 42 21L44 35 47 40 36 37Z",
  "M9 28Q2 24 8 16Q5 11 16 10Q18 3 26 4Q38 3 40 15L38 23 35 17 32 18 27 14 24 17 20 16 18 22 14 23 11 30 7 35Z",
  "M10 28L5 19 8 9 16 10 18 4 24 7 32 3 43 12 40 22 38 16 32 16 21 14 18 23 13 23 12 31Z M20 32L27 36 36 33 31 41 27 39 23 40Z",
  "M12 30Q4 17 9 11Q16 3 32 8L37 16 29 15Q28 21 21 17L17 23 12 22Z M7 24Q4 27 5 34L14 38 15 31Z",
  "M8 30Q2 21 11 13L15 8Q18 3 31 5Q44 7 39 20L34 16 33 11Q26 20 18 19L16 25 12 23 14 35 7 35Z",
]
const tools = [
  "M6 17L14 6 26 4Q36 4 38 14L47 18 30 15 15 16Z",
  "M19 38L27 43 35 37 33 45 27 47Z",
  "M8 17L31 7 39 10 41 17 30 14 11 23Z",
  "M9 15Q11 4 25 2L36 8 38 15 41 17 28 15 18 14Z",
  "M10 39L22 38 29 48 33 39 44 41 38 50 12 51Z",
  "M8 19Q8 10 18 9L34 11 M6 21L13 19 16 29 10 34 6 31Z",
  "M6 16L11 6 27 2 38 12 46 16 35 17 14 14Z",
  "M9 19L15 8 25 5 37 9 39 12 29 10 17 16 13 25Z",
]
const marks = [
  "M11 38L16 40 M30 12L37 6 29 7 M16 12L24 9",
  "M23 41L30 47 M28 39L35 43 M13 16L20 12 17 13",
  "M14 15L16 21 22 17 21 11Z M28 11L30 16 36 14 34 9Z",
  "M17 7L27 6 M25 4L24 11 M11 34L14 36 17 32",
  "M13 21L20 22 22 27 27 26 28 21 20 21 M29 22L32 21 38 20 38 25 34 27 31 24Z",
  "M9 22L11 29 M10 15L13 10 M32 9L38 12",
  "M14 12L15 7 20 10 M18 9L21 5 23 12 M32 41L36 45",
  "M7 34L10 38 M19 15L24 12 M12 14L17 8 M12 27L16 30 12 33Z",
]
// The four cohorts keep their own mended coats and pins. Yard portraits
// stay aligned with the household instead of the musician's list number.
const ribbons = [
  "M9 15Q19 3 35 10L37 12Q18 7 11 19Z",
  "M15 14L21 5 37 9 44 14Q27 8 15 18Z M11 17L4 13 9 20Z",
  "M11 18Q10 1 32 5L38 8Q20 5 13 19L6 21Z",
  "M12 12L15 7Q28 2 37 10L41 17Q35 11 27 12L14 17Z",
]
// Shared with the register, the two sides of the fire and the current
// roster. Match archive::name in Rust, including generations after three.
const crewPlates = [
  [foundersA, foundersB], [childrenA, childrenB], [heirsA, heirsB]
] as const
const yardPlates = [homesA, homesB] as const
type Identity = { i: number; generation: number; musician?: number }
export function Portrait(props: Identity) {
  const [unavailable, fallback] = createSignal("")
  const line = () => Math.max(0, props.generation - 1)
  const relative = () => props.musician == null ? line() % 3 : line() === 0 ? 0 : 1 + (line()-1)%2
  const grid = () => props.musician == null ? yardPlates : crewPlates[relative()]
  const address = () => props.musician ?? props.i + 8 * relative()
  const art = () => grid()[Math.floor(address()/16)]
  const slot = () => address()%16
  return (
    <UI.Inline aria-hidden="true" class="tw-portrait" data-face={address()} data-line={relative()}>
      <Show when={art() && unavailable()!==art()} fallback={<Sketch {...props} />}>
        <UI.Image
          loading="lazy"
          decoding="async"
          alt=""
          src={art()}
          style={geometry.plateCell(slot(), art() === homesB ? 2 : 4)}
          onError={e => fallback(e.currentTarget.getAttribute("src")??"")}
        />
      </Show>
    </UI.Inline>
  )
}

function Sketch(props: Identity) {
  const i = () => props.i
  const set = () => (props.musician === undefined ? 0 : 1 + Math.floor(props.musician / 8))
  const coat = () => coats[(i() + set()) % 8]
  return (
    <UI.Drawing
      aria-hidden="true"
      viewBox="0 0 52 52"
      width="48"
      height="48"
      class="tw-sketch"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <UI.Circle cx="26" cy="26" r="26" fill="#435754" />
      <UI.Path d="M2 32L7 13 20 9 33 2 47 19 51 35 31 25Z" fill="#b3aa7755" />
      <UI.Path d="M0 52Q5 42 17 36L29 37Q43 37 52 52Z" fill={coat()} />
      <UI.Path d="M5 51L14 43 17 43 14 50 M16 38L29 52 39 42 35 51 31 52 38 38 30 37 18 34Z" fill="#263e44" />
      <UI.Path d="M19 29L18 38 29 44 33 35Z" fill="#895341" />
      <UI.Path
        d="M15 15Q17 5 27 6Q41 7 38 25L36 32 29 39 20 35 16 28Q8 27 10 21L15 22Z"
        fill={paints[(i() + set() * 3) % 8]}
      />
      <UI.Path
        d="M15 14L35 13 32 19 27 20 25 25 20 25 21 31 29 38 20 35 16 28Q10 26 12 23L16 25Z"
        fill="#6c342966"
      />
      <UI.Path
        d="M30 20L33 27 29 29 31 26 M23 29L27 32 24 32 M31 33L36 31 31 36Z"
        fill="#703534"
        opacity=".65"
      />
      <UI.Path d="M21 25L25 26 24 28 21 27 M34 25L37 23 37 25 35 27Z" fill="#ffd49d88" />
      <UI.Path
        d="M19 20Q22 18 26 20 M32 19L36 18 M23 23L25 23 M34 22L35 22"
        stroke="#382825"
        fill="none"
        stroke-width="1.6"
      />
      <UI.Path
        d={i() % 2 ? "M26 31L31 32 34 30" : "M27 32L33 31"}
        stroke="#603632"
        fill="none"
        stroke-width="1.4"
      />
      <UI.Path d={silhouettes[i()]} fill={streaks[(i() + set() * 3) % 8]} />
      <Show when={set()}>
        <UI.Path d={ribbons[set() - 1]} fill={coat()} stroke="#f9d5a659" stroke-width="1" />
        <UI.Circle cx="14" cy="24" r="1.25" fill="#ecbb6a" />
      </Show>
      <UI.Path d="M18 37L15 41 25 51 M34 40L38 42 32 50" stroke="#eee0ac" stroke-width="1.4" fill="none" />
      <UI.Path d={tools[(i() + set()) % 8]} fill={coat()} stroke="#422b2cb0" stroke-width="1.4" />
      <UI.Path d={marks[(i() + set()) % 8]} stroke="#ffe0a6" stroke-width="1.9" fill="none" />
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
