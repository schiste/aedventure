import { paintingLayer, type MapBrush as Brush, type MapImage } from "../design/geometry"
import type { PaintingAtlas as Atlas } from "./geography"
import { center } from "./projection"
import { grain, type PaintedCell } from "./variants"

const patterns = new WeakMap<MapImage | Brush["canvas"], Map<number, CanvasPattern>>()
// The same patterns are fixed in metres at both scales. Insets and the
// overview see the same clearing, bend and island at the same position.
function texture(ctx: Brush, image: MapImage | Brush["canvas"], span: number) {
  let scales = patterns.get(image)
  if (!scales) patterns.set(image, (scales = new Map()))
  const cached = scales.get(span)
  if (cached) return cached
  const pattern = ctx.createPattern(image, "repeat")!
  pattern.setTransform(new DOMMatrix().scale(span / image.width))
  scales.set(span, pattern)
  return pattern
}
function line(ctx: Brush, path: Path2D, width: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path)
}

// Crop once per source. Re-creating this large pattern during inspection
// forces a synchronous canvas readback in WebKit.
const canopies = new WeakMap<MapImage, CanvasPattern>()
export function paintLandUse(ctx: Brush, atlas: Atlas, trees: MapImage, field: MapImage, local: boolean) {
  ctx.save()
  ctx.scale(1 / atlas.pitch, 1 / atlas.pitch)
  ctx.lineJoin = "round"
  const { woods, vineyards, farms } = atlas.ink
  // A second pass of fine brushwork keeps a half-kilometre crop from
  // magnifying the individual pixels of the large field painting.
  if (local) {
    ctx.save()
    ctx.globalCompositeOperation = "soft-light"
    ctx.globalAlpha = 0.78
    ctx.fillStyle = texture(ctx, field, 4750)
    ctx.fillRect(-21000, -21000, 42000, 42000)
    ctx.restore()
    line(ctx, farms, 12, "#70623764")
  }
  ctx.fillStyle = texture(ctx, field, 5980)
  ctx.globalAlpha = local ? 0.49 : 0.26
  ctx.fill(farms, "evenodd")
  ctx.globalAlpha = 1
  ctx.fillStyle = "#ece46d3b"
  ctx.fill(farms, "evenodd")
  let canopy = canopies.get(trees)
  if (!canopy) {
    const leaves = paintingLayer(trees.width, 886)
    leaves.drawImage(trees, 0, 0)
    canopy = texture(ctx, leaves.canvas, 8300)
    canopies.set(trees, canopy)
  }
  canopy.setTransform(new DOMMatrix().scale(8300 / trees.width))
  line(ctx, woods, 85, "#525b7420")
  line(ctx, woods, 36, "#33594a50")
  ctx.fillStyle = canopy
  ctx.globalAlpha = 0.92
  ctx.fill(woods, "evenodd")
  if (local) {
    ctx.globalAlpha = 0.58
    canopy.setTransform(new DOMMatrix().scale(3070 / trees.width))
    ctx.fill(woods, "evenodd")
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = 28
    ctx.lineCap = "round"
    ctx.setLineDash([6, 20, 21, 32, 14, 9, 10, 38])
    ctx.stroke(woods)
    ctx.setLineDash([])
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = "#d2c557a8"
  ctx.fill(vineyards, "evenodd")
  ctx.restore()
}

let village: CanvasPattern | undefined

// Keep real villages visible on the wooded slopes and at the foot of ledges.
export function paintSettlements(ctx: Brush, atlas: Atlas) {
  const { residential } = atlas.ink
  ctx.save()
  ctx.scale(1 / atlas.pitch, 1 / atlas.pitch)
  ctx.lineJoin = "round"
  ctx.fillStyle = "#c3845ead"
  ctx.fill(residential, "evenodd")
  line(ctx, residential, 27, "#fae3b542")
  // Break the architectural wash into tile, eaves and cast shadows, only
  // where the land use layer actually reports housing.
  ctx.clip(residential, "evenodd")
  ctx.fillStyle = "#89594993"
  ctx.fillRect(-21000, -21000, 42000, 42000)
  ctx.fillStyle = village ??= roofPattern(ctx)
  ctx.fillRect(-21000, -21000, 42000, 42000)
  ctx.restore()
}

function roofPattern(ctx: Brush) {
  const g = paintingLayer(256, 256)
  for (let i = 0; i < 190; i++) {
    g.save()
    g.translate(256 * grain(i, 1, 7), 256 * grain(i, 1, 23))
    g.rotate((grain(i, 2, 43) - 0.5) * 1.6)
    g.fillStyle = "#584754"
    g.fillRect(-3, -1, 10, 7)
    g.fillStyle = i % 4 ? "#fbe3bd" : "#abb67f"
    g.fillRect(-5, -4, 10, 6)
    g.fillStyle = i % 3 ? "#b65c39" : "#777580"
    g.fillRect(-5, -2, 10, 3)
    g.restore()
  }
  return texture(ctx, g.canvas, 1090)
}

export function paintChannels(ctx: Brush, atlas: Atlas, surface: MapImage, local: boolean) {
  ctx.save()
  ctx.scale(1 / atlas.pitch, 1 / atlas.pitch)
  ctx.lineCap = ctx.lineJoin = "round"
  const { roads, water, rivers, streams } = atlas.ink
  // Only surveyed shores get a body of water. A centreline is a fine
  // cartographic stroke, never used to infer water area.
  line(ctx, streams, local ? 12 : 44, "#3449536e")
  line(ctx, streams, local ? 7 : 23, "#508c9b")
  line(ctx, rivers, local ? 15 : 32, "#447a91")
  line(ctx, water, local ? 13 : 37, "#415964aa")
  ctx.fillStyle = "#478398"
  ctx.fill(water, "evenodd")
  ctx.fillStyle = texture(ctx, surface, 4200)
  ctx.globalAlpha = 0.89
  ctx.fill(water, "evenodd")
  ctx.globalAlpha = 1
  line(ctx, water, local ? 3 : 12, "#e4f2c490")
  if (local) {
    line(ctx, atlas.ink.lanes, 13, "#604a4278")
    line(ctx, atlas.ink.lanes, 7, "#ffdfb6df")
  }
  line(ctx, roads, local ? 21 : 62, "#654b4569")
  line(ctx, roads, local ? 12 : 31, "#ffdfb6cf")
  ctx.restore()
}

// Site symbols belong to the game. Keep fords distinct from the shoreline.
export function paintFords(ctx: Brush, cells: PaintedCell[]) {
  ctx.save()
  for (const { q, r, variant, tileId } of cells) {
    if (tileId !== "tile.river_shallows") continue
    const [x, y] = center(q, r)
    for (let i = 0; i < 6; i++) {
      const u = x + (i - 2.5) * 0.064
      const v = y + grain(i, variant, 7) * 0.055 - 0.028
      ctx.beginPath()
      ctx.ellipse(u, v, 0.028, 0.018, grain(i, variant, 45) - 0.5, 0, Math.PI * 2)
      ctx.lineWidth = 0.014
      ctx.strokeStyle = "#365763"
      ctx.stroke()
      ctx.fillStyle = "#ffedc5"
      ctx.fill()
    }
  }
  ctx.restore()
}
