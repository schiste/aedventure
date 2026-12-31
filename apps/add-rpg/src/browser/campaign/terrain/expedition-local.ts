import { FRONTIER_WORLD } from "@aedventure/add-runtime-client"
import { WAYMARKS } from "@aedventure/add-runtime-client"
import { center, corners, directions } from "../world-hex"
import { emblem, gatherPaint, origin, plate, traveller, type Page } from "./expedition-paint"

type Point = [number, number]
type Brush = CanvasRenderingContext2D
const parent = corners(3000)
const span = (2 * 3000) / Math.sqrt(3)
const scale = (size: number) => (size - 8) / span

// Same six-across, half-pitch offset and row order as the home survey.
// Clip, retaining partial hexagons at the boundary. Their raw lattice
// centres can lie outside the parent so use the visible area for focus.
function clipped(x: number, y: number) {
  let poly: Point[] = corners(500).map(([u, v]) => [x + u, y + v])
  for (const [i, [a, b]] of parent.entries()) {
    const [c, d] = parent[(i + 1) % 6]
    const edge = ([u, v]: Point) => (c - a) * (v - b) - (d - b) * (u - a)
    const result: Point[] = []
    for (const [j, p] of poly.entries()) {
      const q = poly[(j + 1) % poly.length]
      const e = edge(p),
        f = edge(q)
      if (e >= 0) result.push(p)
      if ((e >= 0 && f < 0) || (f >= 0 && e < 0)) {
        const t = e / (e - f)
        result.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])
      }
    }
    poly = result
  }
  let area = 0,
    u = 0,
    v = 0
  for (const [i, [a, b]] of poly.entries()) {
    const [c, d] = poly[(i + 1) % poly.length]
    const cross = a * d - b * c
    area += cross
    u += cross * (a + c)
    v += cross * (b + d)
  }
  if (area > 2) return { x, y, u: u / (area * 3), v: v / (area * 3), area: area / 2, poly }
}

function sections() {
  const cells = []
  for (let row = -4; row <= 4; row++) {
    for (let col = -3; col <= 3; col++) {
      const part = clipped((col + (row % 2 ? 0 : 0.5)) * 500, row * 250 * Math.sqrt(3))
      if (part) cells.push(part)
    }
  }
  return cells
}
const cells = sections()
// Defer browser-native objects until the first canvas is painted.
const paths = new WeakMap<Point[], Path2D>()
function outline(points: Point[]) {
  let shape = paths.get(points)
  if (!shape) {
    shape = new Path2D("M" + points.join(" ") + "Z")
    paths.set(points, shape)
  }
  return shape
}

export function centerOf(index: number, size: number): Point {
  const cell = cells[index]
  return cell ? [size / 2 + cell.u * scale(size), size / 2 + cell.v * scale(size)] : [size / 2, size / 2]
}

// Keyboard movement follows the uncut lattice. A partial boundary cell
// has a shifted visible centroid, so a pixel-sized nudge could miss it.
export function adjacentLocal(index: number, direction: number): number | undefined {
  const c = cells[index]
  if (!c || !directions[direction]) return
  const [dx, dy] = center(...directions[direction], 500)
  const next = cells.findIndex((other) => Math.hypot(c.x + dx - other.x, c.y + dy - other.y) < 1)
  return next < 0 ? undefined : next
}

export function localAt(x: number, y: number, size: number): number | undefined {
  if (!Number.isFinite(x + y + size) || size <= 8) return
  const u = (x - size / 2) / scale(size)
  const v = (y - size / 2) / scale(size)
  return sectionAt(u, v)
}

function sectionAt(u: number, v: number): number | undefined {
  // An OSM point can sit exactly on the outer edge (e.g. Saturne at
  // Versailles). A sub-micrometre tolerance survives the pixel round trip.
  if (Math.abs(u) > 1500 + 1e-7 || Math.abs(u) + Math.sqrt(3) * Math.abs(v) > 3000 + 1e-7) return
  let nearest = Infinity,
    index
  for (const [i, cell] of cells.entries()) {
    const distance = (cell.x - u) ** 2 + (cell.y - v) ** 2
    if (distance < nearest - 1e-6) {
      nearest = distance
      index = i
    }
  }
  return index
}

// The original Loire bundle stays byte-identical. Additional districts
// arrive only when inspected. Coalesce concurrent opens, including retry.
const loire = new Set([24388, 24389, 24390, 24391, 24152, 24153, 24158, 25120, 25106, 25824, 26779, 25811])
const sites: Record<number, Page> = {}
const pending = new Map<string, Promise<void>>()
const extra: number[] = []
// Keep unknown districts and bad or stale section addresses out of both
// the cache and its touch targets. One bounded check per new survey.
function validPage(id: number, page: Page) {
  const [x0, y0] = origin(id)
  const address = (x: number, y: number) => sectionAt(x - x0, y - y0)
  return (
    page.wet.length === cells.length &&
    page.anchors.length === cells.length &&
    page.wet.every((p) => Number.isInteger(p) && p >= 0 && p <= 100) &&
    page.anchors.every((p, i) => !p.length || (p.length === 2 && address(p[0], p[1]) === i)) &&
    page.places.every(([i, x, y]) => Number.isInteger(i) && address(x, y) === i) &&
    page.bends.every(
      (row) =>
        row.length >= 2 &&
        row.length % 2 === 0 &&
        row.every(Number.isFinite) &&
        directions.some((_, d) => adjacentLocal(row[0], d) === row[1]),
    )
  )
}
declare const DecompressionStream: new (format: "gzip") => TransformStream<Uint8Array, Uint8Array>
async function download(id: number, url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error("Local survey unavailable")
  const data = await response.arrayBuffer()
  const file = new Blob([data])
  const content =
    new Uint8Array(data)[0] === 31
      ? new Response(file.stream().pipeThrough(new DecompressionStream("gzip")))
      : new Response(file)
  const pages: Record<number, Page> = await content.json()
  if (
    !pages[id] ||
    Object.keys(pages).length !== (loire.has(id) ? loire.size : 1) ||
    Object.entries(pages).some(
      ([key, p]) => (loire.has(id) && !loire.has(Number(key))) || !validPage(Number(key), p),
    )
  )
    throw Error("Incompatible local survey")
  return pages
}

export function loadLocal(id = 24388): Promise<void> {
  // The actual Beauval grounds lie west of the keeper's key at the next stop.
  if (id !== FRONTIER_WORLD.sites.approach && !WAYMARKS.has(id)) return Promise.reject(Error("Invalid district"))
  if (sites[id]) return Promise.resolve()
  const url = "/app/expedition/" + (loire.has(id) ? "sites" : "districts/" + id) + ".geo.gz"
  const current = pending.get(url)
  if (current) return current
  const request = Promise.all([download(id, url), gatherPaint()])
    .then(([pages]) => {
      Object.assign(sites, pages)
      if (!loire.has(id)) {
        extra.push(id)
        if (extra.length > 4) delete sites[extra.shift()!]
      }
    })
    .finally(() => pending.delete(url))
  pending.set(url, request)
  return request
}

// One readable miniature per 500 m piece, with all addresses retained in
// the inspector. In city centres distinguish neighbours by an actual second
// landmark instead of repeating a métro pictogram in every adjacent square.
const chosen = new WeakMap<Page, Page["places"][]>()
function landmarks(id: number, page: Page) {
  const cached = chosen.get(page)
  if (cached) return cached
  const groups = cells.map(() => [] as Page["places"])
  for (const place of page.places) groups[place[0]].push(place)
  if (!loire.has(id)) {
    const kinds = new Map<number, string>()
    for (const [j, list] of groups.entries()) {
      if (!list.length) continue
      const [, , , name, , qid] = list[0]
      const keep =
        /^(Q800627|Q3364778|Q3576007|Q651388|Q20883)$/.test(qid) ||
        /^(Château de |Cathédrale |Musée du Louvre)/.test(name)
      if (!keep && list.length > 1) {
        const previous = new Set(directions.map((_, d) => kinds.get(adjacentLocal(j, d) ?? -1)))
        const next = list.findIndex((v) => !previous.has(v[4]))
        if (next > 0) list.unshift(...list.splice(next, 1))
      }
      kinds.set(j, list[0][4])
    }
  }
  chosen.set(page, groups)
  return groups
}

export function localNames(id: number, section: number): string[] {
  const page = sites[id]
  return page ? (landmarks(id, page)[section]?.map((v) => v[3]) ?? []) : []
}

function line(ctx: Brush, shape: Path2D, width: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(shape)
}

// Stroke the entire survey in one pass so a common edge keeps the same
// ink weight as a clipped edge. A broken blue rule follows blocked water.
const borders = new WeakMap<Page, { dry: Path2D; wet: Path2D }>()
function rules(page: Page) {
  const cached = borders.get(page)
  if (cached) return cached
  const dry = new Path2D(),
    wet = new Path2D()
  cells.forEach((c, j) => (page.wet[j] >= 50 ? wet : dry).addPath(outline(c.poly)))
  const paths = { dry, wet }
  borders.set(page, paths)
  return paths
}

// A lane can run right along the cut edge. Keep the actual trail there,
// while the miniature shifts just far enough inwards to fit its silhouette.
// Bound the shift to one narrow brush width at the six clipped corners.
function place(ctx: Brush, x: number, y: number, scale: number, min: number) {
  const u = Math.abs(x),
    v = Math.abs(y)
  const root = Math.sqrt(3)
  const extent = Math.min(1500 - u, (3000 - u - root * v) / 2)
  const z = Math.max(min, Math.min(scale, (extent - 7) / 16))
  const margin = 16 * z + 7
  const right = Math.min(u, 1500 - margin)
  const inset = Math.max(0, right + root * v - 3000 + 2 * margin) / 4
  const a = Math.max(0, right - inset)
  const b = Math.min(v, (3000 - 2 * margin - a) / root)
  ctx.translate(Math.sign(x) * a, Math.sign(y) * b)
  ctx.scale(z, z)
}

// Equal duration per 500 m step, constant speed within each step. Street
// bends are paint only and can never add to or shorten a worker quote.
function progress(points: Point[], t: number): Point {
  const lengths = points.map(([x, y], j) => (j ? Math.hypot(x - points[j - 1][0], y - points[j - 1][1]) : 0))
  let left = t * lengths.reduce((a, b) => a + b, 0)
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]
    if (lengths[i] && left <= lengths[i]) {
      const ratio = left / lengths[i]
      return [x + ratio * (points[i][0] - x), y + ratio * (points[i][1] - y)]
    }
    left -= lengths[i]
  }
  return points[points.length - 1]
}

// The worker owns passability, route, price and the live position. Painting
// is a projection of that quote. No rerouting or action occurs in this file.
export function paintLocal(
  ctx: Brush,
  id: number,
  size: number,
  at: number,
  selected: number,
  path: number[],
  fraction?: number,
  addresses?: ReadonlyMap<number, string>,
): void {
  const page = sites[id]
  ctx.clearRect(0, 0, size, size)
  if (!page || size <= 8) return
  const s = scale(size)
  const px = Math.max(7, 1 / s)
  const [x, y] = origin(id)
  const anchor = (j: number): Point => {
    const p = page.anchors[j]
    return p.length ? [p[0] - x, p[1] - y] : [cells[j].u, cells[j].v]
  }
  const moving = path.length > 1 && path.every((j) => cells[j])
  const along =
    moving && fraction != null ? Math.max(0, Math.min(1, fraction)) * (path.length - 1) : undefined
  const here = along == null ? at : path[Math.round(along)]
  const active = cells[here]
  let feet = active ? anchor(here) : undefined
  const close = (j: number) => !active || Math.hypot(active.x - cells[j].x, active.y - cells[j].y) < 501
  const border = outline(parent)
  const image = plate(id, page, span)
  ctx.save()
  ctx.translate(size / 2, size / 2)
  ctx.scale(s, s)
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.setLineDash([])
  ctx.clip(border)
  ctx.drawImage(image, -span / 2, -span / 2, span, span)
  const tiles = cells.map((c) => outline(c.poly))
  for (const [j, tile] of tiles.entries()) {
    const wet = page.wet[j] >= 50
    if (wet || (j !== selected && !close(j))) {
      ctx.fillStyle = wet ? "#163d5b59" : "#26384527"
      ctx.fill(tile)
    }
  }
  const lines = rules(page)
  line(ctx, lines.dry, 1.5 * px, "#3430448a")
  line(ctx, lines.dry, 0.84 * px, "#fff7cad1")
  line(ctx, lines.wet, 1.5 * px, "#18385785")
  ctx.setLineDash([2.4 * px, 3.2 * px])
  line(ctx, lines.wet, 0.82 * px, "#caf2ffb5")
  ctx.setLineDash([])
  if (tiles[here]) {
    line(ctx, tiles[here], 3.3 * px, "#473548b2")
    line(ctx, tiles[here], 1.9 * px, "#fff4c9")
  }
  if (tiles[selected] && selected !== here) {
    const tile = tiles[selected]
    const wet = page.wet[selected] >= 50
    ctx.fillStyle = wet ? "#83c3df32" : "#fff38857"
    ctx.fill(tile)
    line(ctx, tile, 4 * px, "#342432b3")
    line(ctx, tile, 2.1 * px, wet ? "#b2ebff" : "#ffcf68")
  }
  if (moving) {
    const trail = new Path2D()
    trail.moveTo(...anchor(path[0]))
    for (let k = 1; k < path.length; k++) {
      const a = path[k - 1],
        b = path[k]
      const turns = page.bends.find(([m, n]) => m === Math.min(a, b) && n === Math.max(a, b))
      const points: Point[] = []
      if (turns) {
        for (let i = 2; i < turns.length; i += 2) points.push([turns[i] - x, turns[i + 1] - y])
        if (a > b) points.reverse()
      }
      points.push(anchor(b))
      for (const p of points) trail.lineTo(...p)
      if (along != null && along >= k - 1 && along <= k)
        feet = progress([anchor(a), ...points], along - k + 1)
    }
    line(ctx, trail, 4 * px, "#4a2e33ca")
    line(ctx, trail, 2.6 * px, "#d46e35")
    ctx.setLineDash([3.2 * px, 4.2 * px])
    line(ctx, trail, 1.3 * px, "#fff0ad")
    ctx.setLineDash([])
  }
  for (const list of landmarks(id, page)) {
    if (!list.length) continue
    const [j, u, v, , kind] = list[0]
    if (j === here || page.wet[j] >= 50 || (addresses && !addresses.has(j))) continue
    // Keep an active line legible through crowded streets. Intermediate
    // signs return as soon as the route is cleared or the walker arrives.
    if (moving && j !== selected && path.includes(j)) continue
    const c = cells[j]
    const strength = close(j) || j === selected
    const weight = Math.min(1, Math.sqrt(c.area / 200000))
    ctx.save()
    const [a, b] = anchor(j)
    const z = (j === selected ? 11.6 : strength ? 10.1 : 7.9) * weight
    place(ctx, a + 0.25 * (u - x - a), b + 0.25 * (v - y - b), z, 4.1)
    ctx.globalAlpha = strength ? 1 : 0.84
    emblem(ctx, id === FRONTIER_WORLD.sites.approach && kind === "attraction" ? "wildlife" : kind)
    ctx.restore()
  }
  if (active && feet) {
    ctx.save()
    place(ctx, ...feet, 12.6, 7.3)
    traveller(ctx)
    ctx.restore()
  }
  line(ctx, border, 2 * px, "#f7dca8")
  ctx.restore()
}
