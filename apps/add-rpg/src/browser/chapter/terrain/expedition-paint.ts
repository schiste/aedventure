import { paintSurface } from "../design/geometry"
import { paintLandUse, paintSettlements, paintChannels } from "./cartography"
import type { Atlas } from "./geography"
import { grain } from "./variants"
import field from "./fields.webp"
import tree from "./escarpment.webp"
import river from "./reflections.webp"

type Brush = CanvasRenderingContext2D
type Place = [section: number, x: number, y: number, name: string, kind: string, qid: string]
export type Page = Record<
  "water" | "roads" | "woods" | "fields" | "built" | "vines" | "buildings",
  number[][]
> & {
  places: Place[]
  wet: number[]
  anchors: number[][]
  bends: number[][]
  grounds?: number[][]
  shoals?: number[][]
}

const images = new Map<string, HTMLImageElement>()
export async function gatherPaint() {
  await Promise.all(
    [field, tree, river].map(async (url) => {
      if (images.has(url)) return
      const sheet = new Image()
      sheet.decoding = "async"
      sheet.src = url
      await sheet.decode()
      images.set(url, sheet)
    }),
  )
}

export function origin(id: number): [number, number] {
  const r = Math.floor(id / 240) - 96
  return [((id % 240) - 144 + (r % 2 ? 0.5 : 0)) * 3000, r * 1500 * Math.sqrt(3)]
}

// A single north-up plate. Panes farther inland share the home painter's
// paper, roofs, field edges, bank palette and 500 m street weights.
let recent: { id: number; canvas: HTMLCanvasElement } | undefined
export function recentPlate(id: number) {
  return recent?.id === id ? recent.canvas : undefined
}
export function plate(id: number, page: Page, span: number) {
  if (recent?.id === id) return recent.canvas
  const [x, y] = origin(id)
  const trace = (lines: number[][], close = true) =>
    lines
      .map((points) => {
        const coords = points.map((v, i) => Math.round(v - (i % 2 ? y : x)))
        return "M" + coords.join(" ") + (close ? "Z" : "")
      })
      .join("")
  const paths = {
    water: trace(page.water),
    woods: trace(page.woods),
    farms: trace(page.fields),
    vineyards: trace(page.vines),
    residential: trace(page.built),
    lanes: trace(page.roads, false),
    rivers: "",
    streams: "",
    roads: "",
  }
  const atlas: Atlas = {
    pitch: 3000,
    local: 500,
    origin: [x, y],
    terrain: {},
    landmarks: [],
    places: [],
    paths,
    ink: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, new Path2D(v)])) as Atlas["ink"],
  }
  const canvas = paintSurface()
  canvas.width = canvas.height = 768
  const ctx = canvas.getContext("2d")!
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.scale(canvas.width / span, canvas.height / span)
  const paper = images.get(field)!
  // Vary the crop only beneath surveyed features, never the geometry.
  const length = span * 1.65
  ctx.drawImage(
    paper,
    -span / 2 - grain(id, 2, 47) * (length - span),
    -span / 2 - grain(id, 8, 97) * (length - span),
    length,
    length,
  )
  ctx.save()
  ctx.scale(atlas.pitch, atlas.pitch)
  paintLandUse(ctx, atlas, images.get(tree)!, paper, true)
  paintSettlements(ctx, atlas)
  // Keep the houses visibly separate from the strokes of the alleys.
  // A cool shadow on the slate roofs of the north-west gradually gives
  // way to warm limestone. Break up dense blocks with the same underwash
  // as the neighbouring fields. Only surveyed residential polygons take it.
  if (page.built.length) {
    ctx.save()
    ctx.scale(1 / atlas.pitch, 1 / atlas.pitch)
    ctx.clip(atlas.ink.residential, "evenodd")
    const roof = ctx.createLinearGradient(-1660, -1350, 1300, 1840)
    roof.addColorStop(0, x < -80000 || y < -115000 ? "#a8bbcf81" : "#edd09484")
    roof.addColorStop(0.6, "#e9cda361")
    roof.addColorStop(1, "#9290aa68")
    ctx.fillStyle = roof
    ctx.fillRect(-1800, -1800, 3600, 3600)
    ctx.globalAlpha = 0.16
    ctx.drawImage(paper, -1960, -1950, 3850, 3800)
    ctx.restore()
  }
  if (page.shoals?.length) {
    ctx.save()
    ctx.scale(1 / atlas.pitch, 1 / atlas.pitch)
    ctx.clip(new Path2D(trace(page.shoals)), "evenodd")
    ctx.fillStyle = "#cfbe8fe6"
    ctx.fillRect(-1800, -1800, 3600, 3600)
    ctx.globalAlpha = 0.27
    ctx.drawImage(images.get(river)!, -1800, -1800, 3600, 3600)
    ctx.globalAlpha = 0.52
    ctx.lineCap = "round"
    for (let i = 0; i < 420; i++) {
      const x = grain(i, 4, 8) * 3100 - 1550,
        y = grain(i, 8, 4) * 3400 - 1700
      ctx.strokeStyle = i % 3 ? "#e9d8a4" : "#818779"
      const length = grain(i, 5, 71) * 74 + 12
      ctx.lineWidth = grain(i, 3, 121) * 8 + 3
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + length * 0.4, y + 11, x + length, y - 4)
      ctx.stroke()
    }
    ctx.restore()
  }
  if (page.grounds?.length) {
    ctx.save()
    ctx.scale(1 / atlas.pitch, 1 / atlas.pitch)
    const preserve = new Path2D(trace(page.grounds))
    ctx.fillStyle = "#47674073"
    ctx.fill(preserve, "evenodd")
    ctx.strokeStyle = "#4a3e40"
    ctx.lineWidth = 18
    ctx.stroke(preserve)
    ctx.strokeStyle = "#f5cc8d"
    ctx.lineWidth = 10
    ctx.setLineDash([25, 10])
    ctx.stroke(preserve)
    ctx.restore()
  }
  paintChannels(ctx, atlas, images.get(river)!, true)
  ctx.restore()
  const buildings = new Path2D(trace(page.buildings))
  ctx.lineJoin = "round"
  ctx.lineWidth = 7
  ctx.strokeStyle = "#413d52c9"
  ctx.stroke(buildings)
  ctx.fillStyle = x < -80000 || y < -115000 ? "#635d72" : "#a1523c"
  ctx.fill(buildings, "evenodd")
  ctx.translate(-3, -4)
  ctx.strokeStyle = "#fff0bc"
  ctx.lineWidth = 4
  ctx.stroke(buildings)
  recent = { id, canvas }
  return canvas
}

// A single small vignette per occupied section. The authoritative positions
// remain in the data, even in a town where forty marks would obscure the river.
const sun = "#fff0bc",
  ink = "#393549",
  blue = "#768fae",
  clay = "#c65a39"
const shapes = new Map<string, Path2D>()
function dab(ctx: Brush, d: string, color: string, line = 0) {
  let p = shapes.get(d)
  if (!p) {
    p = new Path2D(d)
    shapes.set(d, p)
  }
  if (line) {
    if (line >= 3) {
      ctx.strokeStyle = "#fff2c69c"
      ctx.lineWidth = line + 2.3
      ctx.stroke(p)
    }
    ctx.strokeStyle = ink
    ctx.lineWidth = line
    ctx.stroke(p)
  }
  ctx.fillStyle = color
  ctx.fill(p)
}

export function emblem(ctx: Brush, kind: string) {
  ctx.lineJoin = "round"
  dab(ctx, "M-9 5L-4 3L8 4L11 7L-4 8Z", "#4335478a")
  if (kind === "zoo") {
    dab(ctx, "M-9 6V-7L0-10L9-7V6H5V-2H-5V6Z", sun, 3)
    dab(ctx, "M-6-4L-8-10L-3-8L2-9L7-11L6-4L1-1L-3-1Z", clay, 2)
    dab(ctx, "M-4-7H-2V-5H-4ZM2-7H4V-5H2ZM-2-4H2L0-2Z", ink)
  } else if (kind === "wildlife") {
    dab(ctx, "M-8 3Q0-10 8 3Q9 9 0 6Q-10 9-8 3Z", sun, 3)
    dab(ctx, "M-8-3L-10-7L-6-8L-5-4Z M-3-5L-4-10L0-10L1-5Z M4-4L4-9L9-8L7-3Z", clay, 2)
  } else if (kind === "station") {
    dab(ctx, "M-7 6L-3 1H3L7 6H5L0 3L-4 6Z", sun, 2)
    dab(ctx, "M-8 2V-7Q0-13 8-7V2Z", blue, 3)
    dab(ctx, "M-6-6H6V-2H-6Z", ink)
    dab(ctx, "M-6-1H-3V1H-6ZM3-1H6V1H3Z", sun)
  } else if (/bridge|aqueduct/.test(kind)) {
    dab(ctx, "M-10 6V-2Q0-8 10-2V6H6C5-3-5-3-6 6Z", sun, 3)
    dab(ctx, "M-8 3Q0-7 8 2L8 5H6Q0-4-6 5H-8Z", "#a16b5f")
    dab(ctx, "M-6 6Q-3 3 2 6L6 5Q2 10-6 6", "#5ab9bc")
  } else if (/castle|fort|ruins|tower|city/.test(kind)) {
    dab(ctx, "M-8 5V-5H-3V-2H3V-5H8V5Z", sun, 3)
    dab(ctx, "M-10-4L-6-12L-2-4ZM2-4L6-12L10-4Z", blue, 2)
    dab(ctx, "M-5-3H-3V5H-5ZM5-3H8V5H5Z", "#a16b5f")
    dab(ctx, "M-2 6V3Q0-1 2 3V6Z", ink)
  } else if (/church|worship|abbey|monastery/.test(kind)) {
    dab(ctx, "M-7 5V-5H-1V-2H6L8 5Z", sun, 3)
    dab(ctx, "M-10-4L-5-14L0-4ZM-1-3L6-4L9 0H-1Z", blue, 2)
    dab(ctx, "M-5 5V1H-2V5Z", ink)
  } else if (kind === "gallery" || kind === "arts_centre") {
    dab(ctx, "M-8 5V-8H8V5Z", sun, 3)
    dab(ctx, "M-6 3L-2-4L1-1L3-6L6 3Z", blue)
    dab(ctx, "M-5-6H-3V-4H-5Z", clay)
  } else if (kind === "music_venue") {
    // Paired quavers for concert rooms and conservatories.
    dab(ctx, "M-6 2V-8L8 -11V2C8 7 0 8 0 3Q0 -1 5 -1V-6L-3 -4V4C-3 9 -11 10 -11 5Q-11 2 -6 2Z", sun, 3)
    dab(ctx, "M-5-7L7-10V-8L-5-5Z", clay)
  } else if (kind === "garden") {
    dab(ctx, "M-1 6V-3H2V6Z", sun, 3)
    dab(ctx, "M-8 0L-7 -6L-2 -10L4 -9L8 -5L7 0L2 2L-3 2Z", "#8cb276", 3)
    dab(ctx, "M-5 -2L-4 -7L2 -7L-1 -5Z", sun)
  } else if (/theatre|cinema/.test(kind)) {
    dab(ctx, "M-8 6V-6L0-10L8-6V6Z", sun, 3)
    dab(ctx, "M-6-4H6V5H-6Z", ink)
    dab(ctx, "M-7 5V-6H6V5H3L5-2L0-4L-4-1L-2 5Z", clay)
  } else if (/museum|library|townhall/.test(kind)) {
    dab(ctx, "M-8 6V3H-6V-3H-9L0-9L9-3H6V3H8V6Z", sun, 3)
    dab(ctx, "M-4-2H-1V3H-4ZM1-2H4V3H1Z", ink)
    dab(ctx, "M-6-4L0-8L6-4Z", clay)
  } else if (/cave|archaeological/.test(kind)) {
    dab(ctx, "M-9 5L-8-2L-3-7L5-6L10 5Z", "#b29076", 3)
    dab(ctx, "M-8-1L-3-6L5-5L0-4Z", sun)
    dab(ctx, "M-5 5Q-4-7 4 0L6 5Z", ink)
  } else if (kind === "marketplace") {
    dab(ctx, "M-7 5V-2H7V5Z", sun, 3)
    dab(ctx, "M-10-1L-6-7H6L10-1Z", clay, 3)
    dab(ctx, "M-6-1L-4-7H-2L-3-1ZM1-1L0-7H2L4-1Z", sun)
  } else if (/water|wash|lavoir|fountain|spring/.test(kind)) {
    dab(ctx, "M-9 1Q0 3 9 1L4 6H-4Z", sun, 3)
    dab(ctx, "M0 1Q-1-7-7-4Q-4-11 0-5Q3-12 7-5Q2-6 0 1", blue, 2)
  } else {
    dab(ctx, "M-7 5V-2L-2-7L7-3V5Z", sun, 3)
    dab(ctx, "M-9-1L-3-8L5-7L9-1L0 0L-3-4Z", clay, 2)
    dab(ctx, "M-5 5V1H-2V5ZM2 0H5V3H2Z", ink)
  }
}

export function traveller(ctx: Brush) {
  ctx.lineJoin = "round"
  dab(ctx, "M-11 10L0 7L11 9L12 12L-5 13Z", "#43354799")
  dab(ctx, "M-8 9L-4 3L-6 2L-4-4H5L7 9L4 10L1 5L-4 11Z", "#ac6141", 4)
  dab(ctx, "M-4-5Q-6-12 0-13Q7-13 6-5L2-3Z", "#8f4e3b", 4)
  dab(ctx, "M-4-7Q-4-13 2-13L-2-10Z", "#ef9958")
  dab(ctx, "M1-8L6-9L6-5L1-5Z", sun)
  dab(ctx, "M-8 5L-10-1L-5-4L-3 3Z", "#88644c", 2)
  dab(ctx, "M-6 3L-4-1L4 1L3 5Z", sun, 1.5)
  dab(ctx, "M6-4L-4-4L-10-8L-15-7L-10-5L-12-4L-3-1L6-1Z", "#fd5c26", 2)
  dab(ctx, "M-11-7L-9-7L-3-3L3-4L1-2L-4-2Z", "#ffd16a")
}
