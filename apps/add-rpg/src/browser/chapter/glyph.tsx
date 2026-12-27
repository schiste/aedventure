import * as UI from "./design/elements"
const paths = {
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
