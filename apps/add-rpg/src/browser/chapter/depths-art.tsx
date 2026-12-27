import * as UI from "./design/elements"
import { Show } from "solid-js"

// Silhouette, engraved details and bright inlay. All marks use the same
// 40-unit die so the board and the expedition journal share a visual key.
const dies = {
  hero: [
    "M8 16 11 8 20 2 28 7 31 16 27 21 34 36 21 33 11 38 5 35 13 20Z",
    "M10 15Q19 5 29 15L26 21 19 24 13 20ZM12 21 27 27M17 25 14 35M24 26 28 34",
    "M14 15 18 16 17 18 14 17ZM22 16 26 15 25 17 23 18ZM31 19 34 15 37 19 35 25 31 24Z",
  ],
  gate: [
    "M19 3 22 3 25 9Q32 11 32 21L37 29 29 28 31 36 24 32 20 38 15 31 9 36 11 28 3 29 8 21Q8 11 16 9Z",
    "M10 17 20 22 30 17M6 27 18 26 17 31 22 26 34 27M14 12 20 10 26 12M20 11 20 17",
    "M11 18 18 21 16 23 12 21ZM22 21 29 18 28 21 24 23Z",
  ],
  bat: [
    "M2 5Q10 10 15 18L16 11 20 15 24 11 25 18Q30 10 38 5L35 17 39 22Q29 19 27 29L24 25 20 35 16 25 13 29Q11 19 1 22L5 17Z",
    "M4 10Q11 15 14 24M35 10Q29 15 26 24M18 26 20 29 22 26",
    "M16 19 19 20 18 22ZM24 19 21 20 22 22Z",
  ],
  rat: [
    "M2 29 9 21 8 16 11 11 15 12 18 17C31 12 35 21 34 29L30 31 18 30 22 34 15 34 12 30 5 31Z",
    "M26 30Q36 32 37 22T28 9L24 6M22 30Q18 19 29 21M9 29 13 27",
    "M8 24 12 22 11 25 9 26Z",
  ],
  fork: [
    "M9 4H14V19Q14 24 20 24T26 19V4H31V20Q30 27 23 29V36H17V29Q10 27 9 20Z",
    "M4 9Q2 12 4 15M36 9Q38 12 36 15",
  ],
  trap: ["M20 3 38 34H2Z", "M20 13V22M20 27V28"],
  cache: ["M4 16 8 9H32L36 16V33H4Z", "M5 19H35M11 10V32M29 10V32", "M16 17H24V23L20 26 16 23Z"],
  spring: [
    "M20 3Q15 13 11 19A10 10 0 1 0 29 19Q25 13 20 3Z",
    "M14 22Q13 27 19 28M7 29Q3 30 3 32T20 36T37 32Q37 30 33 29",
  ],
  mallet: [
    "M4 15 16 3 30 17 17 30 13 25 21 17 17 13 9 20ZM20 25 25 20 37 32 32 37Z",
    "M8 13 12 17M15 26 24 17M24 27 27 24",
  ],
  cloak: [
    "M13 18 8 14 12 5 20 2 28 5 32 14 27 18 37 34 28 32 21 38 15 33 4 35Z",
    "M12 12 20 7 28 12 20 18ZM13 20 26 25M27 20 14 25M17 26 12 33M24 26 29 32",
  ],
  flask: [
    "M14 3H26V9L24 10V15L32 20 34 30 28 36H12L6 30 8 20 16 15V10L14 9Z",
    "M15 9H25M16 13H24M8 24Q14 27 20 24T32 24M14 30H18",
  ],
  trail: ["M16 20 20 16 24 20 20 24Z"],
  lamp: [
    "M7 14 14 11Q12 2 20 2T26 11L33 14 29 18 27 31 31 36H9L13 31 11 18Z",
    "M9 15H31M13 31H27M15 8H25",
    "M20 18 24 25 20 29 16 25Z",
  ],
} as const

export function DepthsMark(props: { name: keyof typeof dies; size?: number }) {
  const die = (): readonly string[] => dies[props.name]
  return (
    <UI.Drawing
      class="depths-mark"
      aria-hidden="true"
      viewBox="0 0 40 40"
      width={props.size ?? 24}
      height={props.size ?? 24}
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <UI.Path d={die()[0]} fill="currentColor" stroke="currentColor" />
      <Show when={die()[1]}>
        <UI.Path d={die()[1]} stroke="#142329" fill={props.name === "hero" ? "#142329" : "none"} />
      </Show>
      <Show when={die()[2]}>
        <UI.Path d={die()[2]} fill="#fff3ba" />
      </Show>
    </UI.Drawing>
  )
}
