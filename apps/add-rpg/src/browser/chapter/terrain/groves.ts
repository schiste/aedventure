import { center, directions } from "../world-hex"
import { grain, type PaintedCell } from "./variants"

// A single irregular silhouette per biome. Use the actual neighbouring cells
// to extend the canopy and ledges through shared edges, then reveal a single
// painting through the whole mask. The source rectangle never resets per hex.
export function paintGrove(
  ctx: CanvasRenderingContext2D,
  cells: readonly PaintedCell[],
  image: HTMLImageElement,
  terrain: "tile.scrub_patch" | "tile.mountain_wall",
) {
  const rock = terrain === "tile.mountain_wall"
  const group = cells.filter((h) => h.tileId === terrain)
  if (!group.length) return
  const members = new Set(group.map((h) => h.q + "," + h.r))
  const points = group.map((h) => center(h.q, h.r))
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const left = Math.min(...xs) - 0.9,
    top = Math.min(...ys) - 0.9
  const width = Math.max(...xs) + 0.9 - left,
    height = Math.max(...ys) + 0.9 - top
  const mask = document.createElement("canvas")
  mask.width = Math.ceil(width * 132)
  mask.height = Math.ceil(height * 132)
  const g = mask.getContext("2d")!
  g.scale(mask.width / width, mask.height / height)
  g.translate(-left, -top)
  function mass(x: number, y: number, r: number, solid: number) {
    const c = g.createRadialGradient(x, y, 0, x, y, r)
    c.addColorStop(solid, "#fff")
    c.addColorStop(1, "#fff0")
    g.fillStyle = c
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (const [index, { q, r, variant }] of group.entries()) {
    const [x, y] = points[index]
    mass(x, y, 0.68, 0.59)
    for (const [i, [dq, dr]] of directions.entries()) {
      const [dx, dy] = center(dq, dr)
      if (members.has(q + dq + "," + (r + dr))) {
        if (i < 3) mass(x + dx / 2, y + dy / 2, 0.53, 0.78)
        continue
      }
      // A broken treeline. Keep the densest part on this side of the
      // border and let branches and scrub lean into the adjoining field.
      for (let j = 0; j < 20; j++) {
        const along = grain(q + i, r, 42 + j) * 0.58 - 0.29
        const reach = 0.34 + grain(q, r, variant + 37 * i + j) * 0.26
        const size = 0.064 + grain(q + i, r, 101 + j) * 0.16
        mass(x + dx * reach - dy * along, y + dy * reach + dx * along, size, rock ? 0.46 : 0.7)
      }
    }
  }
  g.globalCompositeOperation = "source-in"
  // The cut in the source is at row 888. Inset by two pixels to exclude
  // the other painting when interpolating at reduced resolution.
  const start = rock ? 890 : 0
  // Cover long riverbanks or narrow belts of wood by sampling the middle
  // of the painting. Keep the same brush scale along both axes.
  const sourceHeight = rock ? image.height - start : 886
  const pixels = Math.min(image.width / width, sourceHeight / height)
  const sw = width * pixels
  const sh = height * pixels
  g.drawImage(image, (image.width - sw) / 2, start + (sourceHeight - sh) / 2, sw, sh, left, top, width, height)
  ctx.save()
  const wash = (x: number, y: number, r: number, ink: string) => {
    const shade = ctx.createRadialGradient(x, y, 0, x, y, r)
    shade.addColorStop(0.38, ink)
    shade.addColorStop(1, "transparent")
    ctx.fillStyle = shade
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (const [x, y] of points) wash(x + 0.15, y + 0.18, 0.88, rock ? "#5359858a" : "#274c5788")
  ctx.drawImage(mask, left, top, width, height)
  ctx.restore()
}
