import { bends } from "./road"
import { tracks } from "./road-data"

type Point = [number, number]
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Round corners within the road corridor, then sample at even intervals
// so the Hero does not slow down at a densely mapped junction.
function sample(points: Point[]): Point[] {
  const smooth: Point[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]
    smooth.push(lerp(p, points[i - 1], 0.15), lerp(p, points[i + 1], 0.15))
  }
  smooth.push(points[points.length - 1])
  const lengths = [0]
  for (let i = 1; i < smooth.length; i++) {
    lengths.push(lengths[i - 1] + distance(smooth[i - 1], smooth[i]))
  }
  let k = 1
  const result = [points[0]]
  for (let j = 1; j < 24; j++) {
    const at = (lengths[lengths.length - 1] * j) / 24
    while (lengths[k] < at) k++
    result.push(lerp(smooth[k - 1], smooth[k], (at - lengths[k - 1]) / (lengths[k] - lengths[k - 1])))
  }
  result.push(points[points.length - 1])
  return result
}

// The same three undirected axes and row order as compile-roads.py.
// Only adjacent *world* centres get a survey trace. A missing link uses
// the ordinary hand-painted footpath; the worker's route never changes.
const cache = new Map<number, Point[]>()
export function roadArcs(stops: Point[], pitch: number): Point[][] {
  const axial = stops.map(([x, y]) => {
    const r = Math.round((2 * y) / (Math.sqrt(3) * pitch))
    return [Math.round(x / pitch - r / 2), r]
  })
  return stops.slice(1).map((_, i) => {
    const [q, r] = axial[i],
      [u, v] = axial[i + 1]
    const reverse = q > u || (q === u && r > v)
    const axis = q === u ? 1 : r === v ? 0 : 2
    const [x, y] = axial[reverse ? i + 1 : i]
    const id = ((x + 6) * 13 + y + 6) * 3 + axis
    if (Math.abs(distance(stops[i], stops[i + 1]) - pitch) > 0.0001) return bends([stops[i], stops[i + 1]])[0]
    let path = cache.get(id)
    if (!path) {
      const knots = tracks[id]?.split(" ").map((p): Point => {
        const [a, b] = p.split(",").map(Number)
        return [a / 3000, b / 3000]
      })
      const unit = ([x, y]: Point): Point => [x / pitch, y / pitch]
      const a = unit(stops[reverse ? i + 1 : i]),
        b = unit(stops[reverse ? i : i + 1])
      // Fallback tracks must be identical for a single step, the six-step
      // opening road, and the same leg walked in reverse.
      path = sample(knots ? [a, ...knots, b] : bends([a, b])[0])
      cache.set(id, path)
    }
    const arc = path.map(([a, b]): Point => [a * pitch, b * pitch])
    if (reverse) arc.reverse()
    arc[0] = stops[i]
    arc[arc.length - 1] = stops[i + 1]
    return arc
  })
}

// Progress is measured in equal turns, even on a winding road.
export function alongRoad(arcs: Point[][], progress: number): Point {
  if (!arcs.length) return [0, 0]
  const position = Math.max(0, Math.min(1, progress)) * arcs.length
  const i = Math.min(arcs.length - 1, Math.floor(position))
  const arc = arcs[i]
  const t = (position - i) * (arc.length - 1)
  const j = Math.min(arc.length - 2, Math.floor(t))
  return lerp(arc[j], arc[j + 1], t - j)
}
