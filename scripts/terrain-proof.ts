import { center, directions, outline } from "../apps/add-rpg/src/browser/campaign/world-hex"
import { paintLandscape, plates } from "../apps/add-rpg/src/browser/campaign/terrain/landscape"
import { paintPlan, variations, type PaintedCell } from "../apps/add-rpg/src/browser/campaign/terrain/variants"
import water from "../apps/add-rpg/src/browser/campaign/terrain/reflections.webp"
import { paintWater } from "../apps/add-rpg/src/browser/campaign/terrain/water"

const families = {
  "tile.plains_open": "Open plains",
  "tile.scrub_patch": "Scrubland",
  "tile.river_shallows": "Shallows",
  "tile.ridge_line": "Ridges",
  "tile.mountain_wall": "Cliffs",
  "tile.base_core": "Studio Echo",
  "tile.survivor_cave": "Bresme caves",
}
const indices = Array.from({ length: variations }, (_, i) => i)
function canvas(width: number, height: number) {
  const c = document.createElement("canvas")
  c.width = width
  c.height = height
  return c.getContext("2d", { willReadFrequently: true })!
}

function testWater(surface: HTMLImageElement) {
  const ctx = canvas(160, 160)
  const river = (q: number, r: number, variant: number) => ({ q, r, variant, tileId: "tile.river_shallows" })
  ctx.setTransform(70, 0, 0, 70, 80, 80)
  let pairs = 0
  for (const [q, r] of directions)
    for (const a of indices)
      for (const b of indices) {
        const [x, y] = center(q, r, 35)
        ctx.clearRect(-2, -2, 4, 4)
        paintWater(ctx, [river(0, 0, a), river(q, r, b)], surface)
        const { data } = ctx.getImageData(78 + x, 78 + y, 4, 4)
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] !== 255 || data[i + 2] < data[i])
            throw Error(`Open seam at ${q},${r} between ${a} and ${b}`)
        }
        pairs++
      }
  return pairs
}

function checkOrder(rows: PaintedCell[][]) {
  const cells = rows.flatMap((row, r) => row.map((c) => ({ ...c, r })))
  const forward = paintPlan(cells)
  const backward = paintPlan([...cells].reverse()).reverse()
  if (JSON.stringify(forward) !== JSON.stringify(backward)) throw Error("Painting shifts with cell order")
}

export async function proof() {
  const rows = Object.keys(families).map((tileId) => indices.map((q) => ({ q, r: 0, variant: q, tileId })))
  checkOrder(rows)
  const images = await plates(rows.flat())
  const pitch = 148,
    left = 280,
    step = 192
  const ctx = canvas(left + pitch * variations + 60, 205 + rows.length * step)
  const { width, height } = ctx.canvas
  const background = ctx.createLinearGradient(0, 0, width, height)
  background.addColorStop(0, "#192f2c")
  background.addColorStop(1, "#09181b")
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)
  const caption = (
    s: string,
    x: number,
    y: number,
    font: string,
    color = "#ebc47e",
    align: CanvasTextAlign = "left",
  ) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(s, x, y)
  }
  caption("A E D V E N T U R E     /     C H A P T E R   I", 58, 56, "bold 17px sans-serif")
  caption("The lands of Touraine", 56, 122, "54px Georgia, serif", "#fff1d2")
  caption(
    "7 TERRAIN FAMILIES     /     84 PAINTED HEXES     /     3 KM PER STEP",
    width - 58,
    108,
    "bold 19px sans-serif",
    "#d5debe",
    "right",
  )
  const number = (i: number) => String(i + 1).padStart(2, "0")
  for (const i of indices)
    caption(number(i), left + pitch * (i + 0.5), 170, "18px sans-serif", "#c1cdb5", "center")
  const isolated = canvas(128, 148)
  for (const [r, row] of rows.entries()) {
    const top = 182 + r * step
    const y = top + step / 2
    const tileId = row[0].tileId as keyof typeof families
    ctx.fillStyle = "#deb56d35"
    ctx.fillRect(58, top, 185, 1)
    caption(number(r), 58, y - 13, "bold 17px sans-serif")
    caption(families[tileId], 58, y + 27, "32px Georgia, serif", "#fff0d6")
    ctx.save()
    ctx.setTransform(pitch, 0, 0, pitch, left + pitch / 2, y)
    paintLandscape(ctx, row, images)
    ctx.strokeStyle = "#fce2a896"
    ctx.lineWidth = 1 / pitch
    const hashes = new Set<string>()
    for (const c of row) {
      ctx.stroke(new Path2D(outline()))
      ctx.translate(1, 0)
      // Compare on identical coordinates with identical weather and ground.
      isolated.setTransform(128, 0, 0, 128, 64, 74)
      isolated.clearRect(-1, -1, 2, 2)
      paintLandscape(isolated, [{ ...c, q: 0 }], images)
      hashes.add(isolated.canvas.toDataURL())
    }
    if (hashes.size !== variations) throw Error("Repeated composition in " + tileId)
    ctx.restore()
  }
  return {
    png: ctx.canvas.toDataURL(),
    waterEdges: testWater(images.get(water)!),
    uniquePerFamily: variations,
    families: rows.length,
  }
}
