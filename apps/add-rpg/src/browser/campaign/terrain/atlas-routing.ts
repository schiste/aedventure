import { adjacent, range, xy } from "./atlas-grid"

const count = 240 * 160
const valid = (i: number) => Number.isInteger(i) && i >= 0 && i < count

// Geometry only. Cache the six immutable slots, never an itinerary or a
// passability decision from an earlier save. A border edge is -1.
let slots: Int32Array | undefined
function neighbours() {
  if (!slots) {
    slots = new Int32Array(count * 6)
    for (let i = 0; i < count; i++) for (let d = 0; d < 6; d++) slots[i * 6 + d] = adjacent(i, d)
  }
  return slots
}

const paved = (grid: Uint8Array, i: number, d: number, j: number) =>
  !!((grid[4 * i + 1] & (1 << d)) | (grid[4 * j + 1] & (1 << (d + 3) % 6)))

// Breadth first for the actual time price, then prefer roads among routes
// of equal duration. All parents in a layer settle before any child leaves
// the queue, so the more sheltered-looking road cannot add a hidden detour.
// Omit the currently closed exit reported by the worker. Only the worker may
// quote or commit an individual step, including an entry to the home disk.
export function itinerary(grid: Uint8Array, from: number, to: number, disk: Set<number>, closedExit?: number): number[] {
  if (grid.length !== count * 4 || !valid(from) || !valid(to) || !grid[from * 4] || !grid[to * 4]) return []
  if (from === to) return [from]
  if (disk.has(from) && disk.has(to)) return []

  const cells = neighbours()
  const queue = new Uint16Array(count),
    prev = new Uint16Array(count),
    depth = new Uint16Array(count),
    roads = new Uint16Array(count)
  let head = 0,
    tail = 0
  queue[tail++] = from
  depth[from] = 1
  while (head < tail) {
    const i = queue[head++]
    if (depth[to] && depth[i] === depth[to]) break
    for (let d = 0; d < 6; d++) {
      const j = cells[i * 6 + d]
      if (i === from && j === closedExit) continue
      if (j < 0 || !grid[j * 4] || (depth[j] && depth[j] <= depth[i]) || (j !== to && disk.has(j))) continue
      const value = roads[i] + Number(paved(grid, i, d, j))
      if (!depth[j]) {
        depth[j] = depth[i] + 1
        queue[tail++] = j
      } else if (value <= roads[j]) continue
      roads[j] = value
      prev[j] = i
    }
  }
  if (!depth[to]) return []
  const route = Array<number>(depth[to])
  let node = to
  for (let n = route.length - 1; n >= 0; n--) {
    route[n] = node
    node = prev[node]
  }
  return route
}

// In ordinary game hours at the standard rate of one per 3 km crossing.
// The UI must replace this estimate with the worker's current first quote.
export function itineraryCost(grid: Uint8Array, path: number[]): number {
  if (grid.length !== count * 4 || !path.length) return Infinity
  for (let i = 0; i < path.length; i++) {
    const id = path[i]
    if (!valid(id) || !grid[id * 4] || (i > 0 && range(path[i - 1], id) !== 1)) return Infinity
  }
  return path.length - 1
}

type Point = [number, number]
type Run = [x: number, y: number, along: number]

// Index original polylines, retaining where the compiler broke a road at
// a junction. Never connect two unrelated roads just because they cross.
function roadsByRegion(ways: number[][]) {
  const blocks = new Map<number, number[][]>()
  for (const way of ways) {
    let previous: number | undefined
    for (let i = 0; i < way.length; i += 2) {
      const x = way[i] / 12000,
        y = way[i + 1] / 12000
      const dx = i ? way[i - 2] / 12000 - x : 0,
        dy = i ? way[i - 1] / 12000 - y : 0
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))))
      for (let j = 0; j < n; j++) {
        const key = Math.floor(x + (j * dx) / n) + 1024 * Math.floor(y + (j * dy) / n)
        if (key === previous) continue
        const part = blocks.get(key)
        if (part) part.push(way)
        else blocks.set(key, [way])
        previous = key
      }
    }
  }
  return blocks
}

function fit(roads: Map<number, number[][]>, start: Point, end: Point): Point[] {
  const [x, y] = start,
    dx = end[0] - x,
    dy = end[1] - y
  const nearby = new Set<number[]>()
  const bx = Math.floor((x + dx / 2) / 4),
    by = Math.floor((y + dy / 2) / 4)
  for (let row = by - 1; row <= by + 1; row++)
    for (let col = bx - 1; col <= bx + 1; col++) {
      for (const way of roads.get(col + 1024 * row) ?? []) nearby.add(way)
    }

  let best: Point[] = []
  let cost = 2.3
  const evaluate = (run: Run[]) => {
    if (run.length < 2) return
    if (run[0][2] > run[run.length - 1][2]) run.reverse()
    const first = run[0],
      last = run[run.length - 1]
    if (first[2] > 0.5 || last[2] < 0.5 || last[2] - first[2] < 0.18) return
    // Same approach weighting as the Studio walking paint. Endpoints are
    // the two canonical centres and all road knots stay inside their strip.
    let length = 0
    for (let k = 1; k < run.length; k++) {
      length += Math.hypot(run[k][0] - run[k - 1][0], run[k][1] - run[k - 1][1])
      if (run[k][2] < run[k - 1][2] - 0.03) return
    }
    const score =
      length + 2.5 * (Math.hypot(first[0] - x, first[1] - y) + Math.hypot(last[0] - end[0], last[1] - end[1]))
    if (score >= cost) return
    cost = score
    best = [start, ...run.map(([u, v]): Point => [u, v]), end]
  }
  for (const way of nearby) {
    let run: Run[] = []
    for (let i = 2; i < way.length; i += 2) {
      const a = way[i - 2] / 3000,
        b = way[i - 1] / 3000,
        c = way[i] / 3000,
        d = way[i + 1] / 3000
      if (
        Math.min(a, c) > x + 1.15 ||
        Math.max(a, c) < x - 1.15 ||
        Math.min(b, d) > y + 1.15 ||
        Math.max(b, d) < y - 1.15
      ) {
        if (run.length) {
          evaluate(run)
          run = []
        }
        continue
      }
      const n = Math.ceil(Math.hypot(c - a, d - b) * 14)
      for (let k = run.length ? 1 : 0; k <= n; k++) {
        const u = a + ((c - a) * k) / n,
          v = b + ((d - b) * k) / n
        const t = (u - x) * dx + (v - y) * dy
        if (t > 0.02 && t < 0.98 && Math.abs((u - x) * dy - (v - y) * dx) < 0.267) {
          // Interior samples are collinear. Retain the ends of each run
          // and any real bends, even on a long straight through both cells.
          const prev = run[run.length - 2],
            cur = run[run.length - 1]
          if (prev && cur) {
            const area = (cur[0] - prev[0]) * (v - cur[1]) - (cur[1] - prev[1]) * (u - cur[0])
            if (Math.abs(area) < 1e-8) run.pop()
          }
          run.push([u, v, t])
        } else if (run.length) {
          evaluate(run)
          run = []
        }
      }
    }
    evaluate(run)
  }
  return best
}

// Output uses the same units as xy(). Empty means draw the normal foot
// trail. An edge bit alone is insufficient proof of a connected road.
export function roadTrace(grid: Uint8Array, ways: number[][]) {
  const roads = roadsByRegion(ways)
  const cache = new Map<number, Point[]>()
  return (from: number, to: number): Point[] => {
    if (!valid(from) || !valid(to) || range(from, to) !== 1) return []
    const a = Math.min(from, to),
      b = Math.max(from, to)
    const key = a * count + b
    let points = cache.get(key)
    if (!points) {
      let dir = 0
      while (dir < 6 && adjacent(a, dir) !== b) dir++
      points = dir < 6 && paved(grid, a, dir, b) ? fit(roads, xy(a), xy(b)) : []
      if (cache.size >= 384) cache.clear()
      cache.set(key, points)
    }
    return from === a ? points : points.slice().reverse()
  }
}
