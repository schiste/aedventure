import type { MapBrush as Brush } from "../design/geometry"
import { grain } from "./variants"

type Point = [number, number]

// Each arc is an interpolation between consecutive cell centres. Tangents
// depend on the previous and next centres, never on a new path search.
// Sample the very same curve for the roadbed and the live SVG directions.
export function bends(stops: Point[]): Point[][] {
  return stops.slice(1).map(([bx, by], i) => {
    const [ax, ay] = stops[i]
    const [px, py] = stops[i - 1] ?? stops[i]
    const [nx, ny] = stops[i + 2] ?? stops[i + 1]
    // Sample in fractions of a step so the canvas and overlay agree at
    // every scale. The verge wanders most halfway between the two stops.
    const length = Math.hypot(bx - ax, by - ay) || 1
    const x = Math.round(((ax + bx) * 2) / length)
    const y = Math.round(((ay + by) * 2) / length)
    const bow = (grain(x, y, 77) - 0.5) * 0.092
    const ripple = (grain(x, y, 41) - 0.5) * 0.058
    return Array.from({ length: 25 }, (_, j): Point => {
      const t = j / 24
      const u = 1 - t
      const a = u * u * (1 + 2 * t),
        b = t * t * (1 + 2 * u)
      const before = t * u * u * (0.48 + 0.18 * grain(i, 1, 7)),
        after = -t * t * u * (0.48 + 0.18 * grain(i + 1, 1, 7))
      const drift = 16 * t * t * u * u * (bow + ripple * Math.sin(t * Math.PI * 2))
      return [
        a * ax + b * bx + before * (bx - px) + after * (nx - ax) - drift * (by - ay),
        a * ay + b * by + before * (by - py) + after * (ny - ay) + drift * (bx - ax),
      ]
    })
  })
}

export function paintLane(ctx: Brush, arcs: Point[][]) {
  if (!arcs.length) return
  const road = new Path2D()
  const points = arcs.flat()
  road.moveTo(...points[0])
  for (const p of points) road.lineTo(...p)
  ctx.save()
  ctx.lineCap = ctx.lineJoin = "round"
  function stroke(width: number, color: string) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(road)
  }
  stroke(0.067, "#9d8b5533")
  stroke(0.043, "#8c704765")
  stroke(0.035, "#d8b677bc")
  stroke(0.022, "#ffe4a8cc")
  stroke(0.007, "#c996538e")
  const colors = ["#53694b", "#7d9655", "#ebc879", "#d3cd75", "#e9e9c2", "#9a8d62"]
  for (const [i, [x, y]] of points.entries()) {
    const [a, b] = points[i + 1] ?? points[i]
    const angle = Math.atan2(b - y, a - x)
    for (let j = 0; j < 7; j++) {
      const side = j % 2 ? 1 : -1
      const across = (0.009 + grain(i, j, 7) * 0.031) * side
      const along = (grain(i, j, 11) - 0.5) * 0.084
      ctx.fillStyle = colors[Math.floor(grain(i, j, 18) * colors.length)]
      ctx.globalAlpha = 0.24 + 0.39 * grain(i, j, 21)
      ctx.beginPath()
      ctx.ellipse(
        x + Math.cos(angle) * along - Math.sin(angle) * across,
        y + Math.sin(angle) * along + Math.cos(angle) * across,
        0.008 + grain(i, j, 15) * 0.024,
        0.004 + grain(i, j, 4) * 0.006,
        angle + grain(i, j, 13) - 0.5,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  }
  ctx.restore()
}
