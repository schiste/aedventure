import { paintSurface } from "../design/geometry"
import { nearest } from "./atlas-grid"
import { grain } from "./variants"

type Brush = CanvasRenderingContext2D
type Point = [number, number]
type Patch = [id: number, x: number, y: number]
type Venue = [index: number, x: number, y: number, name: string, category: string, source: string]
export type Ecology = {
  cover: Uint8Array
  light: HTMLCanvasElement
  venues: Map<number, Venue>
}

// The public register documents the north-up packed raster. One observation
// every 375 m is independent of the game's 500 m sections and passage gates.
const west = -145,
  north = -84,
  width = 242,
  height = 140
const stride = width * 8
const kind = (data: Uint8Array, i: number) => (i & 1 ? data[i >> 1] & 15 : data[i >> 1] >> 4)
export function habitat(detail: Ecology, x: number, y: number) {
  const u = Math.floor((x - west) * 8),
    v = Math.floor((y - north) * 8)
  return u < 0 || v < 0 || u >= stride || v >= height * 8 ? 0 : kind(detail.cover, u + stride * v)
}

// Low mountains and river valleys cast a cool shadow to the south-east.
// The tiny, smooth sheet represents relative relief, never precise heights.
function relief(bytes: Uint8Array) {
  const page = paintSurface()
  page.width = width * 2
  page.height = height * 2
  const ctx = page.getContext("2d")!
  const view = ctx.createImageData(page.width, page.height)
  for (let i = 0; i < page.width * page.height; i++) {
    const n = kind(bytes, i) - 8
    if (!n) continue
    view.data[i * 4] = n > 0 ? 255 : 37
    view.data[i * 4 + 1] = n > 0 ? 233 : 65
    view.data[i * 4 + 2] = n > 0 ? 162 : 89
    view.data[i * 4 + 3] = Math.abs(n) * 11
  }
  ctx.putImageData(view, 0, 0)
  return page
}

declare const DecompressionStream: new (format: "gzip") => TransformStream<Uint8Array, Uint8Array>
export async function readEcology(): Promise<Ecology> {
  const controller = new AbortController()
  const expiry = setTimeout(() => controller.abort(), 8000)
  let bytes: Uint8Array
  try {
    const reply = await fetch("/app/expedition/ecology.geo.gz", { signal: controller.signal })
    if (!reply.ok) throw Error("No ecological survey")
    bytes = new Uint8Array(await reply.arrayBuffer())
  } finally {
    clearTimeout(expiry)
  }
  if (bytes[0] === 31) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
    bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  }
  const decode = new TextDecoder()
  const end = 8 + width * height * 32
  const names = end + width * height * 2
  if (bytes.length <= names || decode.decode(bytes.subarray(0, 8)) !== "AECO001\n")
    throw Error("Unknown ecological survey")
  const places: Venue[] = JSON.parse(decode.decode(bytes.subarray(names)))
  const venues = new Map<number, Venue>()
  for (const entry of places) {
    const [i, x, y, name, category] = entry
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= 38400 ||
      !Number.isFinite(x + y) ||
      nearest(x / 3000, y / 3000) !== i ||
      typeof name !== "string" ||
      typeof category !== "string" ||
      venues.has(i)
    )
      throw Error("Invalid place")
    venues.set(i, entry)
  }
  return { cover: bytes.subarray(8, end), light: relief(bytes.subarray(end, names)), venues }
}

// Every neighbouring pair shares the same shifted corners, even where an
// observed parcel crosses a 3 km side. Only outside corners of natural
// patches taper. Adjacent rows of the same cover meet at their true edge.
function corner(data: Uint8Array, x: number, y: number): Point {
  const i = x + y * stride
  const a = group(kind(data, i - stride - 1)),
    b = group(kind(data, i - stride))
  const c = group(kind(data, i - 1)),
    d = group(kind(data, i))
  // Soften the stair steps of sampled boundaries. At three-to-one
  // corners, draw every adjoining edge toward the same outlying sample.
  let u = 0,
    v = 0
  if (a === b && c !== d) {
    u = a === c ? 0.21 : a === d ? -0.21 : 0
    v = Math.abs(u)
  } else if (c === d && a !== b) {
    u = c === a ? 0.21 : c === b ? -0.21 : 0
    v = -Math.abs(u)
  }
  u += 0.36 * (grain(x, y, 312) - 0.5)
  v += 0.36 * (grain(x, y, 914) - 0.5)
  return [west + (x + u) / 8, north + (y + v) / 8]
}
const group = (k: number) => (k === 4 || k === 5 ? 3 : k === 10 ? 9 : k)
function parcel(p: Path2D, data: Uint8Array, k: number, i: number, a: Point, b: Point, c: Point, d: Point) {
  const shape = group(k)
  if (shape === 9 || k === 2 || k === 7 || k === 8) {
    p.moveTo(...a)
    p.lineTo(...b)
    p.lineTo(...c)
    p.lineTo(...d)
  } else {
    const top = group(kind(data, i - stride)) === shape
    const right = group(kind(data, i + 1)) === shape
    const bottom = group(kind(data, i + stride)) === shape
    const left = group(kind(data, i - 1)) === shape
    p.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if (top || right) p.lineTo(...b)
    p.quadraticCurveTo(...b, (b[0] + c[0]) / 2, (b[1] + c[1]) / 2)
    if (right || bottom) p.lineTo(...c)
    p.quadraticCurveTo(...c, (c[0] + d[0]) / 2, (c[1] + d[1]) / 2)
    if (bottom || left) p.lineTo(...d)
    p.quadraticCurveTo(...d, (d[0] + a[0]) / 2, (d[1] + a[1]) / 2)
    if (left || top) p.lineTo(...a)
    p.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
  }
  p.closePath()
}

const wash = [
  "",
  "",
  "#82a25757",
  "#5b7c363c",
  "#103d507a",
  "#42604754",
  "#78995577",
  "#8fa8429e",
  "#c1ad4a9d",
  "#af746991",
  "#6a718b97",
  "#b2a18c8d",
  "#528d85a4",
  "#4f98b2a1",
  "#b2c5bd87",
  "#6797569d",
]

export function paintHabitats(
  c: Brush,
  detail: Ecology,
  tiles: Patch[],
  px: number,
  canopy: CanvasPattern,
  water: CanvasPattern,
) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const [, x, y] of tiles) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
  }
  const x0 = Math.max(0, Math.floor(left - west - 1)),
    x1 = Math.min(width, Math.ceil(right - west + 1))
  const y0 = Math.max(0, Math.floor(top - north - 1)),
    y1 = Math.min(height, Math.ceil(bottom - north + 1))
  const w = x1 - x0,
    h = y1 - y0
  if (w <= 0 || h <= 0) return false
  c.drawImage(detail.light, x0 * 2, y0 * 2, w * 2, h * 2, x0 + west, y0 + north, w, h)
  // Large admin views have thousands of open hexes. At that scale the
  // broad cover class is sufficient, while retaining the measured relief.
  if (px < 33 || w * h > 430) return false
  const paths = Array.from({ length: 16 }, () => new Path2D())
  const rows = new Path2D(),
    reefs = new Path2D(),
    grove = new Path2D()
  const eaves = new Path2D(),
    shade = new Path2D(),
    tile = new Path2D(),
    canopyLight = new Path2D(),
    canopyShade = new Path2D()
  let previous: Point[] = [],
    next: Point[] = []
  const row = (points: Point[], y: number) => {
    for (let i = 0; i <= w * 8; i++) points[i] = corner(detail.cover, i + x0 * 8, y)
  }
  row(previous, y0 * 8)
  for (let y = y0 * 8; y < y1 * 8; y++) {
    row(next, y + 1)
    for (let u = 0; u < w * 8; u++) {
      const x = u + x0 * 8,
        i = y * stride + x,
        k = kind(detail.cover, i)
      if (k < 2) continue
      const a = previous[u],
        b = previous[u + 1],
        d = next[u],
        e = next[u + 1]
      parcel(paths[k], detail.cover, k, i, a, b, e, d)
      if (px < 76) continue
      if (k >= 3 && k <= 5) {
        if (group(kind(detail.cover, i - stride)) !== 3) {
          canopyLight.moveTo(a[0], a[1] + 0.011)
          canopyLight.lineTo(b[0], b[1] + 0.011)
        }
        if (group(kind(detail.cover, i + stride)) !== 3) {
          canopyShade.moveTo(d[0], d[1] + 0.002)
          canopyShade.lineTo(e[0], e[1] + 0.002)
        }
      }
      // Low-contrast slate and warm render suggest the built fabric of
      // mapped neighbourhoods. These strokes carry no route or address.
      if (px >= 106 && (k === 9 || k === 10)) {
        const slope = grain(x >> 1, y >> 1, 237) - 0.5
        const count = k === 9 ? 2 + Math.floor(5 * grain(i, 2, 304)) : 2
        for (let j = 0; j < count; j++) {
          const m = (a[0] + b[0] + d[0] + e[0]) * 0.25 + (grain(i, j, 88) - 0.5) * 0.09
          const n = (a[1] + b[1] + d[1] + e[1]) * 0.25 + (grain(i, j, 19) - 0.5) * 0.09
          const size = (k === 9 ? 0.012 : 0.021) * (0.5 + grain(i, j, 707))
          const dy = size * (slope + 0.3 * (grain(i, j, 312) - 0.5))
          const roof = k === 9 && grain(i, j, 38) > 0.52 ? tile : shade
          roof.moveTo(m - size, n - dy)
          roof.lineTo(m - size * 0.5, n - dy * 0.5 - 0.004)
          roof.lineTo(m + size * 0.9, n + dy)
          eaves.moveTo(m - size * 0.7, n - dy + 0.006)
          eaves.lineTo(m + size, n + dy + 0.006)
        }
      }
      if (k === 8 || k === 7) {
        for (let l = 0; l < 4; l++) {
          const f = (l + 0.5) / 4
          rows.moveTo(a[0] + (d[0] - a[0]) * f, a[1] + (d[1] - a[1]) * f)
          rows.lineTo(b[0] + (e[0] - b[0]) * f, b[1] + (e[1] - b[1]) * f)
        }
      }
      if (k === 13 || k === 12) {
        reefs.moveTo((a[0] + d[0]) * 0.48 + (b[0] + e[0]) * 0.02, (a[1] + d[1]) / 2)
        reefs.lineTo((a[0] + b[0] + d[0] + e[0]) / 4, (a[1] + d[1]) / 2 + 0.003)
      }
      if (k === 3 || k === 4 || k === 5 || k === 7) {
        const m = (a[0] + e[0]) / 2,
          n = (a[1] + e[1]) / 2
        for (let j = 0; j < 4; j++) {
          const u = m + 0.11 * (grain(i, j, 55) - 0.5),
            v = n + 0.11 * (grain(i, j, 157) - 0.5)
          grove.moveTo(u - 0.011, v)
          grove.quadraticCurveTo(u, v - 0.012, u + 0.008, v - 0.006)
        }
      }
    }
    const temp = previous
    previous = next
    next = temp
  }
  c.save()
  c.lineCap = c.lineJoin = "round"
  function line(path: Path2D, color: string, size: number) {
    c.strokeStyle = color
    c.lineWidth = Math.max(0.5 / px, size)
    c.stroke(path)
  }
  for (let k = 2; k < 16; k++) {
    const forest = k >= 3 && k <= 5
    if (forest || k === 13) {
      c.globalAlpha = forest ? 0.92 : 0.89
      c.fillStyle = forest ? canopy : water
      c.fill(paths[k])
      c.globalAlpha = 1
    }
    c.fillStyle = wash[k]
    c.fill(paths[k])
  }
  if (px >= 76) {
    line(rows, "#42583270", 0.008)
    line(reefs, "#dbf2c88a", 0.007)
    line(canopyShade, "#17444062", 0.026)
    line(canopyLight, "#b8ce6150", 0.025)
    line(grove, "#b8bf5b5c", 0.014)
  }
  if (px >= 106) {
    c.lineCap = "butt"
    line(shade, "#43345178", 0.009)
    line(tile, "#a3482c8a", 0.009)
    line(eaves, "#ffe2ac98", 0.007)
  }
  c.restore()
  return true
}
