import { paintSurface } from "../design/geometry"
import { center, directions } from "../world-hex"
import { grain, type PaintedCell } from "./variants"

// Without a land-use atlas, extend the canopy through shared edges.
// The source rectangle never resets per hex.
export function paintGrove(
  ctx: CanvasRenderingContext2D,
  cells: readonly PaintedCell[],
  image: HTMLImageElement,
) {
  const group = cells.filter((h) => h.tileId === "tile.scrub_patch")
  if (!group.length) return
  const members = new Set(group.map((h) => h.q + "," + h.r))
  const points = group.map((h) => center(h.q, h.r))
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const left = Math.min(...xs) - 0.9,
    top = Math.min(...ys) - 0.9
  const width = Math.max(...xs) + 0.9 - left,
    height = Math.max(...ys) + 0.9 - top
  const mask = paintSurface()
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
        mass(x + dx * reach - dy * along, y + dy * reach + dx * along, size, 0.7)
      }
    }
  }
  g.globalCompositeOperation = "source-in"
  // The cut in the source is at row 888. Inset by two pixels to exclude
  // the other painting when interpolating at reduced resolution.
  // Cover long riverbanks or narrow belts of wood by sampling the middle
  // of the painting. Keep the same brush scale along both axes.
  const sourceHeight = 886
  const pixels = Math.min(image.width / width, sourceHeight / height)
  const sw = width * pixels
  const sh = height * pixels
  g.drawImage(image, (image.width - sw) / 2, (sourceHeight - sh) / 2, sw, sh, left, top, width, height)
  ctx.save()
  const wash = (x: number, y: number, r: number, ink: string) => {
    const shade = ctx.createRadialGradient(x, y, 0, x, y, r)
    shade.addColorStop(0.38, ink)
    shade.addColorStop(1, "transparent")
    ctx.fillStyle = shade
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (const [x, y] of points) wash(x + 0.15, y + 0.18, 0.88, "#274c5788")
  ctx.drawImage(mask, left, top, width, height)
  ctx.restore()
}

// Twelve tuffeau outcrops traced on the lower part of escarpment.webp.
// Each section gives x, the grassy lip, and the foot among the trees.
// Follow the paint rather than scaling the whole cliff face to a biome.
type Section = [x: number, lip: number, foot: number]
// prettier-ignore
const shelves: Section[][] = [
  [[3, 907, 978], [56, 902, 1018], [108, 914, 1011], [169, 931, 1026], [224, 922, 985]],
  [[142, 979, 1031], [205, 930, 1059], [279, 957, 1084], [364, 953, 1081], [431, 974, 1047]],
  [[392, 986, 1040], [458, 976, 1079], [533, 956, 1112], [601, 985, 1094], [680, 951, 1052]],
  [[606, 977, 1069], [688, 954, 1083], [751, 979, 1137], [833, 967, 1131], [912, 951, 1061]],
  [[791, 1000, 1102], [852, 962, 1146], [888, 958, 1115], [944, 976, 1107], [1020, 948, 1055]],
  [[4, 1093, 1174], [53, 1074, 1196], [113, 1094, 1179], [168, 1112, 1218], [236, 1128, 1189]],
  [[105, 1106, 1178], [182, 1117, 1207], [231, 1122, 1253], [296, 1148, 1264], [352, 1142, 1223]],
  [[293, 1167, 1239], [356, 1130, 1256], [410, 1129, 1222], [475, 1115, 1204], [542, 1104, 1160]],
  [[4, 1330, 1420], [77, 1285, 1484], [137, 1286, 1492], [194, 1332, 1435], [229, 1321, 1422]],
  [[201, 1351, 1435], [283, 1325, 1473], [347, 1345, 1486], [432, 1341, 1497], [517, 1309, 1408]],
  [[506, 1307, 1437], [589, 1264, 1480], [660, 1234, 1447], [762, 1224, 1415], [832, 1221, 1347]],
  [[749, 1248, 1350], [836, 1206, 1412], [919, 1194, 1402], [956, 1191, 1356], [1020, 1177, 1258]],
]

const ledges = new WeakMap<HTMLImageElement, HTMLCanvasElement[]>()
function ledge(image: HTMLImageElement, index: number) {
  let cache = ledges.get(image)
  if (!cache) {
    cache = []
    ledges.set(image, cache)
  }
  if (cache[index]) return cache[index]

  const profile = shelves[index]
  const left = profile[0][0]
  const top = Math.max(890, Math.min(...profile.map((p) => p[1])) - 24)
  const canvas = paintSurface()
  canvas.width = profile[profile.length - 1][0] - left
  canvas.height = Math.min(image.naturalHeight, Math.max(...profile.map((p) => p[2])) + 24) - top
  const g = canvas.getContext("2d")!
  const mask = g.createImageData(canvas.width, canvas.height)
  let segment = 0
  for (let x = 0; x < canvas.width; x++) {
    while (x + left > profile[segment + 1][0]) segment++
    const [u, a, b] = profile[segment]
    const [v, c, d] = profile[segment + 1]
    const along = (x + left - u) / (v - u)
    const lip = a + (c - a) * along - top
    const base = b + (d - b) * along - top
    const end = Math.min(x, canvas.width - 1 - x) / canvas.width
    const fault = Math.sin(x / 9 + index) * 4 + Math.sin(x / 3.2) * 1.8
    for (let y = 0; y < canvas.height; y++) {
      // Dry, tapering ends. Ground and canopy break through the scree.
      const grit = grain(x, y, index) * 0.18 + grain(x >> 2, y >> 2, index + 29) * 0.32
      const inset = Math.min((y - lip + 21 + fault) / 36, (base - y + 19 - fault) / 55, end * 5.3)
      const opacity = Math.max(0, Math.min(1, inset - grit))
      mask.data[(y * canvas.width + x) * 4 + 3] = 255 * opacity * opacity * (3 - 2 * opacity)
    }
  }
  g.putImageData(mask, 0, 0)
  g.globalCompositeOperation = "source-in"
  g.drawImage(image, -left, -top)
  cache[index] = canvas
  return canvas
}

// Lay out low terraces, broken spurs and isolated banks within the playable
// wall. The heights stay compressed against the width of the valley. Smaller
// faces turn with the main shelf, or return at a different angle behind it.
type Bank = [x: number, y: number, width: number, height: number, tilt: number]
// prettier-ignore
const slopes: Bank[][] = [
  [[-.04, -.12, .76, .31, -.38], [.22, .09, .35, .19, -.46]],
  [[.09, -.12, .66, .32, .35], [-.19, .08, .55, .22, .43]],
  [[.04, .13, .85, .32, .26]],
  [[.03, .04, .69, .36, -.54], [-.19, -.18, .45, .16, -.28], [.25, .17, .29, .15, -.41]],
  [[-.11, -.09, .72, .29, -.17], [.23, .05, .46, .22, .3]],
  [[.12, -.04, .62, .32, -.16], [-.2, .15, .55, .23, -.41]],
  [[.08, .09, .78, .35, .17]],
  [[-.02, .12, .84, .34, -.42], [.06, -.19, .38, .2, -.28]],
  [[-.06, -.08, .67, .39, .32], [.24, .15, .39, .22, .51]],
  [[.04, .03, .75, .39, -.36]],
  [[.01, .16, .79, .29, .1], [-.18, -.07, .47, .24, -.25], [.13, -.23, .33, .13, -.22]],
  [[-.1, -.12, .75, .34, -.38], [.08, .15, .58, .24, -.24]],
]

export function paintLedges(
  ctx: CanvasRenderingContext2D,
  cells: readonly PaintedCell[],
  image: HTMLImageElement,
) {
  const scale = ctx.getTransform().a
  ctx.save()
  ctx.shadowColor = "#1c333695"
  ctx.shadowBlur = scale * 0.038
  ctx.shadowOffsetY = scale * 0.031
  ctx.shadowOffsetX = scale * 0.015
  for (const { q, r, tileId, variant } of cells) {
    if (tileId !== "tile.mountain_wall") continue
    const [x, y] = center(q, r)
    for (const [i, [ox, oy, width, height, tilt]] of slopes[variant].entries()) {
      ctx.save()
      ctx.translate(x + ox, y + oy)
      ctx.rotate(tilt)
      ctx.globalAlpha = i ? 0.84 : 0.97
      const stone = ledge(image, (variant + i * 5) % shelves.length)
      ctx.drawImage(stone, -width / 2, -height / 2, width, height)
      ctx.restore()
    }
  }
  ctx.restore()
}
