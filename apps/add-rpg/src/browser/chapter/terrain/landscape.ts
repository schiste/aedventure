import { paintSurface } from "../design/geometry"
import { center, corners, WORLD_RADIUS } from "../world-hex"
import type { Atlas } from "./geography"
import { paintLandUse, paintSettlements, paintChannels, paintFords } from "./cartography"
import { paintWater } from "./water"
import { grain, type PaintedCell } from "./variants"
import water from "./reflections.webp"
import fields from "./fields.webp"
import escarpment from "./escarpment.webp"
import { paintGrove, paintLedges } from "./groves"
import { paintLane } from "./road"
import { roadArcs } from "./roads"
import limestone from "./limestone.webp"
import meadows from "./meadows.webp"
import sanctuaries from "./sanctuaries.webp"

// Each sheet has six columns and two rows per family. No rotated or
// recoloured duplicates. All plates share the same direction of light.
const catalog: Record<string, [string, number]> = {
  "tile.plains_open": [meadows, 0],
  "tile.scrub_patch": [meadows, 2],
  "tile.ridge_line": [limestone, 0],
  "tile.base_core": [sanctuaries, 0],
  "tile.survivor_cave": [sanctuaries, 2],
}
// Landmark scale varies by subject. A crop row can fill a field while
// a single gate or oak needs open land around it.
const breadth = [0.43, 0.39, 0.66, 0.55, 0.44, 0.28, 0.5, 0.38, 0.48, 0.62, 0.44, 0.33]

function brush(size: number) {
  const page = paintSurface()
  page.width = page.height = size
  return page.getContext("2d")!
}

// The meadow is continuous beneath *all* the tiles. Leave its texture
// showing at joins, with a dry-brush broken edge instead of square stamps.
function feather(size: number) {
  const mask = brush(size)
  const paint = mask.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.abs(((x + 0.5) * 2) / size - 1)
      const dy = Math.abs(((y + 0.5) * 2) / size - 1)
      const square = Math.max(dx, dy)
      const boundary = Math.hypot(dx, dy)
      const fibre = grain(x, y, 7) * 0.06 + grain(x >> 2, y >> 2, 9) * 0.078
      const inset = Math.min(1 - square, (1.02 - boundary) * 0.9)
      const strength = Math.min(1, Math.max(0, (inset * 1.46 - fibre) * 2.45))
      paint.data[(x + y * size) * 4 + 3] = 255 * strength * strength * (3 - 2 * strength)
    }
  }
  mask.putImageData(paint, 0, 0)
  return mask.canvas
}

type Brush = CanvasRenderingContext2D
const side = corners()

function disk(cells: readonly PaintedCell[]) {
  // A single clip path avoids anti-aliased hairlines along shared edges.
  const path = new Path2D()
  for (const h of cells) {
    const [x, y] = center(h.q, h.r)
    for (const [i, [dx, dy]] of side.entries()) {
      if (i === 0) path.moveTo(x + dx, y + dy)
      else path.lineTo(x + dx, y + dy)
    }
    path.closePath()
  }
  return path
}

// A local view reuses the already decoded sheets. If the field is
// unmounted its cell array releases the cache, including large images.
const decoded = new WeakMap<readonly PaintedCell[], Map<string, HTMLImageElement>>()
export async function plates(cells: readonly PaintedCell[]) {
  const prior = decoded.get(cells)
  if (prior) return prior
  const sources = new Set([fields])
  for (const h of cells) {
    if (h.tileId === "tile.river_shallows") sources.add(water)
    if (h.tileId === "tile.scrub_patch" || h.tileId === "tile.mountain_wall") sources.add(escarpment)
    const sheet = catalog[h.tileId]?.[0]
    if (sheet) sources.add(sheet)
  }
  const images = new Map<string, HTMLImageElement>()
  await Promise.all(
    [...sources].map(async (url) => {
      const image = new Image()
      image.decoding = "async"
      image.src = url
      await image.decode()
      images.set(url, image)
    }),
  )
  decoded.set(cells, images)
  return images
}

// Canvas units are neighbour pitches. The same painter is used by the game
// and the art review so the plates in the proof never diverge from play.
export function paintLandscape(
  ctx: Brush,
  cells: readonly PaintedCell[],
  sheets: Map<string, HTMLImageElement>,
  road: readonly number[] = [],
  atlas?: Atlas,
  local?: PaintedCell,
  area?: { left: number; top: number; right: number; bottom: number },
  beforeSites?: () => void,
) {
  ctx.save()
  ctx.clip(disk(cells))
  const points = cells.map((h) => center(h.q, h.r))
  const left = Math.min(...points.map((p) => p[0])) - margin
  const top = Math.min(...points.map((p) => p[1])) - margin
  const width = Math.max(...points.map((p) => p[0])) + margin - left
  const height = Math.max(...points.map((p) => p[1])) + margin - top
  // One uninterrupted landscape, including its winding hedgerows,
  // footpaths, long sloping fields and pools of cloud shadow.
  const field = sheets.get(fields)!
  const span = Math.max(width, height) * bleed
  ctx.drawImage(field, left + (width - span) / 2, top + (height - span) / 2, span, span)
  const nearby = area
    ? cells.filter((_, i) => {
        const [x, y] = points[i]
        return x >= area.left - 1 && x <= area.right + 1 && y >= area.top - 1 && y <= area.bottom + 1
      })
    : local
      ? cells.filter((h) => Math.abs(h.r - local.r) <= 1 && Math.abs(h.q - local.q) <= 1)
      : cells
  const relief = sheets.get(escarpment)
  if (relief) {
    if (atlas) paintLandUse(ctx, atlas, relief, field, !!local || !!area)
    else paintGrove(ctx, cells, relief)
    paintLedges(ctx, nearby, relief)
    if (atlas) paintSettlements(ctx, atlas)
  }
  const size = 192
  const dab = brush(size)
  const mask = feather(size)
  const inOrder = [...nearby].sort((a, b) => a.r - b.r || a.q - b.q)
  function stamp(tileId: string, variant: number, x: number, y: number, width: number, height = width) {
    if (!catalog[tileId]) return
    const [sheet, offset] = catalog[tileId]
    const img = sheets.get(sheet)!
    const w = img.naturalWidth / 6
    const h = img.naturalHeight / 4
    dab.globalCompositeOperation = "copy"
    dab.drawImage(
      img,
      (variant % 6) * w + 4,
      (offset + Math.floor(variant / 6)) * h + 4,
      w - 8,
      h - 8,
      0,
      0,
      size,
      size,
    )
    dab.globalCompositeOperation = "destination-in"
    dab.drawImage(mask, 0, 0)
    ctx.drawImage(dab.canvas, x - width / 2, y - height / 2, width, height)
  }
  // Keep the twelve local illustrations per family. Drift the details
  // with the land and let the underlying crop, slope or shade show through.
  // Never lay a line of isolated road symbols across the world.
  for (const { q, r, tileId, variant } of inOrder) {
    if (!catalog[tileId]) continue
    const [x, y] = center(q, r)
    if (tileId === "tile.base_core" || tileId === "tile.survivor_cave") continue
    const plain = tileId === "tile.plains_open"
    const forest = tileId === "tile.scrub_patch"
    const scale = plain ? breadth[variant] * (1.04 + grain(q, r, 64) * 0.38) : forest ? 0.59 : 0.87
    const jitter = plain ? 0.22 : forest ? 0.21 : 0
    const ox = (grain(q, r, 15) * 2 - 1) * jitter
    const oy = (grain(q, r, 45) * 2 - 1) * jitter
    const crop = plain && [2, 3, 8, 9].includes(variant)
    ctx.save()
    ctx.globalAlpha = forest ? 0.23 : crop ? 0.33 : plain ? 0.46 : 1
    if (crop) ctx.globalCompositeOperation = "soft-light"
    stamp(tileId, variant, x + ox, y + oy, scale)
    ctx.restore()
  }
  if (atlas) {
    paintChannels(ctx, atlas, sheets.get(water)!, !!local || !!area)
    if (!local) paintFords(ctx, inOrder)
  } else paintWater(ctx, inOrder, sheets.get(water))
  // Access and order come from the worker. A protected scouting detour
  // does not change the lane the survivors actually follow.
  if (!local)
    paintLane(
      ctx,
      roadArcs(
        road.map((i) => points[i]),
        1,
      ),
    )
  beforeSites?.()
  for (const { q, r, tileId, variant } of inOrder) {
    if (tileId === "tile.base_core" || tileId === "tile.survivor_cave") {
      const [x, y] = center(q, r)
      if (!local) stamp(tileId, variant, x, y, area?.left !== undefined ? 0.32 : atlas ? 0.69 : 1.08)
    }
  }
  const light = ctx.createLinearGradient(left, top, left + width * 0.53, top + height)
  light.addColorStop(0, "#ffedbb20")
  light.addColorStop(0.38, "#ffebc609")
  light.addColorStop(0.62, "#8a85bf17")
  light.addColorStop(1, "#e8c1ad21")
  ctx.fillStyle = light
  ctx.fillRect(left, top, width, height)
  ctx.restore()
}

// Let farm tracks and hedges carry on into the dim, unplayable margin.
const margin = 0.65
const bleed = 1.16
export const fieldSpan = (2 * WORLD_RADIUS + 2 * margin) * bleed
export const pixelsPerStep = 176
export const worldWidth = 2 * (WORLD_RADIUS + 1)
export const worldHeight = Math.ceil(WORLD_RADIUS * Math.sqrt(3) + 2 / Math.sqrt(3))

export async function compose(
  canvas: HTMLCanvasElement,
  cells: readonly PaintedCell[],
  road: readonly number[],
  source?: Promise<Atlas | undefined>,
  beforeSites?: () => void,
) {
  const [images, atlas] = await Promise.all([plates(cells), source])
  if (!canvas.isConnected) return
  canvas.width = worldWidth * pixelsPerStep
  canvas.height = worldHeight * pixelsPerStep
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Missing terrain canvas")
  ctx.setTransform(pixelsPerStep, 0, 0, pixelsPerStep, canvas.width / 2, canvas.height / 2)
  paintLandscape(ctx, cells, images, road, atlas, undefined, undefined, beforeSites)
  canvas.dataset.ready = "true"
  return atlas
}

// A local survey omits oversized route and site symbols. Repaint the same
// field at native resolution in one clipped canvas, with fine line weights.
export async function paintDetail(
  canvas: HTMLCanvasElement,
  cells: PaintedCell[],
  cell: PaintedCell,
  atlas: Atlas,
  world: HTMLCanvasElement,
) {
  const [x, y] = center(cell.q, cell.r)
  const ctx = canvas.getContext("2d")!
  // Show the original cell immediately. The next frame replaces game
  // symbols with the survey and resolves narrow features on the same grid.
  canvas.width = pixelsPerStep
  canvas.height = Math.round((pixelsPerStep * 2) / Math.sqrt(3))
  ctx.drawImage(
    world,
    canvas.width / 2 - world.width / 2 - pixelsPerStep * x,
    canvas.height / 2 - world.height / 2 - pixelsPerStep * y,
  )
  const images = await plates(cells)
  await new Promise<void>((ready) => requestAnimationFrame(() => requestAnimationFrame(() => ready())))
  if (!canvas.isConnected) return
  const px = (canvas.width = Math.min(900, Math.max(480, Math.ceil(canvas.clientWidth * 2))))
  canvas.height = Math.round((px * 2) / Math.sqrt(3))
  ctx.setTransform(px, 0, 0, px, px * (0.5 - x), canvas.height / 2 - px * y)
  ctx.clip(disk([cell]))
  paintLandscape(ctx, cells, images, [], atlas, cell)
  canvas.dataset.ready = "true"
}
