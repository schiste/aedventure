import type { Chart, MapPass } from "./atlas-grid"
import { indexOf, root, range, xy } from "./atlas-grid"
import { roadTrace } from "./atlas-routing"
import { restoreVectors, type Linework } from "./atlas-vectors"
import { corners } from "../world-hex"
import { paintSurface } from "../design/geometry"
import { FRONTIER_WORLD, REGION_PLACES, WAYMARKS } from "@aedventure/add-runtime-client"
import { emblem, recentPlate } from "./expedition-paint"
import { habitat, paintHabitats, readEcology, type Ecology } from "./expedition-ecology"
import fieldsURL from "./fields.webp"
import waterURL from "./reflections.webp"
import canopyURL from "./escarpment.webp"
import { grain } from "./variants"

type Village = [
  cell: number,
  x: number,
  y: number,
  name: string,
  qid: string,
  kind: string,
  population: number,
]
type File = Linework & { places: Village[]; grid: string }
type Brush = CanvasRenderingContext2D
type Point = [number, number]
type Range = { left: number; right: number; top: number; bottom: number }
type Patch = [id: number, x: number, y: number]
declare const DecompressionStream: new (format: "gzip") => TransformStream<Uint8Array, Uint8Array>

// Ground colour and road geometry remain public. In detailed districts the
// 500 m sheet owns individual monuments, venue signs and their proper names.
const detailed = (id: number) => WAYMARKS.has(id) || id === FRONTIER_WORLD.sites.approach
const km = 3000,
  rowStep = Math.sqrt(3) / 2
const wash = ["#6b9595", "#c6b774", "#567960", "#b06e51", "#9d9783", "#7aa29b", "#dbb571", "#a3a455"]
const sides = corners()
function tile(path: Path2D, x: number, y: number, d = 1) {
  for (let n = 0; n < 6; n++) {
    const [u, v] = sides[n]
    if (!n) path.moveTo(x + u * d, y + v * d)
    else path.lineTo(x + u * d, y + v * d)
  }
  path.closePath()
}

function stroke(c: Brush, p: Path2D, color: string, w: number) {
  c.strokeStyle = color
  c.lineWidth = w
  c.lineJoin = c.lineCap = "round"
  c.stroke(p)
}

function surface(w: number, h: number) {
  const sheet = paintSurface()
  sheet.width = w
  sheet.height = h
  return sheet.getContext("2d")!
}

// World north never rotates. Blend a band of the original painting over
// itself on each axis instead of stamping a repeated square in every cell.
function paper(image: HTMLImageElement, height = image.height) {
  const side = 768,
    bleed = 158,
    size = side + bleed
  const source = surface(size, size)
  source.drawImage(image, 0, 0, image.width, height, 0, 0, size, size)
  const blend = (image: HTMLCanvasElement, horizontal: boolean) => {
    const ctx = surface(horizontal ? side : image.width, horizontal ? image.height : side)
    ctx.drawImage(image, 0, 0)
    const fade = ctx.createLinearGradient(0, 0, horizontal ? bleed : 0, horizontal ? 0 : bleed)
    fade.addColorStop(0, "#0000")
    fade.addColorStop(1, "#000")
    ctx.globalCompositeOperation = "destination-in"
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, size, size)
    ctx.globalCompositeOperation = "destination-over"
    ctx.drawImage(image, horizontal ? -side : 0, horizontal ? 0 : -side)
    return ctx.canvas
  }
  const horizontally = blend(source.canvas, true)
  source.canvas.width = 1
  const both = blend(horizontally, false)
  horizontally.width = 1
  return both
}

function texture(c: Brush, sheet: HTMLCanvasElement, width: number, angle = 0) {
  const paint = c.createPattern(sheet, "repeat")!
  paint.setTransform(new DOMMatrix().rotate(angle).scale(width / sheet.width))
  return paint
}

// One copy of each actual segment, indexed by region. Split unusually long
// links before indexing, so a pan into their middle cannot lose the line.
type Lines = Map<number, Path2D>
const width = 8
const group = (x: number, y: number) => x + 1024 * y
function index(ways: number[][], river = false): Lines {
  const regions: Lines = new Map()
  for (const way of ways) {
    let x = way[0] / km,
      y = way[1] / km,
      previous: Path2D | undefined
    for (let i = 2; i < way.length; i += 2) {
      const u = way[i] / km,
        v = way[i + 1] / km
      const count = Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v)) / width)
      for (let j = 1; j <= count; j++) {
        const a = x + ((u - x) * (j - 1)) / count,
          b = y + ((v - y) * (j - 1)) / count
        const k = group(Math.floor(a / width), Math.floor(b / width))
        let path = regions.get(k)
        if (!path) regions.set(k, (path = new Path2D()))
        if (path !== previous) path.moveTo(a, b)
        const nextX = way[i + 2] / km,
          nextY = way[i + 3] / km
        if (
          river &&
          j === count &&
          i + 3 < way.length &&
          group(Math.floor(u / width), Math.floor(v / width)) === k
        ) {
          // Leave every confluence and road vertex fixed. The bank eases
          // into its next segment inside the 65 m survey simplification.
          const before = Math.hypot(u - a, v - b),
            after = Math.hypot(nextX - u, nextY - v)
          const r = Math.min(0.032, before * 0.34, after * 0.34)
          path.lineTo(u + ((a - u) * r) / before, v + ((b - v) * r) / before)
          path.quadraticCurveTo(u, v, u + ((nextX - u) * r) / after, v + ((nextY - v) * r) / after)
        } else path.lineTo(x + ((u - x) * j) / count, y + ((v - y) * j) / count)
        previous = path
      }
      x = u
      y = v
    }
  }
  return regions
}
function nearby(bounds: Range, lines: Lines) {
  const result = new Path2D()
  for (let y = Math.floor(bounds.top / width) - 1; y <= bounds.bottom / width + 1; y++)
    for (let x = Math.floor(bounds.left / width) - 1; x <= bounds.right / width + 1; x++) {
      const path = lines.get(group(x, y))
      if (path) result.addPath(path)
    }
  return result
}

// The one mainland shore traverses the survey from south to north. Close
// it beyond the western frame. Island rings cut back out of the Atlantic.
function coast(ways: number[][]) {
  const sea = new Path2D(),
    edge = new Path2D()
  for (const way of ways) {
    const path = new Path2D()
    path.moveTo(way[0] / km, way[1] / km)
    for (let n = 2; n < way.length; n += 2) {
      const a = way[n - 2] / km,
        b = way[n - 1] / km
      const x = way[n] / km,
        y = way[n + 1] / km
      const dx = x - a,
        dy = y - b,
        d = Math.hypot(dx, dy)
      const subdivisions = Math.ceil(d * 11)
      for (let j = 1; j < subdivisions; j++) {
        // Keep every original vertex. A dry-brush edge falls within the
        // source's 100 m line simplification, without shifting any address.
        const k = ((grain(way[n], n, j) - 0.5) * 0.043) / d
        path.lineTo(a + (dx * j) / subdivisions + dy * k, b + (dy * j) / subdivisions - dx * k)
      }
      path.lineTo(x, y)
    }
    edge.addPath(path)
    const end = way[way.length - 1] / km,
      start = way[1] / km
    if (Math.abs(end - start) > 120) {
      path.lineTo(-150, end)
      path.lineTo(-150, start)
    }
    path.closePath()
    sea.addPath(path)
  }
  return { sea, edge }
}
type Artwork = {
  ecology?: Ecology
  grid: Uint8Array
  places: Map<number, Village[]>
  fields: HTMLCanvasElement
  water: HTMLCanvasElement
  canopy: HTMLCanvasElement
  coast: ReturnType<typeof coast>
  rivers: Lines
  roads: Lines
}

function ocean(c: Brush, art: Artwork, pitch: number, post = false) {
  const { sea, edge } = art.coast
  c.fillStyle = post ? "#9fb5a4" : texture(c, art.water, 5.3)
  c.fill(sea, "evenodd")
  c.save()
  c.clip(sea, "evenodd")
  if (!post) {
    c.fillStyle = "#678a8958"
    c.fill(sea, "evenodd")
    stroke(c, edge, "#69cec42c", 0.32)
    stroke(c, edge, "#aae1b735", 0.15)
    stroke(c, edge, "#f1f0b58a", 0.048)
    c.setLineDash([0.028, 0.037, 0.06, 0.02, 0.15, 0.13, 0.06, 0.037])
    stroke(c, edge, "#fff8c4ac", 0.06)
  } else {
    c.globalAlpha = 0.13
    c.fillStyle = texture(c, art.water, 53)
    c.fill(sea, "evenodd")
    c.globalAlpha = 1
  }
  c.restore()
  stroke(c, edge, post ? "#426471" : "#536659", Math.max(1 / pitch, 0.014))
}

// Reuse a single low-resolution sheet for the waybill. It does not write
// to the sight or discovery sets. At a walking scale all unknown land
// recedes back into the painting.
const plateScale = 7,
  plateWidth = 241,
  left = -144.5,
  top = -96.7 * rowStep
// The long-distance waybill is a single printed sheet. Everything in
// this pass is baked once, outside the zoom/pan loop. Work in sheet
// pixels so the registration of all geography stays exact.
function finishWaybill(c: Brush) {
  const { width: w, height: h } = c.canvas
  c.save()
  c.resetTransform()
  // Broad accordion folds, with a much narrower line of bare paper at
  // the crease. Keep the wash faint so it never looks like a grid.
  for (let i = 1; i < 4; i++) {
    const x = Math.round((w * i) / 4)
    const k = i % 2 ? 1 : -1
    const light = c.createLinearGradient(x - k * 65, 0, x + k * 65, 0)
    light.addColorStop(0, "#61472d00")
    light.addColorStop(0.47, "#61472d2e")
    light.addColorStop(0.5, "#fff0ceae")
    light.addColorStop(0.53, "#fff0ce37")
    light.addColorStop(1, "#fff0ce00")
    c.fillStyle = light
    c.fillRect(x - 65, 0, 130, h)
  }
  // Printer's rules and 30 km divisions. The ink runs into the same
  // paper on all four sides. The fingers of the torn edge stay outside
  // the playable centre of the plan.
  c.strokeStyle = "#ebd9aaed"
  c.lineWidth = 30
  c.strokeRect(0, 0, w, h)
  c.strokeStyle = "#704c2d"
  c.lineWidth = 2.4
  c.strokeRect(10, 10, w - 20, h - 20)
  c.lineWidth = 1
  c.strokeRect(14, 14, w - 28, h - 28)
  c.fillStyle = "#775338"
  for (let x = w / 2; x < w - 14; x += 10 * plateScale) {
    for (const pos of [x, w - x]) {
      c.fillRect(pos - 2, 4, 4, 7)
      c.fillRect(pos - 2, h - 11, 4, 7)
    }
  }
  for (let y = h / 2; y < h - 14; y += 10 * plateScale) {
    for (const pos of [y, h - y]) {
      c.fillRect(4, pos - 2, 7, 4)
      c.fillRect(w - 11, pos - 2, 7, 4)
    }
  }
  const deckle = new Path2D()
  for (let i = 0; i <= w; i += 4) deckle.lineTo(i, 1 + grain(i, 0, 9) * 5)
  for (let j = 0; j <= h; j += 4) deckle.lineTo(w - 1 - grain(0, j, 6) * 5, j)
  for (let i = w; i >= 0; i -= 4) deckle.lineTo(i, h - 1 - grain(i, 0, 7) * 5)
  for (let j = h; j >= 0; j -= 4) deckle.lineTo(1 + grain(0, j, 8) * 5, j)
  deckle.closePath()
  c.globalCompositeOperation = "destination-in"
  c.fill(deckle)
  c.globalCompositeOperation = "source-over"

  // The compass stays in the Bay of Biscay, clear of the waymarks.
  c.translate(147, h - 143)
  c.strokeStyle = "#374c47"
  c.lineWidth = 2
  c.beginPath()
  c.arc(0, 0, 58, 0, Math.PI * 2)
  c.stroke()
  c.font = "bold 36px Georgia, serif"
  c.textAlign = "center"
  c.fillStyle = "#334743"
  c.fillText("N", 0, -89)
  const light = new Path2D("M0 0L-17 -17L0 -82Z")
  const shade = new Path2D("M0 0L17 -17L0 -82Z")
  for (let i = 0; i < 4; i++) {
    c.fillStyle = "#f4e3b9"
    c.fill(light)
    c.fillStyle = i === 0 ? "#993e29" : "#374c47"
    c.fill(shade)
    c.stroke(light)
    c.stroke(shade)
    c.rotate(Math.PI / 2)
  }
  c.restore()
}

function postChart(art: Artwork) {
  const c = surface(plateWidth * plateScale, Math.ceil(160.25 * rowStep * plateScale))
  const bounds = { left, top, right: left + plateWidth, bottom: top + c.canvas.height / plateScale }
  c.scale(plateScale, plateScale)
  c.translate(-left, -top)
  c.fillStyle = "#e4d096"
  c.fillRect(left, top, plateWidth, 150)
  const colors = wash.map(() => new Path2D())
  for (let i = 0; i < art.grid.length / 4; i++) {
    const kind = art.grid[i * 4]
    if (kind > 1) tile(colors[kind], ...xy(i), 1.06)
  }
  c.globalAlpha = 0.53
  colors.forEach((shape, i) => {
    c.fillStyle = wash[i]
    c.fill(shape)
  })
  c.globalAlpha = 0.24
  c.fillStyle = texture(c, art.fields, 125)
  c.fillRect(left, top, plateWidth, 150)
  c.globalAlpha = 1
  stroke(c, nearby(bounds, art.rivers), "#487b88ad", 0.125)
  stroke(c, nearby(bounds, art.roads), "#935e447b", 0.103)
  ocean(c, art, plateScale, true)
  const age = c.createLinearGradient(left, top, 96.5, 30)
  age.addColorStop(0, "#48332230")
  age.addColorStop(0.4, "#ffe7b023")
  age.addColorStop(0.85, "#fff4c921")
  age.addColorStop(1, "#6e563c27")
  c.fillStyle = age
  c.fillRect(left, top, plateWidth, 150)
  finishWaybill(c)
  return c.canvas
}

// Broad shapes are inferred from the surveyed cover class. These are
// illustrative brush marks. Only measured geography supplies routes.
const rim = Array.from({ length: 23 }, (_, n) => [
  Math.cos((2 * Math.PI * n) / 23),
  Math.sin((2 * Math.PI * n) / 23),
])
function mass(path: Path2D, id: number, x: number, y: number, r: number) {
  for (let j = 0; j < rim.length; j += r < 0.26 ? 2 : 1) {
    const radius = r * (0.71 + 0.39 * grain(id, j, 61))
    const u = x + rim[j][0] * radius,
      v = y + rim[j][1] * radius
    if (!j) path.moveTo(u, v)
    else path.lineTo(u, v)
  }
  path.closePath()
}

function terrain(c: Brush, art: Artwork, patches: Patch[], bounds: Range, px: number) {
  const { left, top, right, bottom } = bounds
  const w = right - left,
    h = bottom - top
  c.fillStyle = texture(c, art.fields, 7.3)
  c.fillRect(left, top, w, h)
  c.globalAlpha = 0.27
  c.fillStyle = texture(c, art.fields, 4.95, 21)
  c.fillRect(left, top, w, h)
  // Keep the hill light and brush scale closer to the home survey,
  // including when a single visible field meets the surrounding mist.
  c.globalAlpha = 0.34
  c.globalCompositeOperation = "soft-light"
  c.fillStyle = texture(c, art.fields, 2.8, -9)
  c.fillRect(left, top, w, h)
  c.globalCompositeOperation = "source-over"
  c.globalAlpha = 1
  if (
    art.ecology &&
    paintHabitats(c, art.ecology, patches, px, texture(c, art.canopy, 3.8), texture(c, art.water, 2.1))
  )
    return
  const woods = new Path2D(),
    wet = new Path2D(),
    row = new Path2D()
  const slope = new Path2D(),
    villages = new Path2D(),
    rows = new Path2D()
  for (const [id, x, y] of patches) {
    const kind = art.grid[id * 4]
    const u = x + (grain(id, 24, 7) - 0.5) * 0.24,
      v = y + (grain(id, 11, 3) - 0.5) * 0.27
    if (kind === 2) mass(woods, id, u, v, 0.73)
    if (kind === 3) mass(villages, id, u, v, 0.67)
    if (kind === 4) mass(slope, id, u, v, 0.77)
    if (kind === 5) mass(wet, id, u, v, 0.65)
    if (kind === 7) {
      mass(row, id, u, v, 0.63)
      if (px > 54)
        for (let j = -13; j <= 13; j++) {
          rows.moveTo(u - 0.47, v + j * 0.05 - 0.22)
          rows.lineTo(u + 0.47, v + j * 0.05 + 0.22)
        }
    }
    if (px < 52 || !kind) continue
    for (let n = 0; n < (kind === 2 ? 7 : kind === 3 ? 0 : 2); n++) {
      const a = 6.28 * grain(id, n, 1)
      const d = kind === 2 ? 0.55 : grain(id, n, 27) * 0.42
      mass(
        woods,
        id + 71 * n,
        u + d * Math.cos(a),
        v + d * Math.sin(a),
        0.04 + grain(id, n, 7) * (kind === 2 ? 0.22 : 0.1),
      )
    }
  }
  c.fillStyle = "#778d836e"
  c.fill(slope)
  c.fillStyle = "#c1835f70"
  c.fill(villages)
  c.fillStyle = "#65958d8a"
  c.fill(wet)
  c.save()
  c.clip(row)
  c.fillStyle = "#c6b85780"
  c.fill(row)
  stroke(c, rows, "#67733f6a", 0.013)
  c.restore()
  stroke(c, woods, "#35564634", 0.036)
  c.fillStyle = texture(c, art.canopy, 3.8)
  c.fill(woods)
  c.fillStyle = "#6483512e"
  c.fill(woods)
  if (px > 72) {
    c.setLineDash([0.014, 0.042, 0.026, 0.097, 0.015, 0.022])
    stroke(c, woods, "#7da35476", 0.04)
    c.setLineDash([])
  }
}

function cottage(c: Brush, x: number, y: number, s: number, shade: number) {
  c.save()
  c.translate(x, y)
  c.rotate((shade - 0.5) * 1.45)
  c.fillStyle = "#504252aa"
  c.fillRect(0.16 * s, 0.16 * s, s, s * 0.76)
  c.fillStyle = shade < 0.16 ? "#ebd3a7" : "#ffe6b4"
  c.fillRect(0, 0, s, s * 0.73)
  c.fillStyle = shade < 0.34 ? "#4d536b" : shade < 0.63 ? "#a7583e" : "#c8794a"
  c.beginPath()
  c.moveTo(-0.09 * s, 0.5 * s)
  c.lineTo(0.13 * s, 0)
  c.lineTo(0.91 * s, -0.02 * s)
  c.lineTo(1.09 * s, 0.4 * s)
  c.fill()
  c.restore()
}

// The cluster centre is the OSM position, while individual roof marks
// express footprint and settlement scale. Translucent silhouettes stay
// smaller than the hero. Streets and river banks cover any brush spillage.
function settlements(c: Brush, art: Artwork, patches: Patch[], px: number) {
  if (px < 50) return
  const monuments: Village[] = []
  for (const [id, x, y] of patches) {
    const visible = art.places.get(id)
    const town = visible?.find((p) => /^(city|town|village)$/.test(p[5]))
    const site = visible?.find((p) => /^(castle|fort|monastery|abbey|city_gate|lighthouse)$/.test(p[5]))
    if (site && px >= 84 && !detailed(id)) monuments.push(site)
    const area = art.grid[id * 4] === 3
    if (!town && !area) continue
    const city = town?.[5] === "city",
      large = city || area || town?.[5] === "town"
    const density = px < 78 ? 0.42 : art.ecology && px >= 106 && large ? 0.64 : 1
    const count = Math.floor((city ? 86 : area ? 49 : large ? 42 : 11) * density)
    const anchorX = town ? town[1] / km : x,
      anchorY = town ? town[2] / km : y
    for (let n = 0; n < count; n++) {
      const a = grain(id, n, 13) * Math.PI * 2
      const d = grain(id, n, 81) * (city ? 0.43 : large ? 0.34 : 0.123)
      const u = anchorX + Math.cos(a) * d,
        v = anchorY + Math.sin(a) * d * 0.81
      if (art.ecology) {
        const cover = habitat(art.ecology, u, v)
        // A small village node may occupy less than a single sample.
        // Keep its core but do not scatter houses through observed water.
        if (cover === 13 || (cover !== 9 && cover !== 10 && (!town || d > 0.097))) continue
      }
      const s = (0.017 + grain(id, n, 14) * 0.031) * (px < 72 ? 1.45 : 1)
      cottage(c, u, v, s, grain(id, n, 45))
    }
    if (town && px > 62) {
      c.save()
      c.translate(anchorX, anchorY)
      const size = Math.min(1.12 / px, Math.max(0.0045, 0.56 / px))
      c.scale(size, size)
      c.fillStyle = "#393549bb"
      c.fillRect(-6, -4, 18, 11)
      c.fillStyle = "#f1daad"
      c.fillRect(-8, -7, 15, 12)
      c.fillRect(-5, -13, 5, 11)
      c.fillStyle = "#55536a"
      c.beginPath()
      c.moveTo(-7, -12)
      c.lineTo(-2, -24)
      c.lineTo(1, -12)
      c.moveTo(0, -8)
      c.lineTo(5, -9)
      c.lineTo(10, -2)
      c.lineTo(0, -2)
      c.fill()
      c.restore()
    }
  }
  for (const [i, u, v, , , kind] of monuments) {
    c.save()
    c.translate(u / km, v / km)
    const scale = Math.min(1.17 / px, Math.max(0.005, 0.51 / px))
    c.scale(scale, scale)
    const church = kind === "abbey" || kind === "monastery"
    const roof = grain(i, 4, 91) > 0.72 ? "#974d39" : "#54516c"
    c.fillStyle = "#41394bcc"
    c.fillRect(-10, -5, 24, 14)
    c.fillStyle = "#ffdda2"
    c.fillRect(-10, -8, 20, 14)
    c.fillStyle = roof
    c.fillRect(-6, -10, 12, 4)
    c.fillStyle = "#714847"
    c.fillRect(-2, 1, 5, 5)
    c.fillRect(-2, -4, 3, 2)
    for (const x of [-10, 5]) {
      const tip = church ? -26 : -19
      const high = x === 5 ? -10 : -9 - grain(i, 5, 7) * 5
      c.fillStyle = "#fff0bc"
      c.fillRect(x, high, 6, 6 - high)
      c.fillStyle = "#997582"
      c.fillRect(x + 4, high, 2, 6 - high)
      c.fillStyle = roof
      c.beginPath()
      c.moveTo(x - 2, high)
      c.lineTo(x + 3, tip)
      c.lineTo(x + 8, high)
      c.fill()
      c.fillRect(x + 2, high + 2, 1.3, 3)
    }
    c.restore()
  }
}

function channels(c: Brush, art: Artwork, bounds: Range, px: number) {
  const banks = nearby(bounds, art.rivers),
    roads = nearby(bounds, art.roads)
  stroke(c, banks, "#405c5dbc", Math.max(1.7 / px, 0.031))
  stroke(c, banks, "#538ca1", Math.max(1.2 / px, 0.024))
  stroke(c, banks, "#7fc8c696", Math.max(0.5 / px, 0.015))
  if (px > 70) {
    c.setLineDash([0.023, 0.067, 0.011, 0.027, 0.025, 0.22, 0.052, 0.054])
    stroke(c, banks, "#fff3b596", Math.max(0.54 / px, 0.004))
    c.setLineDash([])
  }
  stroke(c, roads, "#684d41b8", Math.max(1.35 / px, 0.021))
  stroke(c, roads, "#ffdda0", Math.max(0.69 / px, 0.012))
}

function culturalSites(c: Brush, ecology: Ecology, patches: Patch[], px: number) {
  if (px < 105) return
  const scale = Math.min(1.46, Math.max(0.66, px * 0.0056)) / px
  for (const [i] of patches) {
    const site = ecology.venues.get(i)
    if (!site || detailed(i)) continue
    c.save()
    c.translate(site[1] / km, site[2] / km)
    c.scale(scale, scale)
    emblem(c, site[4])
    c.restore()
  }
}

function world(v: MapPass): Range {
  return { left: -v.sx / v.px, top: -v.sy / v.px, right: (v.w - v.sx) / v.px, bottom: (v.h - v.sy) / v.px }
}

function patchList(v: MapPass, bounds: Range) {
  const tiles: Patch[] = []
  const past = new Path2D(),
    all = new Path2D(),
    near = new Path2D()
  const rmin = Math.max(-96, Math.floor(bounds.top / rowStep) - 1)
  const rmax = Math.min(63, Math.ceil(bounds.bottom / rowStep) + 1)
  const cmin = Math.max(-144, Math.floor(bounds.left) - 1)
  const cmax = Math.min(95, Math.ceil(bounds.right) + 1)
  for (let r = rmin; r <= rmax; r++)
    for (let col = cmin; col <= cmax; col++) {
      const i = indexOf(col - Math.floor(r / 2), r)
      if (i < 0 || v.disk.has(i)) continue
      const [x, y] = xy(i)
      const d = v.reveal ? 0 : range(v.at, i)
      if (d > v.radius && !v.visited.has(i)) {
        if (d === v.radius + 1) tile(near, x, y)
        continue
      }
      tile(all, x, y)
      if (d > v.radius) tile(past, x, y)
      tiles.push([i, x, y])
    }
  return { tiles, past, all, near }
}

function landscape(c: Brush, v: MapPass, art: Artwork) {
  const px = v.px
  const bounds = world(v)
  const { tiles, past, all, near } = patchList(v, bounds)
  c.save()
  c.translate(v.sx, v.sy)
  c.scale(px, px)
  if (!v.reveal) {
    // No names, roads or terrain classes from undiscovered neighbours.
    c.fillStyle = "#a5b9ab"
    c.fill(near)
    c.globalAlpha = 0.22
    c.fillStyle = texture(c, art.fields, 13)
    c.fill(near)
    c.globalAlpha = 1
    stroke(c, near, "#f8eaca72", 0.83 / px)
  }
  if (tiles.length) {
    if (v.reveal && bounds.left > -143 && bounds.right < 94 && bounds.top > -82 && bounds.bottom < 53) {
      const mask = new Path2D()
      mask.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top)
      for (const i of v.disk) tile(mask, ...xy(i))
      c.clip(mask, "evenodd")
    } else c.clip(all)
    terrain(c, art, tiles, bounds, px)
    settlements(c, art, tiles, px)
    channels(c, art, bounds, px)
    if (tiles.some(([i]) => !art.grid[4 * i] || art.grid[4 * i] === 6)) ocean(c, art, px)
    if (art.ecology) culturalSites(c, art.ecology, tiles, px)
    c.fillStyle = "#e1cfb756"
    c.fill(past)
    stroke(c, all, "#fff8dd64", 0.8 / px)
  }
  c.restore()
  return tiles.map(([id]) => id)
}

function priority(i: number, art: Artwork) {
  if (WAYMARKS.has(i)) return 1
  const kind = art.grid[i * 4 + 3]
  return kind === 3 ? 2 : kind === 2 ? 3 : kind === 1 ? 4 : 5
}

// Some authored village roofs are on nearby story cells instead of the
// modern commune seat. The home sheet owns their names at this boundary.
const homeNames = REGION_PLACES.map((place) => place.name)
const offsets = [
  [0, 0],
  [20, 0],
  [-20, 0],
  [0, 19],
  [0, -19],
  [23, 18],
  [-23, 18],
  [23, -18],
  [-23, -18],
]
function labels(c: Brush, v: MapPass, art: Artwork, names: Map<number, string[]>, seen: number[]) {
  const boxes: number[][] = []
  const small = v.px < 27
  let homeSheet: Point[] | undefined
  const covered = (x: number, y: number, width: number) => {
    // The Studio sheet is composited above this canvas. Keep the whole
    // name, including its halo, beyond the six exact sides of each cell.
    homeSheet ??= Array.from(v.disk, (i) => xy(i, v.px))
    for (const [u, t] of homeSheet) {
      const dx = Math.max(0, Math.abs(x + width / 2 - u - v.sx) - width / 2 - 3)
      if (dx > v.px / 2) continue
      const dy = Math.max(0, Math.abs(y - 4 - t - v.sy) - 11)
      if (dx + Math.sqrt(3) * dy <= v.px) return true
    }
    return false
  }
  const tag = (i: number, label: string, major: boolean) => {
    if (!label) return
    const venue = detailed(i) ? undefined : art.ecology?.venues.get(i)
    const cultural = venue && venue[3] === label
    const point = detailed(i) ? undefined : cultural ? venue : art.places.get(i)?.[0]
    if (
      !small &&
      !major &&
      i !== v.at &&
      range(root, i) <= 11 &&
      homeNames.some((name) => name === label || label.startsWith(name + "-"))
    )
      return
    // At walking scale pin ordinary names to the observed site, keeping
    // the journey targets anchored to their actual playable hex.
    const [u, t] =
      point && !small && (cultural || ((!major || art.grid[4 * i] === 6) && i !== v.at))
        ? [point[1] / km, point[2] / km]
        : xy(i)
    const x = v.sx + u * v.px,
      y = v.sy + t * v.px
    if (x < 0 || x > v.w || y < 0 || y > v.h) return
    const home = !cultural && (i === root || i === v.at)
    const size = home ? 15 : major ? 14 : 12
    c.font = (major || home ? "bold " : cultural ? "italic " : "") + size + "px Georgia, serif"
    // At the home boundary the foreground sheet can cover a long
    // subtitle. Keep the primary name and leave the full one in the card.
    const [main, subtitle] = label.split(" · ")
    const short =
      small ||
      (home && c.measureText(label).width > v.px * 0.8) ||
      (range(root, i) <= 11 && homeNames.includes(subtitle))
        ? main
        : label
    const w = c.measureText(short).width
    if (w > v.w - 14) return
    // Let an approach from the north reach the waymark without
    // stroking a path through its name.
    const approach = !small && major && !home && range(v.at, i) === 1
    const south = approach && t > xy(v.at)[1] + 0.1
    // A long adjacent name such as Saint-Cyr-sur-Loire can straddle
    // both the hero and destination outlines. Set it beyond their tips.
    const tip = approach && w > v.px ? v.px / Math.sqrt(3) : 0
    // At 3 km keep the active caption between the hero and the top
    // edge. The much smaller postal version has only a location dot.
    const rise = small ? 8 : home ? Math.min(39, Math.max(26, v.px * 0.225 + 4)) : tip ? tip + 8 : v.px * 0.23
    const drop = tip ? tip + 18 : Math.max(19, Math.min(35, v.px * 0.36))
    let tx = Math.max(6, Math.min(v.w - w - 6, x - w * 0.5))
    let ty = Math.max(
      16,
      Math.min(v.h - 4, cultural ? y + (i === v.at ? 35 : 23) : south ? y + drop : y - rise),
    )
    if (small) {
      // The north edge sits very close to Le Havre. Set a name below
      // its pin when the usual position would print outside the sheet.
      const west = Math.max(6, v.sx + (left + 2.5) * v.px)
      const east = Math.min(v.w - 6, v.sx + (left + plateWidth - 2.5) * v.px)
      const north = v.sy + (top + 2.5) * v.px
      if (east - west < w) return
      tx = Math.max(west, Math.min(tx, east - w))
      if (ty - 15 < north) ty = y + 19
    }
    if (!small && range(root, i) <= 11) {
      const move = offsets.find(
        ([a, b]) =>
          tx + a >= 6 &&
          ty + b >= 16 &&
          tx + a + w <= v.w - 6 &&
          ty + b <= v.h - 4 &&
          !covered(tx + a, ty + b, w),
      )
      if (!move) return
      tx += move[0]
      ty += move[1]
    }
    const crowded = boxes.some(([a, b, t]) => a < tx + w + 13 && tx < b + 13 && Math.abs(ty - t) < 20)
    if (
      (small || (major && !home)) &&
      !boxes.some(([a, b, t]) => a - 5 < x && x < b + 5 && t - 15 < y && y < t + 6)
    ) {
      c.fillStyle = home ? "#ab462a" : "#613d28"
      c.strokeStyle = "#fff1cd"
      c.lineWidth = 1.2
      c.beginPath()
      c.arc(x, y, home ? 4 : major ? 3 : 2, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
    if (crowded) return
    boxes.push([tx, tx + w, ty])
    c.strokeStyle = "#fff4d5e0"
    c.fillStyle = cultural ? "#1c413c" : "#392e2a"
    c.lineWidth = 3.1
    c.lineJoin = "round"
    c.strokeText(short, tx, ty)
    c.fillText(short, tx, ty)
  }
  if (small && (v.paper || v.reveal)) {
    tag(root, "Studio Echo", true)
    const ranked = [...WAYMARKS.values()].sort((a, b) => b.danger - a.danger || a.cell - b.cell)
    for (const mark of ranked) tag(mark.cell, mark.name, true)
    return
  }
  if (v.px < 46) return
  for (const i of seen) {
    if (i !== v.at && priority(i, art) > 3 && v.px < 74) continue
    if (i !== v.at && priority(i, art) > 4 && v.px < 100) continue
    tag(i, WAYMARKS.get(i)?.name ?? (detailed(i) ? "" : names.get(i)?.[0] ?? ""), WAYMARKS.has(i))
  }
  if (v.px >= 138 && art.ecology) {
    for (const i of seen) {
      if (detailed(i)) continue
      const place = art.ecology.venues.get(i)
      if (
        place &&
        place[3] !== names.get(i)?.[0] &&
        (v.px >= 188 || i === v.at || place[4] === "music_venue")
      )
        tag(i, place[3], false)
    }
  }
}

async function art(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

// Keep one padded crop across small pans. Its visibility key includes the
// actual visited cells. A changed world, risk/reveal state or home coverage
// immediately invalidates the crop, including after loading a local save.
type Crop = { view: MapPass; page: HTMLCanvasElement; seen: number[] }
function same(a: Set<number>, b: Set<number>) {
  if (a.size !== b.size) return false
  for (const n of a) if (!b.has(n)) return false
  return true
}
function reusable(old: MapPass, v: MapPass) {
  const ratio = v.px / old.px
  if (ratio < 0.87 || ratio > 1.17 || v.at !== old.at || old.radius !== v.radius || old.reveal !== v.reveal)
    return false
  const dx = v.sx - old.sx * ratio,
    dy = v.sy - old.sy * ratio
  return (
    dx <= 0 &&
    dy <= 0 &&
    dx + old.w * ratio >= v.w &&
    dy + old.h * ratio >= v.h &&
    same(old.disk, v.disk) &&
    same(old.visited, v.visited)
  )
}

function crop(v: MapPass, art: Artwork, ratio: number, page = paintSurface()): Crop {
  const margin = Math.ceil(Math.min(96, v.w / 6))
  const view = {
    ...v,
    w: v.w + margin * 2,
    h: v.h + margin * 2,
    sx: v.sx + margin,
    sy: v.sy + margin,
    disk: new Set(v.disk),
    visited: new Set(v.visited),
  }
  const scale = Math.min(ratio, 1.5, Math.sqrt(2350000 / (view.w * view.h)))
  page.width = Math.ceil(view.w * scale)
  page.height = Math.ceil(view.h * scale)
  const ctx = page.getContext("2d")!
  ctx.scale(ctx.canvas.width / view.w, ctx.canvas.height / view.h)
  const seen = landscape(ctx, view, art).filter(
    (i) => art.places.has(i) || WAYMARKS.has(i) || art.ecology?.venues.has(i),
  )
  const rank = (id: number) => (id === view.at ? 0 : priority(id, art))
  seen.sort((a, b) => rank(a) - rank(b) || a - b)
  return { view, page: ctx.canvas, seen }
}

async function read(): Promise<Chart> {
  // Both layers remain outside the opening game. A missing optional
  // survey falls back to the original broad classes and OSM captions.
  const ecology = readEcology().catch(() => undefined)
  const response = await fetch("/app/expedition/atlas.geo.gz")
  if (!response.ok) throw Error("Expedition map unavailable")
  const data = await response.arrayBuffer()
  const file = new Blob([data])
  const content =
    new Uint8Array(data)[0] === 31
      ? new Response(file.stream().pipeThrough(new DecompressionStream("gzip")))
      : new Response(file)
  const survey: File = await content.json()
  restoreVectors(survey)
  const grid = Uint8Array.from(atob(survey.grid), (k) => k.charCodeAt(0))
  if (grid.length !== 153600) throw Error("Unknown expedition map")
  const names = new Map<number, string[]>(),
    places = new Map<number, Village[]>()
  survey.places.sort((a, b) => b[6] - a[6])
  for (const p of survey.places) {
    const [id, , , label] = p
    const row = names.get(id),
      marks = places.get(id)
    if (row && !row.includes(label)) row.push(label)
    else if (!row) names.set(id, [label])
    if (marks) marks.push(p)
    else places.set(id, [p])
  }
  const [fields, water, canopy, detail] = await Promise.all([
    art(fieldsURL),
    art(waterURL),
    art(canopyURL),
    ecology,
  ])
  if (detail) {
    for (const [id, , , label] of detail.venues.values()) {
      const list = names.get(id)
      if (!list) names.set(id, [label])
      else if (!list.includes(label)) list.splice(1, 0, label)
    }
  }
  const artwork: Artwork = {
    ecology: detail,
    places,
    grid,
    fields: paper(fields),
    water: paper(water),
    canopy: paper(canopy, 886),
    roads: index(survey.roads),
    rivers: index(survey.rivers, true),
    coast: coast(survey.coast),
  }
  let plate: HTMLCanvasElement | undefined
  let cache: Crop | undefined
  return {
    grid,
    names,
    trace: roadTrace(grid, survey.roads),
    draw: (page, v) => {
      const ratio = Math.max(0.5, Math.min(devicePixelRatio, 2, Math.sqrt(4e6 / (v.w * v.h))))
      const w = Math.round(v.w * ratio),
        h = Math.round(v.h * ratio)
      if (!w || !h || v.px <= 0) return
      if (page.width !== w || page.height !== h) {
        page.width = w
        page.height = h
      }
      const c = page.getContext("2d")!
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.clearRect(0, 0, v.w + 1, v.h + 1)
      if ((v.paper || v.reveal) && v.px < 27) {
        plate ??= postChart(artwork)
        c.drawImage(
          plate,
          v.sx + left * v.px,
          v.sy + top * v.px,
          (plate.width * v.px) / plateScale,
          (plate.height * v.px) / plateScale,
        )
        labels(c, v, artwork, names, [])
        return
      }
      if (!cache || !reusable(cache.view, v)) cache = crop(v, artwork, ratio, cache?.page)
      const { view } = cache
      const k = v.px / view.px
      c.drawImage(cache.page, v.sx - view.sx * k, v.sy - view.sy * k, view.w * k, view.h * k)
      // Reuse the one existing district underpainting while pulling back
      // from its 500 m survey. No extra storage or geographic requests.
      // Only the active, visible hex may carry this detail. Never apply
      // it to memory, mist, the paper chart or the separate home layer.
      const district = v.px > 92 && v.px < 245 && !v.disk.has(v.at) ? recentPlate(v.at) : undefined
      if (district) {
        const [u, t] = xy(v.at, v.px)
        const x = v.sx + u,
          y = v.sy + t,
          span = v.px / rowStep
        const border = new Path2D()
        tile(border, x, y, v.px)
        c.save()
        c.clip(border)
        c.globalAlpha = Math.min(1, (v.px - 92) / 107)
        c.drawImage(district, x - span / 2, y - span / 2, span, span)
        c.restore()
      }
      labels(c, v, artwork, names, cache.seen)
    },
  }
}
let reading: Promise<Chart> | undefined
export function loadChart() {
  return (reading ??= read().catch((e) => {
    reading = undefined
    throw e
  }))
}
