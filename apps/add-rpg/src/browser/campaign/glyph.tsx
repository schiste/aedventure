import * as UI from "./design/elements"
const paths = {
  shell: "M20 17Q24 6 14 3C4 0-3 15 9 20Q16 23 19 14C22 5 9 3 8 11Q7 17 13 16C19 14 13 8 12 12M18 18l3 2-1-3",
  ticket: "M3 9 17 2l2 4q-3 3 2 4l1 5-15 7-2-4q3-4-1-4Zm10-4 1 2m1 3 1 2m1 3 1 2M8 11l3-1",
  bag: "M5 10c0-8 14-8 14 0v9q0 2-2 2H7q-2 0-2-2ZM9 5a3 3 0 0 1 6 0M5 10l5 2h4l5-2M11 11h2v4h-2zM5 13H3v6h2m14-6h2v6h-2M9 17v2h6v-2",
  tag: "M3 4h9l10 10-8 8L3 11ZM7 8a1 1 0 1 0 2 0 1 1 0 0 0-2 0ZM8 8 2 2M14 12l-3 3m6 0-3 3",
  cork: "M5 6a7 3 0 1 0 14 0 7 3 0 1 0-14 0m0 0 2 13q5 4 10 0l2-13M8 5h1m2 2h2m-5 5h2m3 2h2m-5 3h1",
  cap: "M2 13C2-2 22-2 22 13Q12 16 2 13Zm8 2-1 6h6l-1-6M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Zm6-2h1m0 5h1m-6 0h1",
  needle: "M3 17 13 7l4 4L7 21l-4 1Zm10-10 3-4 6 6-5 2M8 16l6-6M3 5v5M1 7h5",
  chalk: "M4 13 16 2l6 6-12 11zM5 13l-2 4 4 4 3-2m4 0h7m-6 3h5",
  ears: "M4 15V9a8 8 0 0 1 16 0v6M4 11h4v10H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm16 0h-4v10h4q2 0 2-2v-6q0-2-2-2Z",
  whistle: "M2 7h19v5h-7a6 6 0 1 1-12 0Zm6 4a2 2 0 1 0 .1 0M14 7V4m3 3 3-4",
  gauge: "M2 15 15 2l7 7-13 13ZM6 12l3 3m0-6 2 2m1-5 3 3m1-4 1 1",
  ballot: "M3 11h18v10H3zM7 15h10m-9-4L5 6l8-5 6 8-3 2M9 7l2 1 2-4",
  lamp: "M4 21h16L17 9H7ZM5 9h14l-3-4H8ZM10 5V3h4v2M12 12q-6 7 0 7t0-7",
  key: "M13 11a6 6 0 1 1 1 1L4 22l-2-2 2-2 2 1-1-2 2-2 2 1-1-2ZM16 6h1v1h-1Z",
  wire: "M4 8a8 8 0 1 0 3-3c-7 6 4 14 9 9 3-3-1-9-5-7s-1 7 2 4M14 20h8",
  timber: "M4 15 15 3q7-2 6 6L10 21M3 18a4 4 0 1 0 8 0 4 4 0 0 0-8 0Zm6-6 7-7m-5 10 5-5",
  sort: "M6 4v16l-3-4m3 4 3-4M11 6h10m-10 5h7m-7 5h4",
  pin: "m14 2 8 8-3 1-5 4-1 5-9-9 5-1 4-5ZM8 16l-6 6",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  drum: "M3 9c0-4 18-4 18 0s-18 4-18 0Zm0 0v8c0 4 18 4 18 0V9M4 10l4 9 4-6 4 6 4-9M5 2l6 6M19 2l-5 5",
  more: "M4 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm8 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm8 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z",
  region: "m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15M16 6v15",
  town: "M1 12l6-5 5 5m-9-1v10h8v-9M9 8l7-6 7 6m-2-1v14H11m4-10h2m-2 4h2M6 21v-4h2v4",
  depths: "M2 20V10l4-7h10l6 8v9H2Zm5 0 1-7 4-5 4 5 2 7M7 3l2 5m8-3-1 4M12 15v2",
  reels: "M2 11a9 9 0 1 1 9 9H22M8 11a3 3 0 1 1 6 0 3 3 0 1 1-6 0M11 5v.5M11 16.5v.5M5 11h.5M16.5 11h.5",
  story: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9l2 .4M6 13l2 .4M16 9l2-.4M16 13l2-.4",
  studio: "m2 12 10-9 10 9M5 10v10h14V10M10 20v-6h4v6M17 7V4h2v5",
  map: "m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15M16 6v15",
  orders: "M5 22V3m0 1C11 0 15 9 21 4l-3 5 3 5c-7 5-9-5-16 0",
  bass: "M3 9v6m4-9v12m5-16v20m5-16v12m4-9v6",
  chorus: "M2 9c5-13 15 19 20 6M2 15C7 28 17-4 22 9M2 12h20",
  harmonics: "M12 2 5 12l7 10 7-10zM12 2v20M2 6l3 2M2 18l3-2M22 6l-3 2m3 10-3-2",
  crystal: "m5 10 7-9 7 9-7 13zM5 10h14m-7 13-3-13 3-9 3 9-3 13M2 12l2 5m18-5-2 5",
  hero: "M8 8a4 4 0 1 1 8 0 4 4 0 0 1-8 0Zm-5 13c1-10 17-10 18 0Z",
  memory: "M12 1c1 7 4 10 10 11-6 1-9 4-10 11C11 16 8 13 2 12c6-1 9-4 10-11ZM3 3l2 2m14 14 2 2",
  arrow: "M3 12h18m-6-6 6 6-6 6",
  sound: "M2 9v6h4l6 5V4L6 9ZM16 8q4 4 0 8m3-11q7 7 0 14",
  muted: "M2 9v6h4l6 5V4L6 9ZM16 9l6 6m0-6-6 6",
  save: "M3 12l5 5L21 5",
  warning: "M12 2 1 21h22L12 2Zm0 7v5m0 3v.2",
  bubble: "M12 2a10 10 0 1 1-.01 0M12 6a6 6 0 1 1-.01 0M12 10a2 2 0 1 1-.01 0",
  back: "M20 12H4m6-6-6 6 6 6",
  close: "M5 5l14 14m0-14L5 19",
  route: "m12 2 9 10-9 10-9-10zM12 7l4 5-4 5-4-5z",
  blade: "M3 21 17 7l4-4-1 6-10 10M4 13l7 7M3 3l5 1 5 5m2 6 6 6m-2-8-7 7",
} as const
export type Glyph = keyof typeof paths
export function Icon(props: { name: Glyph; size?: number }) {
  return (
    <UI.Drawing
      aria-hidden="true"
      width={props.size ?? 19}
      height={props.size ?? 19}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <UI.Path d={paths[props.name]} />
    </UI.Drawing>
  )
}
