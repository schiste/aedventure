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
    return Array.from({ length: 17 }, (_, j): Point => {
      const t = j / 16
      const u = 1 - t
      const a = u * u * (1 + 2 * t),
        b = t * t * (1 + 2 * u)
      const before = t * u * u * (0.48 + 0.18 * grain(i, 1, 7)),
        after = -t * t * u * (0.48 + 0.18 * grain(i + 1, 1, 7))
      return [
        a * ax + b * bx + before * (bx - px) + after * (nx - ax),
        a * ay + b * by + before * (by - py) + after * (ny - ay),
      ]
    })
  })
}

export function paintLane(ctx: CanvasRenderingContext2D, stops: Point[]) {
  if (stops.length < 2) return
  const road = new Path2D()
  const points = bends(stops).flat()
  road.moveTo(...points[0])
  for (const p of points) road.lineTo(...p)
  ctx.save()
  ctx.lineWidth = 0.16
  ctx.lineCap = ctx.lineJoin = "round"
  function stroke(width: number, color: string) {
    ctx.strokeStyle = color
    ctx.lineWidth = width * 0.64
    ctx.stroke(road)
  }
  stroke(0.15, "#71924a32")
  stroke(0.09, "#77644f6e")
  stroke(0.073, "#d1af73")
  stroke(0.055, "#f2d594")
  stroke(0.038, "#fff1c6")
  stroke(0.011, "#cc934894")
  const colors = ["#53694b", "#7d9655", "#ebc879", "#d3cd75", "#e9e9c2", "#9a8d62"]
  for (const [i, [x, y]] of points.entries()) {
    const [a, b] = points[i + 1] ?? points[i]
    const angle = Math.atan2(b - y, a - x)
    for (let j = 0; j < 11; j++) {
      const side = j % 2 ? 1 : -1
      const across = (0.018 + grain(i, j, 7) * 0.037) * side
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
