import type { DiscoverySite } from "@aedventure/add-runtime-client"

// Positions use metres, east and south of the axial origin. The local
// surveys describe physical land cover. They never decide route legality.
export type Area = [water: number, woods: number, settlement: number, vines: number, fields: number]
export type Section = [col: number, row: number, metres2: number, ...cover: Area]
export type Survey = { area: Area; nearest: number; marks: number[]; sections: Section[] }
export type Commune = {
  name: string
  lat: number
  lon: number
  x: number
  y: number
  osm: number
  qid: string
  insee: string
}
export type Landmark = [x: number, y: number, name: string, kind: string, source: string]
export type Layer =
  | "water"
  | "woods"
  | "residential"
  | "vineyards"
  | "roads"
  | "rivers"
  | "streams"
  | "farms"
  | "lanes"
export interface Atlas {
  pitch: number
  local: number
  origin: [number, number]
  terrain: Record<string, Survey>
  places: Commune[]
  landmarks: Landmark[]
  paths: Record<Layer, string>
  ink: Record<Layer, Path2D>
}

export const atlasURL = new URL("./touraine.geo.gz", import.meta.url).href
export const osmCredit = "https://www.openstreetmap.org/copyright"
export const key = (q: number, r: number) => q + "," + r
export const areaOf = (pitch: number) => (Math.sqrt(3) * pitch * pitch) / 2
export function percent(area: number, total: number, fr: boolean) {
  if (area > 0 && area / total < 0.001) return "<0.1%".replace(".", fr ? "," : ".")
  return ((area * 100) / total).toLocaleString(fr ? "fr-FR" : "en-US", { maximumFractionDigits: 1 }) + "%"
}

// This package still targets the DOM types from TypeScript 4.x.
declare const DecompressionStream: new (format: "gzip") => TransformStream<Uint8Array, Uint8Array>
let cached: Promise<Atlas> | undefined
export function readAtlas() {
  // All source queries run at build time. Browsers only read this local
  // snapshot. Some hosts apply HTTP content decoding to .gz files.
  return (cached ??= download().catch((e) => {
    cached = undefined
    throw e
  }))
}
async function download(): Promise<Atlas> {
  const response = await fetch(atlasURL)
  if (!response.ok) throw Error("Touraine data unavailable")
  const data = await response.arrayBuffer()
  const file = new Blob([data])
  const content =
    new Uint8Array(data)[0] === 31
      ? new Response(file.stream().pipeThrough(new DecompressionStream("gzip")))
      : new Response(file)
  const atlas: Atlas = await content.json()
  if (atlas.pitch !== 3000 || atlas.local * 6 !== atlas.pitch || Object.keys(atlas.terrain).length !== 127)
    throw Error("Incompatible landscape")
  for (const layer of Object.keys(atlas.paths) as Layer[]) {
    atlas.paths[layer] = absolutePath(atlas.paths[layer])
  }
  atlas.ink = surveyInk(atlas.paths)
  return atlas
}

// Production writes a single relative lineto per run. Restore the original
// metre coordinates before computing spatial indices or clipping for a worker.
// Parse the integer stream directly to avoid hundreds of thousands of matches.
export function absolutePath(d: string) {
  if (!d.includes("l")) return d
  let i = 0, x = 0, y = 0
  const number = () => {
    const negative = d.charCodeAt(i) === 45
    if (negative) i++
    const start = i
    let value = 0
    while (i < d.length) {
      const digit = d.charCodeAt(i) - 48
      if (digit < 0 || digit > 9) break
      value = value * 10 + digit
      i++
    }
    if (start === i) throw Error("Invalid survey number")
    return negative ? -value : value
  }
  let out = ""
  while (i < d.length) {
    const op = d[i++]
    if (op === "Z") { out += "Z"; continue }
    if (op !== "M" && op !== "l" && op !== " ") throw Error("Invalid survey command")
    const first = op === "M"
    x = (first ? 0 : x) + number()
    if (d[i++] !== (first ? "," : " ")) throw Error("Invalid survey pair")
    y = (first ? 0 : y) + number()
    out += (first ? "M" : " ") + x + "," + y
  }
  return out
}

export type PaintingAtlas = Pick<Atlas, "paths" | "pitch" | "ink">
export function surveyInk(paths: Atlas["paths"]) {
  return Object.fromEntries(
    Object.entries(paths).map(([layer, path]) => [layer, new Path2D(path)]),
  ) as Atlas["ink"]
}

// The six centre cells straddle the axis. Boundary cells are clipped by the parent.
export function sectionOffset([col, row]: Section, pitch: number): [number, number] {
  return [(col + (row % 2 ? 0 : 0.5)) * pitch, (row * Math.sqrt(3) * pitch) / 2]
}

// Resolve each point in survey metres once. Retaining first-in-survey ties
// matters at Pernay: the village sits exactly between sections 22 and 23.
export type SurveyPoint = {
  x: number
  y: number
  index: number
  source: string
  kind: string
  label: string
}
const prepared = new WeakMap<Atlas, Map<string, SurveyPoint[]>>()
export function surveyPoints(a: Atlas, q: number, r: number): readonly SurveyPoint[] {
  const name = key(q, r)
  const survey = a.terrain[name]
  if (!survey) return []
  let cache = prepared.get(a)
  if (!cache) prepared.set(a, (cache = new Map()))
  const cached = cache.get(name)
  if (cached) return cached
  const offsets = survey.sections.map((s) => sectionOffset(s, a.local))
  const points = survey.marks.map((i) => {
    const [u, v, label, kind, source] = a.landmarks[i]
    const x = u - (q + r / 2) * a.pitch
    const y = v - (r * Math.sqrt(3) * a.pitch) / 2
    let index = 0,
      nearest = Infinity
    offsets.forEach(([a, b], j) => {
      const d = (x - a) ** 2 + (y - b) ** 2
      if (d < nearest) {
        nearest = d
        index = j
      }
    })
    return { x, y, label, kind, index, source }
  })
  cache.set(name, points)
  return points
}

// The ink pin belongs at the measured point. The illustrated sign beside
// it also needs its entire square hit target to fit in the clipped 500 m
// section and 3 km parent, including half sections at the east/west edges.
const axes = [
  [1, 0],
  [0.5, Math.sqrt(3) / 2],
  [-0.5, Math.sqrt(3) / 2],
]
export function signWidth(x: number, y: number) {
  const margin = 3 - Math.max(...axes.map(([u, v]) => Math.abs(u * x + v * y)))
  return margin < 0.1 ? 0.41 : margin < 0.4 ? 0.5 : 0.59
}
function fitSign(x: number, y: number, targetX: number, targetY: number): [number, number] {
  const radius = signWidth(x, y) / 2
  // Project against the three pairs of parallel sides of both hexagons.
  for (let pass = 0; pass < 16; pass++) {
    let clamped = false
    for (const [u, v] of axes) {
      const padding = (Math.abs(u) + Math.abs(v)) * radius
      const center = u * x + v * y
      const far = Math.min(3, center + 0.5) - padding
      const near = Math.max(-3, center - 0.5) + padding
      const distance = targetX * u + targetY * v
      const delta = Math.min(far, Math.max(near, distance)) - distance
      if (Math.abs(delta) > 1e-8) {
        targetX += delta * u
        targetY += delta * v
        clamped = true
      }
    }
    if (!clamped) break
  }
  return [targetX, targetY]
}

// A village, its church and its château can all share one 500 m section.
// The caption should identify the actual subject of the discovery.
export function pointAt(a: Atlas, q: number, r: number, k: number, source?: string): SurveyPoint | undefined {
  const marks = surveyPoints(a, q, r)
  return (source ? marks.find((m) => m.source === source) : undefined) ?? marks.find((m) => m.index === k)
}

export type Offset = (k: number) => [number, number]
export function sitePin(
  site: DiscoverySite,
  a: Atlas | undefined,
  offset: Offset,
  step: number,
): [number, number] {
  const [q, r, k, , source] = site
  const [x, y] = offset(k)
  if (!a || !step || k === 46) return [x, y]
  const mark = source ? pointAt(a, q, r, k, source) : undefined
  const [u, v] = fitSign(
    x / step,
    y / step,
    mark ? mark.x / a.local : x / step,
    mark ? mark.y / a.local : y / step,
  )
  return [u * step, v * step]
}

// The compiled SVG has one absolute M per ring or open stroke. Index the
// unmodified subpaths in source order. A ring enclosing the entire viewport
// must survive, even when none of its vertices lie inside it. The same
// holds for each hole in an even-odd polygon.
export type SurveyBounds = { left: number; top: number; right: number; bottom: number }
type PathIndex = Partial<Record<Layer, Int32Array>>
const indexed = new WeakMap<Atlas["paths"], PathIndex>()

function contours(d: string) {
  // Retain full geometry for an unknown format or a future curved layer.
  if (/[^MZ0-9 ,\-]/.test(d)) return
  const boxes = new Int32Array(6 * (d.match(/M/g)?.length ?? 0))
  let j = 0
  for (const path of d.matchAll(/M[^M]*/g)) {
    const line = path[0]
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    let pos = 1
    while (pos < line.length && line[pos] !== "Z") {
      const start = pos
      const comma = line.indexOf(",", start)
      if (comma < 0) return
      const end = line.indexOf(" ", comma)
      pos = end < 0 ? line.length : end + 1
      const x = Number(line.slice(start, comma))
      const y = Number(line.slice(comma + 1, end < 0 ? (line.endsWith("Z") ? -1 : line.length) : end))
      if (!Number.isInteger(x) || !Number.isInteger(y)) return
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
    boxes[j++] = left
    boxes[j++] = top
    boxes[j++] = right
    boxes[j++] = bottom
    boxes[j++] = path.index!
    boxes[j++] = path.index! + line.length
  }
  return boxes
}

export function focusSurvey(atlas: PaintingAtlas, view: SurveyBounds): PaintingAtlas {
  let index = indexed.get(atlas.paths)
  const layers = Object.keys(atlas.paths) as Layer[]
  if (!index) {
    index = {}
    for (const layer of layers) index[layer] = contours(atlas.paths[layer])
    indexed.set(atlas.paths, index)
  }
  // 85 m is the widest woodland stroke. Account for antialiasing and
  // painted line endings when the initial detail layer starts to fade in.
  const pad = 120
  const left = view.left * atlas.pitch - pad,
    right = view.right * atlas.pitch + pad
  const top = view.top * atlas.pitch - pad,
    bottom = view.bottom * atlas.pitch + pad
  const ink = { ...atlas.ink }
  for (const layer of layers) {
    const bounds = index[layer]
    if (!bounds) continue
    const source = atlas.paths[layer]
    let commands = ""
    for (let i = 0; i < bounds.length; i += 6) {
      if (bounds[i] > right || bounds[i + 1] > bottom || bounds[i + 2] < left || bounds[i + 3] < top) continue
      commands += source.slice(bounds[i + 4], bounds[i + 5])
    }
    ink[layer] = commands ? new Path2D(commands) : new Path2D()
  }
  return { ...atlas, ink }
}
