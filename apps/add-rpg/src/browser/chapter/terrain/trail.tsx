import * as UI from "../design/elements"
import { createMemo } from "solid-js"
import { grain } from "./variants"
import "../design/trail.css"

// Keep the centreline supplied by the field. Sampling its normals lets us
// vary the pressure of each brush without bending a leg off the road.
function profile(points: string) {
  const path = points.split(" ").map((p) => p.split(",").map(Number))
  const [x0, y0] = path[0]
  const [x1, y1] = path.at(-1)!
  const seed = Math.round(x0 * 13 + y0 * 31 + x1 + y1 * 7)
  const knots = path.map(([x, y], i) => {
    const [a, b] = path[i - 1] ?? path[i]
    const [c, d] = path[i + 1] ?? path[i]
    const angle = Math.atan2(d - b, c - a)
    return { x, y, angle, dx: Math.cos(angle), dy: Math.sin(angle) }
  })
  return { knots, seed, length: Math.hypot(x1 - x0, y1 - y0) }
}

function paint(line: ReturnType<typeof profile>, pixels: number) {
  const { knots, seed, length } = line
  // Keep the chalk visible in overview and narrow on a zoomed-in field.
  const size = length / Math.min(98, Math.max(56, pixels))
  const scale = size * Math.min(1, 150 / pixels)
  const mark = (i: number, across: number, along = 0) => {
    const { x, y, dx, dy } = knots[i]
    const px = x + (along * dx - across * dy) * scale
    const py = y + (along * dy + across * dx) * scale
    return px.toFixed(3) + "," + py.toFixed(3)
  }
  const left = [],
    right = []
  let flecks = "",
    prints = ""
  for (let i = 0; i < knots.length; i++) {
    const pressure = 1.33 + 0.32 * Math.sin(i * 0.66 + seed)
    left.push(mark(i, -pressure - grain(i, seed, 4) * 0.68))
    right.push(mark(i, pressure + grain(i, seed, 5) * 0.68))
    if (i % 3 === 1) {
      const edge = (i % 2 ? 1 : -1) * (1.7 + grain(i, seed, 3) * 1.5)
      flecks += `M${mark(i, edge, -1.6)}L${mark(i, edge + 0.61)} ${mark(i, edge, 1.1)}Z`
    }
    // Alternate small, tapering boot strokes on the exposed portion.
    if (i % 4 === 2) {
      const step = (i % 8 === 2 ? -1 : 1) * 0.58
      prints += `M${mark(i - 1, step)}Q${mark(i, step - 1.65)} ${mark(i + 1, step)}Q${mark(i, step + 1.65)} ${mark(i - 1, step)}Z`
    }
  }
  const tip = knots[Math.round((knots.length - 1) * 0.64)]
  return {
    scale,
    wash: "M" + left.join(" ") + "L" + right.reverse().join(" ") + "Z",
    flecks,
    prints,
    tip: `translate(${tip.x} ${tip.y}) rotate(${(tip.angle * 180) / Math.PI}) scale(${scale})`,
  }
}

export function Trail(p: { points: string; pixels: number; reverse: boolean }) {
  // Idle snapshots replace the leg object. Reuse its brushwork until
  // the coordinates or camera scale actually change.
  const points = createMemo(() => p.points)
  const pixels = createMemo(() => p.pixels)
  const line = createMemo(() => profile(points()))
  const art = createMemo(() => paint(line(), pixels()))
  return (
    <>
      <UI.Polyline class="trail-verge" points={points()} stroke-width={art().scale * 5.3} />
      <UI.Path class="trail-wash" d={art().wash} />
      <UI.Path class="trail-flecks" d={art().flecks} />
      <UI.Path class="trail-prints" d={art().prints} />
      <UI.Path
        class="trail-tip"
        d="M-3.5 -3.2Q-.4 -2.35 3.8 0Q.25 1.7 -3.2 3.05L-1.3 0Z"
        transform={art().tip + (p.reverse ? " rotate(180)" : "")}
      />
    </>
  )
}
