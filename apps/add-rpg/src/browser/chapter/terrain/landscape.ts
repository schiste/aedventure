import { center, corners, directions, WORLD_RADIUS } from "../world-hex"
import { paintWater } from "./water"
import { grain, type PaintedCell } from "./variants"
import grassland from "./grassland.webp"
import limestone from "./limestone.webp"
import meadows from "./meadows.webp"
import sanctuaries from "./sanctuaries.webp"

// Each sheet has six columns and two rows per family. No rotated or
// recoloured duplicates. All plates share the same direction of light.
const catalog: Record<string, [string, number]> = {
  "tile.plains_open": [meadows, 0],
  "tile.scrub_patch": [meadows, 2],
  "tile.ridge_line": [limestone, 0],
  "tile.mountain_wall": [limestone, 2],
  "tile.base_core": [sanctuaries, 0],
  "tile.survivor_cave": [sanctuaries, 2],
}
const breadth = [0.68, 0.69, 1.06, 0.94, 0.72, 0.57, 0.81, 0.61, 0.85, 0.92, 0.78, 0.65]

function brush(size: number) {
  const page = document.createElement("canvas")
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
      const boundary = Math.max(dx, 0.5 * dx + 0.866 * dy)
      const fibre = grain(x, y, 7) * 0.09 + grain(x >> 2, y >> 2, 9) * 0.055
      const inset = Math.min(1 - square, (1.02 - boundary) * 0.9)
      const strength = Math.min(1, Math.max(0, (inset * 1.52 - fibre) * 3.1))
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

export async function plates(cells: readonly PaintedCell[]) {
  const sources = new Set([grassland])
  for (const h of cells) {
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
  return images
}

// Canvas units are neighbour pitches. The same painter is used by the game
// and the art review so the plates in the proof never diverge from play.
export function paintLandscape(
  ctx: Brush,
  cells: readonly PaintedCell[],
  sheets: Map<string, HTMLImageElement>,
) {
  ctx.save()
  ctx.clip(disk(cells))
  const points = cells.map((h) => center(h.q, h.r))
  const left = Math.min(...points.map((p) => p[0])) - 0.65
  const top = Math.min(...points.map((p) => p[1])) - 0.65
  const width = Math.max(...points.map((p) => p[0])) + 0.65 - left
  const height = Math.max(...points.map((p) => p[1])) + 0.65 - top
  const field = sheets.get(grassland)!
  const backdrop = () => {
    const scale = Math.max(width / field.width, height / field.height)
    ctx.drawImage(field, left, top, field.width * scale, field.height * scale)
  }
  backdrop()
  const size = 208
  const dab = brush(size)
  const mask = feather(size)
  const inOrder = [...cells].sort((a, b) => a.r - b.r || a.q - b.q)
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
  // Soften the line of a wood with saplings and brambles on its outside.
  // Paint shared ground before trees and landmarks so they stay legible.
  const neighbors = new Map(inOrder.map((c) => [c.q + "," + c.r, c.tileId]))
  const meadow = "tile.plains_open"
  for (const { q, r, tileId } of inOrder) {
    if (tileId !== meadow) continue
    const [x, y] = center(q, r)
    for (const [i, [dq, dr]] of directions.entries()) {
      const other = neighbors.get(q + dq + "," + (r + dr))
      const brushwood = other === "tile.scrub_patch"
      // Visit a shared meadow edge just once.
      if (!brushwood && (i >= 3 || other !== meadow || grain(q, r, i + 81) > 0.21)) continue
      const [dx, dy] = center(dq, dr)
      const lean = (grain(q, r, i + 117) - 0.5) * 0.51
      const length = brushwood ? 0.54 : 0.38
      stamp(
        meadow,
        brushwood ? (i % 2 === 0 ? 10 : 5) : 3,
        x + dx * 0.42 - dy * lean,
        y + dy * 0.42 + dx * lean,
        length,
      )
    }
  }
  for (const { q, r, tileId, variant } of inOrder) {
    const [x, y] = center(q, r)
    const plain = tileId === "tile.plains_open"
    const forest = tileId === "tile.scrub_patch"
    const rock = tileId === "tile.mountain_wall"
    const scale = plain
      ? breadth[variant] * (0.91 + grain(q, r, 64) * 0.18)
      : forest
        ? 1.22
        : rock
          ? 1.11
          : 1.05
    const jitter = plain ? Math.max(0.03, (1 - scale) * 0.39) : 0
    const ox = (grain(q, r, 15) * 2 - 1) * jitter
    const oy = (grain(q, r, 45) * 2 - 1) * jitter
    // Give repeated hedges, walls, poplars and bracken different lengths.
    // These are details in the painting and have no movement cost.
    if (plain && [1, 4, 5, 7, 10, 11].includes(variant)) {
      const drift = grain(q, r, 53)
      const handed = drift < 0.5 ? -1 : 1
      const lane = variant === 4 || variant === 5
      const dx = handed * (lane ? 0.245 : 0.295)
      const dy = -dx * (lane ? 0.25 : 0.45)
      stamp(meadow, variant, x + dx, y + dy, scale * (0.52 + drift * 0.32))
      if (drift < 0.19 || drift > 0.81) stamp(meadow, variant, x - dx, y - dy, scale * 0.54)
    }
    stamp(tileId, variant, x + ox, y + oy + (rock ? 0.045 : 0), scale, rock ? 0.94 : scale)
    // An overgrown farm track ends at a gate and an orchard, well within
    // the field. Only a route provided by the simulation can cross a hex.
    if (plain && variant === 8) {
      stamp(meadow, 7, x + ox - 0.09, y + oy + 0.27 * scale, 0.35)
      stamp(meadow, 0, x + ox + 0.04, y + oy - 0.31 * scale, 0.43)
    }
  }
  paintWater(ctx, cells)
  // Soft shifts of blue and gold travel across whole groups of cells.
  // Rocky slopes and forests cast shade over the adjacent meadows.
  for (const { q, r, tileId } of inOrder) {
    if (tileId === meadow && grain(q, r, 38) > 0.13) continue
    const [x, y] = center(q, r)
    const cliff = tileId === "tile.mountain_wall"
    const wet = tileId === "tile.river_shallows"
    if (!cliff && !wet && tileId !== meadow && tileId !== "tile.scrub_patch") continue
    const radius = tileId === meadow ? 1.95 : wet ? 0.69 : 0.83
    const shade = ctx.createRadialGradient(x + 0.15, y + 0.18, 0, x + 0.15, y + 0.18, radius)
    shade.addColorStop(
      0,
      wet ? "#40868240" : tileId === meadow ? "#ffdb682b" : cliff ? "#33456640" : "#133c362c",
    )
    shade.addColorStop(1, "transparent")
    ctx.fillStyle = shade
    ctx.fillRect(x + 0.15 - radius, y + 0.18 - radius, 2 * radius, 2 * radius)
  }
  ctx.save()
  ctx.globalCompositeOperation = "soft-light"
  ctx.globalAlpha = 0.22
  backdrop()
  ctx.restore()
  const light = ctx.createLinearGradient(left, top, left + width * 0.53, top + height)
  light.addColorStop(0, "#ffeab622")
  light.addColorStop(0.34, "#c1d6b00b")
  light.addColorStop(0.68, "#38534e22")
  light.addColorStop(1, "#e7dc992d")
  ctx.fillStyle = light
  ctx.fillRect(left, top, width, height)
  ctx.restore()
}

export const pixelsPerStep = 176
export const worldWidth = 2 * (WORLD_RADIUS + 1)
export const worldHeight = Math.ceil(WORLD_RADIUS * Math.sqrt(3) + 2 / Math.sqrt(3))

export async function compose(canvas: HTMLCanvasElement, cells: readonly PaintedCell[]) {
  const images = await plates(cells)
  if (!canvas.isConnected) return
  canvas.width = worldWidth * pixelsPerStep
  canvas.height = worldHeight * pixelsPerStep
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Missing terrain canvas")
  ctx.setTransform(pixelsPerStep, 0, 0, pixelsPerStep, canvas.width / 2, canvas.height / 2)
  paintLandscape(ctx, cells, images)
  canvas.dataset.ready = "true"
}
