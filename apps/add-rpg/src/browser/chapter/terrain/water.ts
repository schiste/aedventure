import type { MapBrush as Brush, MapImage } from "../design/geometry"
import { center, directions } from "./projection"
import type { PaintedCell } from "./variants"

type Point = [number, number]

// The first two values are the offset and sweep of the bend, in hex
// pitches and radians. None of the decoration represents a new crossing.
const reaches = [
  [0.105, 0.06, "gravel island"],
  [-0.047, 0.56, "sandy cove"],
  [-0.126, -0.07, "stepping stones"],
  [0.052, -0.36, "water lilies"],
  [0.011, 0.72, "fallen alder"],
  [-0.083, -0.45, "twin shoals"],
  [0.142, -0.16, "poplar stand"],
  [-0.034, 0.21, "rapids"],
  [-0.116, 0.32, "willow"],
  [0.066, 0.35, "reed beds"],
  [-0.005, -0.65, "old landing"],
  [0.093, -0.29, "limestone bluff"],
] as const

const river = "tile.river_shallows"
const axes = directions.map(([q, r]) => center(q, r))
const add = ([x, y]: Point, [u, v]: Point, d: number): Point => [x + u * d, y + v * d]
const across = ([x, y]: Point): Point => [-y, x]
const rotate = (angle: number): Point => [Math.cos(angle), Math.sin(angle)]

// Draw every connecting arm into one set of washes. Both cells use the
// midpoint of their common edge and the same perpendicular tangent. The
// extra 0.01 pitch prevents an antialiasing pinhole where the two paths meet.
function course(cell: PaintedCell, neighbors: (string | undefined)[]) {
  const [offset, sweep, detail] = reaches[cell.variant]
  const origin = center(cell.q, cell.r)
  const ports = neighbors.flatMap((id, i) => (id === river ? [i] : []))
  if (ports.length === 1) {
    const far = (ports[0] + 3) % 6
    if (!neighbors[far]) ports.push(far)
  }
  const first = ports[0] ?? 0
  const arms = ports.length > 1 ? ports : [first, (first + 3) % 6]
  // Use the widest angle at a confluence for the main channel.
  let a = 0,
    b = 0
  for (const i of arms) {
    for (const j of arms)
      if (Math.abs(3 - (j - i)) < Math.abs(3 - (b - a))) {
        a = i
        b = j
      }
  }
  const u = axes[a],
    v = axes[b]
  const angle = Math.atan2(u[1] - v[1], u[0] - v[0])
  const axis = rotate(angle)
  const pivot = add(origin, across(axis), offset)
  const tilt = angle + sweep * Math.sin(((b - a) * Math.PI) / 6)
  const tangent = rotate(tilt)
  const path = new Path2D()
  const shore = new Path2D()
  const springs: { center: Point; wide: boolean }[] = []
  const bank: Point[] = []
  const glints: Point[] = []
  // A spring or an inland pool ends inside its own hex. Never draw a
  // spurious branch just because the next tile is far outside the Bubble.
  for (const i of arms) {
    const out = axes[i]
    const joined = ports.includes(i)
    const toward = i === a ? tangent : i === b ? rotate(tilt + Math.PI) : out
    const handle = add(pivot, toward, joined ? 0.193 : 0.08)
    const end = add(origin, out, joined ? 0.51 : 0.22)
    const inward = add(end, out, joined ? -0.185 : -0.07)
    path.moveTo(...pivot)
    path.bezierCurveTo(...handle, ...inward, ...end)
    // A widening shoal follows the drag of the bend. Its outer curve
    // returns to the centreline before the shared edge, with the same handle.
    const shoal = 0.05 + 0.046 * Math.sin(i + cell.variant * 3)
    const side = i === a ? 1 : -1
    shore.moveTo(...pivot)
    const pool = joined ? end : add(end, across(out), 0.076 * side)
    shore.bezierCurveTo(...add(handle, across(toward), shoal), ...inward, ...pool)
    if (!joined) {
      // Spread one side of the reach into a shallow fan. Keep the
      // opposite spring narrow where the current emerges from the trees.
      const wide = i < 3
      springs.push({ center: end, wide })
      if (wide) {
        const normal = across(out)
        for (let j = -3; j <= 3; j++) {
          const toe = add(add(end, normal, j * 0.051), out, 0.08 - 0.012 * j * j + 0.017 * Math.sin(j * 4))
          shore.moveTo(...pivot)
          shore.quadraticCurveTo(...end, ...toe)
          bank.push(add(toe, out, 0.154))
        }
      }
      for (let j = 0; j < 8; j++) {
        const rim = rotate((i * Math.PI) / 3 - 1.4 + 0.4 * j)
        bank.push(add((j - 3.5) * side > 0 ? pool : end, rim, 0.151))
      }
    }
    for (let j = 1; j <= 10; j++) {
      const t = j / 11,
        s = 1 - t
      const x = (k: number) =>
        s ** 3 * pivot[k] + 3 * s * s * t * handle[k] + 3 * s * t * t * inward[k] + t ** 3 * end[k]
      const d = (k: number) =>
        s * s * (handle[k] - pivot[k]) + 2 * s * t * (inward[k] - handle[k]) + t * t * (end[k] - inward[k])
      const normal = across(rotate(Math.atan2(d(1), d(0))))
      const p: Point = [x(0), x(1)]
      glints.push(add(p, normal, 0.067 * Math.sin(j * 7.5 + i)))
      if (joined || j < 6) {
        const distance = 0.16 + 0.029 * Math.sin(j * 3.5 + cell.variant)
        bank.push(add(p, normal, j % 2 ? distance + 3 * s * s * t * shoal : -distance))
      }
    }
  }
  return { path, shore, springs, pivot, angle: tilt, detail, bank, glints }
}

function decorate(ctx: Brush, reach: ReturnType<typeof course>, variant: number) {
  // A local sequence gives a repeatable dry brush texture, including in
  // contact sheets where every tile is stamped at a different coordinate.
  let grain = variant + 119
  const rnd = () => (grain = (grain * 16807) % 2147483647) / 2147483647
  const dot = (x: number, y: number, rx: number, ry: number, color: string, tilt = 0) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
    ctx.fill()
  }
  const mark = (x: number, y: number, u: number, v: number, color: string, width: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  const chalk = "#fff1bd"
  const sun = "#e8d099"
  const foam = "#ecffe5"
  const shade = "#2149519c"
  const stone = (x: number, y: number, r: number) => {
    dot(x - 0.008, y + 0.015, r * 1.35, r * 0.85, "#eafff0a8")
    dot(x + 0.006, y + 0.009, r * 1.23, r * 0.78, shade)
    dot(x, y, r, r * 0.75, "#938b73", -0.35)
    dot(x - 0.005, y - r * 0.33, r * 0.75, r * 0.46, chalk, -0.24)
  }
  const willow = (x: number, y: number, r: number) => {
    dot(x + r * 0.36, y + r * 0.49, r * 1.21, r * 1.07, "#203f3773", 0.5)
    dot(x, y, r, r, "#285648")
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        h = Math.sqrt(i / 17) * r * 0.85
      const u = x + Math.sin(a) * h,
        v = y + Math.cos(a) * h
      dot(u, v, 0.44 * r, 0.36 * r, v > y ? "#427056" : "#79984f", a)
      dot(u - 0.14 * r, v - 0.16 * r, 0.26 * r, 0.19 * r, v > y ? "#82a454" : "#c2cb70", a)
    }
  }
  // Build small clusters of broken-colour leaves over the margin. Vary
  // their scale, including two distinct stands at a spring and a pool.
  function copse(x: number, y: number, r: number) {
    const tones = ["#295566", "#316159", "#618757", "#a0b649", "#e2d652"]
    const shadow = ctx.createRadialGradient(
      x + r * 0.68,
      y + r * 0.73,
      0,
      x + r * 0.68,
      y + r * 0.73,
      r * 1.68,
    )
    shadow.addColorStop(0, "#253d69be")
    shadow.addColorStop(1, "#35396500")
    ctx.fillStyle = shadow
    ctx.fillRect(x - 2 * r, y - 2 * r, r * 5, r * 5)
    for (let i = 0; i < 116; i++) {
      const a = i * 2.4,
        h = r * Math.sqrt(rnd()) * (0.87 + 0.2 * Math.sin(5 * a))
      const dx = h * Math.cos(a),
        dy = h * Math.sin(a)
      const tone = Math.floor(2 - ((dx + dy) / r) * 1.28 + 1.35 * rnd())
      dot(
        x + dx,
        y + dy,
        r * (0.07 + rnd() * 0.23),
        r * (0.045 + rnd() * 0.096),
        tones[Math.max(0, Math.min(4, tone))],
        rnd() * 1.8 - 1.6,
      )
    }
  }
  for (const [x, y] of reach.bank) {
    dot(x, y, 0.048 + rnd() * 0.044, 0.041, "#3e736581", rnd() * 3)
    for (let i = 0; i < 18; i++)
      dot(
        x + (rnd() - 0.5) * 0.146,
        y + (rnd() - 0.5) * 0.155,
        0.011 + 0.015 * rnd(),
        0.006 + rnd() * 0.008,
        ["#254c60bc", "#afd55acc", "#f3e590a5", "#4576499c"][i % 4],
        rnd() * 3,
      )
  }
  for (const [i, [x, y]] of reach.bank.entries()) {
    if (i % 5 === 1) copse(x, y - 0.04, 0.042 + rnd() * 0.081)
  }
  for (const [x, y] of reach.glints) {
    dot(
      x - 0.008,
      y + (rnd() - 0.5) * 0.064,
      0.027,
      0.008,
      rnd() > 0.45 ? "#aefaea57" : "#145b793d",
      rnd() - 0.5,
    )
    dot(x, y, 0.011 + 0.035 * rnd(), 0.002 + 0.004 * rnd(), rnd() > 0.47 ? "#d1fff29c" : "#14789973", -0.1)
    dot(x + 0.031, y + 0.014, 0.013, 0.004, "#fcffdfa1")
  }

  for (const {
    center: [x, y],
    wide,
  } of reach.springs) {
    if (wide) {
      for (let j = 0; j < 20; j++) {
        const a = rnd() * Math.PI * 2
        dot(
          x + Math.cos(a) * rnd() * 0.113,
          y + Math.sin(a) * rnd() * 0.163,
          0.012 + rnd() * 0.023,
          0.005,
          j % 3 ? foam : "#228490ab",
        )
        const u = x + 0.073 + rnd() * 0.098,
          v = y + 0.034 + rnd() * 0.162
        mark(u, v, u - 0.018, v - 0.056 * rnd(), j % 2 ? "#aebb47" : "#52732f", 0.009)
      }
      copse(x - 0.064, y - 0.211, 0.138)
      copse(x + 0.116, y - 0.186, 0.09)
      stone(x + 0.105, y - 0.146, 0.043)
      stone(x + 0.067, y - 0.056, 0.019)
    } else {
      stone(x - 0.008, y + 0.054, 0.062)
      stone(x + 0.065, y + 0.104, 0.035)
      copse(x - 0.089, y - 0.084, 0.169)
      copse(x + 0.068, y - 0.15, 0.106)
      copse(x - 0.143, y + 0.045, 0.106)
    }
  }
  ctx.save()
  ctx.translate(...reach.pivot)
  ctx.rotate(reach.angle)
  switch (reach.detail) {
    case "gravel island":
      dot(0, 0, 0.147, 0.05, foam)
      dot(0, 0, 0.14, 0.044, sun)
      willow(-0.026, -0.003, 0.045)
      stone(0.08, 0.013, 0.023)
      break
    case "sandy cove":
      dot(0, 0.121, 0.169, 0.086, chalk, -0.1)
      dot(0.019, 0.136, 0.152, 0.083, sun, -0.1)
      for (let j = 0; j < 12; j++) stone(0.18 * rnd() - 0.06, 0.063 + 0.088 * rnd(), 0.008 + 0.01 * rnd())
      break
    case "stepping stones":
      for (let j = -3; j <= 3; j++) stone(j * 0.027, j * 0.036, 0.018 + 0.009 * rnd())
      break
    case "water lilies":
      for (let j = 0; j < 19; j++) {
        const x = (rnd() - 0.5) * 0.28,
          y = rnd() * 0.086 - 0.09
        dot(x, y, 0.018, 0.013, "#355c42")
        dot(x - 0.004, y - 0.004, 0.015, 0.01, "#acbd53")
        if (j % 4 === 0) dot(x, y, 0.009, 0.009, "#ffedd5")
      }
      break
    case "fallen alder":
      mark(-0.092, -0.182, 0.135, 0.041, shade, 0.036)
      mark(-0.09, -0.18, 0.13, 0.033, "#695340", 0.025)
      mark(-0.09, -0.185, 0.13, 0.026, sun, 0.009)
      mark(0.05, -0.045, 0.123, -0.058, "#725d3f", 0.017)
      willow(-0.11, -0.165, 0.064)
      break
    case "twin shoals":
      for (const sign of [-1, 1]) {
        dot(sign * 0.067, sign * 0.044, 0.102, 0.026, foam)
        dot(sign * 0.067, sign * 0.046, 0.095, 0.023, "#d4b670")
        dot(sign * 0.067, sign * 0.046, 0.072, 0.014, chalk)
      }
      break
    case "poplar stand":
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.086,
          y = -0.159 - j * j * 0.012 - rnd() * 0.04
        dot(x + 0.029, y + 0.037, 0.038, 0.093, shade, -0.42)
        dot(x, y, 0.047, 0.085, "#275846")
        dot(x - 0.009, y - 0.018, 0.032, 0.069, "#64903c")
        dot(x - 0.014, y - 0.037, 0.022, 0.038, "#b6c755")
        for (let i = 0; i < 12; i++)
          dot(
            x + 0.07 * (rnd() - 0.55),
            y + 0.14 * (rnd() - 0.52),
            0.012,
            0.016,
            i % 2 ? "#bfc65a99" : "#42764488",
            rnd() * Math.PI,
          )
      }
      break
    case "rapids":
      for (let j = 0; j < 16; j++) {
        const x = rnd() * 0.32 - 0.16,
          y = rnd() * 0.19 - 0.095
        dot(x + 0.031, y, 0.064, 0.013, "#e6fff6bc", 0.15)
        stone(x, y, 0.014 + 0.018 * rnd())
      }
      break
    case "willow":
      willow(0.024, 0.158, 0.118)
      willow(-0.118, 0.127, 0.053)
      break
    case "reed beds":
      for (let j = 0; j < 50; j++) {
        const x = rnd() * 0.29 - 0.145,
          y = (j % 3 ? 1 : -1) * (0.055 + rnd() * 0.105)
        mark(x, y, x - 0.035 * rnd(), y - 0.07 * rnd(), ["#476c43", "#8ea649", "#e4d669"][j % 3], 0.011)
      }
      break
    case "old landing":
      mark(0.009, 0.17, 0.009, -0.018, shade, 0.095)
      for (let j = 0; j < 7; j++)
        mark(-0.04, 0.16 - 0.025 * j, 0.04, 0.16 - 0.025 * j, j % 2 ? "#ad7956" : "#edc083", 0.021)
      for (const x of [-0.045, 0.045]) dot(x, 0, 0.014, 0.014, "#544536")
      break
    case "limestone bluff":
      stone(0.078, -0.139, 0.093)
      stone(-0.059, -0.111, 0.068)
      stone(-0.121, -0.074, 0.039)
      stone(0.017, -0.052, 0.029)
      break
  }
  ctx.restore()
}

export function paintWater(ctx: Brush, cells: readonly PaintedCell[], surface?: MapImage): void {
  const tiles = new Map(cells.map((h) => [h.q + "," + h.r, h.tileId]))
  const streams = cells
    .filter((h) => h.tileId === river)
    .map((h) => ({
      ...course(
        h,
        directions.map(([x, y]) => tiles.get(h.q + x + "," + (h.r + y))),
      ),
      variant: h.variant,
    }))
  if (!streams.length) return
  const bed = new Path2D()
  for (const reach of streams) bed.addPath(reach.path)
  const shore = new Path2D(bed)
  for (const s of streams) shore.addPath(s.shore)
  ctx.save()
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  // From riparian vegetation through sand into the cool deeper current.
  const wash = (width: number, color: string | CanvasPattern, dy = 0) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.translate(0, dy)
    ctx.stroke(width > 0.1 ? shore : bed)
    ctx.translate(0, -dy)
  }
  wash(0.62, "#33666c0b")
  wash(0.55, "#46875613")
  wash(0.46, "#34865824")
  wash(0.368, "#58945e6d")
  wash(0.321, "#3e635896")
  wash(0.296, "#6e8d5d")
  wash(0.269, "#dcd392")
  wash(0.241, "#417e89")
  const reflections = surface && ctx.createPattern(surface, "repeat")
  if (reflections && surface) {
    // Reflected light is anchored in world coordinates. Stroke the entire
    // river together, including forks, with the same piece of water.
    reflections.setTransform(new DOMMatrix().translate(-1, -1).scale(6 / surface.width))
    wash(0.218, reflections, 0.004)
  } else {
    wash(0.218, "#64acc9")
  }
  wash(0.134, "#84d7ed53", 0.019)
  wash(0.072, "#22488637", -0.058)
  for (const s of streams) decorate(ctx, s, s.variant)
  ctx.restore()
}
