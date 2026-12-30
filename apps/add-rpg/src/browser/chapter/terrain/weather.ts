import { paintSurface } from "../design/geometry"
import { createEffect, on } from "solid-js"
import { preferences } from "../preferences"
import type { Atlas } from "./geography"
import { center } from "../world-hex"
import { grain, type PaintedCell } from "./variants"

type Point = [number, number]
type Mark = {
  x: number
  y: number
  kind: "leaf" | "grass" | "ripple" | "current"
  phase: number
  dx: number
  dy: number
}
type Camera = { x: number; y: number; px: number }
type Brush = CanvasRenderingContext2D
type Scene = { marks: Mark[]; hearths: () => Point[]; view: (w: number, h: number) => Camera }

// Keep the original indices. The low-zoom thinning pattern must not jump
// as a gust crosses the edge of a moving viewport.
function markWindow(marks: Mark[]) {
  const visible: number[] = []
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  return (x: number, y: number, u: number, v: number) => {
    if (x >= left && y >= top && u <= right && v <= bottom) return visible
    const pad = 0.45
    left = x - pad
    top = y - pad
    right = u + pad
    bottom = v + pad
    visible.length = 0
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i]
      if (m.x >= left && m.x <= right && m.y >= top && m.y <= bottom) visible.push(i)
    }
    return visible
  }
}

// Each glint follows a short section of the recorded downstream polyline.
// It fades into the next stroke without jumping back up the river.
function current(marks: Mark[], a: Point, b: Point, spacing: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / spacing))
  const dx = (b[0] - a[0]) / n,
    dy = (b[1] - a[1]) / n
  for (let i = 0; i < n; i++)
    marks.push({
      x: a[0] + i * dx,
      y: a[1] + i * dy,
      kind: "current",
      phase: grain(marks.length, i, 44),
      dx,
      dy,
    })
}

const surveys = new WeakMap<Atlas, Mark[]>()
export function surveyMarks(atlas: Atlas, cells: PaintedCell[]) {
  const cached = surveys.get(atlas)
  if (cached) return cached
  // Classify once, far below painting resolution. No per-frame terrain
  // reads, canvas filters or changes to the immutable field illustration.
  const mask = paintSurface()
  const step = 48
  const side = (mask.width = mask.height = 14 * step)
  const g = mask.getContext("2d", { willReadFrequently: true })!
  g.setTransform(step / atlas.pitch, 0, 0, step / atlas.pitch, side / 2, side / 2)
  for (const [layer, color] of [
    ["residential", "#00f"],
    ["woods", "#0f0"],
    ["water", "#f00"],
  ] as const) {
    g.fillStyle = color
    g.fill(atlas.ink[layer], "evenodd")
  }
  const pixels = g.getImageData(0, 0, side, side).data
  const marks: Mark[] = []
  for (const { q, r } of cells) {
    const [u, v] = center(q, r)
    for (let i = 0; i < 120; i++) {
      const x = u + grain(q, r, i + 1) - 0.5,
        y = v + (grain(r, q, 200 + i) - 0.5) * 1.1547
      if (Math.abs(x - u) + Math.sqrt(3) * Math.abs(y - v) > 1) continue
      const k = 4 * (Math.floor(y * step + side / 2) * side + Math.floor(x * step + side / 2))
      const kind = pixels[k] > 150 ? "ripple" : pixels[k + 1] > 150 ? "leaf" : "grass"
      if (kind === "grass" && pixels[k + 2] > 100) continue
      marks.push({ x, y, kind, phase: grain(i, q, 353 + r), dx: 0, dy: 0 })
    }
  }
  for (const line of [atlas.paths.rivers, atlas.paths.streams]) {
    for (const segment of line.split("M")) {
      if (!segment) continue
      let prev: Point | undefined
      for (const token of segment.split(" ")) {
        const [x, y] = token.split(",").map(Number)
        const next: Point = [x / atlas.pitch, y / atlas.pitch]
        if (prev) current(marks, prev, next, 0.12)
        prev = next
      }
    }
  }
  surveys.set(atlas, marks)
  return marks
}

function cloud() {
  const c = paintSurface()
  c.width = 240
  c.height = 126
  const g = c.getContext("2d")!
  for (let i = 0; i < 13; i++) {
    const x = 53 + grain(i, 17, 88) * 134,
      y = 44 + grain(i, 1, 6) * 38
    const radius = 25 + grain(i, 6, 40) * 23
    const tint = g.createRadialGradient(x, y, 0, x, y, radius)
    tint.addColorStop(0, "#263854a8")
    tint.addColorStop(0.51, "#353c6e70")
    tint.addColorStop(1, "#353c6e00")
    g.fillStyle = tint
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  return c
}

function smoke(ctx: Brush, x: number, y: number, unit: number, t: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(unit, unit)
  for (let i = 0; i < 13; i++) {
    const a = (t * 0.137 + i / 13) % 1
    const side = a * (0.13 + 0.05 * Math.sin(t * 1.1 - 9 * a)) + 0.26 * a * a
    ctx.globalAlpha = 0.42 * Math.sin(Math.PI * a) * (1 - a)
    ctx.fillStyle = i % 3 ? "#fffae5" : "#a8b2c7"
    ctx.beginPath()
    ctx.ellipse(side, -0.75 * a, 0.022 + 0.096 * a, 0.06 + a * 0.058, 0.47, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function draw(
  ctx: Brush,
  shade: HTMLCanvasElement,
  scene: Scene,
  visibleMarks: ReturnType<typeof markWindow>,
  view: Camera,
  t: number,
  w: number,
  h: number,
) {
  const { x: ox, y: oy, px } = view
  ctx.clearRect(0, 0, w, h)
  const unit = Math.max(0.55, Math.min(1.9, px / 71))
  const skip = px < 50 ? 9 : px < 100 ? 4 : 1
  const minX = (-10 - ox) / px,
    minY = (-10 - oy) / px,
    maxX = (w + 10 - ox) / px,
    maxY = (h + 10 - oy) / px
  // Both the grasses and leaves respond to one
  // travelling gust. Only a few short brush marks catch the light at once.
  const indices = visibleMarks(minX - 0.12, minY - 0.12, maxX + 0.12, maxY + 0.12)
  for (const i of indices) {
    const m = scene.marks[i]
    if (m.x < minX - 0.12 || m.x > maxX + 0.12 || m.y < minY - 0.12 || m.y > maxY + 0.12) continue
    const x = ox + m.x * px,
      y = oy + m.y * px
    if (m.kind === "current" || m.kind === "ripple") {
      if (m.kind === "current" && Math.hypot(m.dx, m.dy) * px < 1.6) continue
      const a = (t * 0.28 + m.phase) % 1
      const u = x + (m.kind === "current" ? m.dx * px * a : unit * 6 * (a - 0.5)),
        v = y + m.dy * px * a
      ctx.globalAlpha = Math.sin(Math.PI * a) ** 2 * (m.kind === "current" ? 0.52 : 0.7)
      ctx.fillStyle = "#fffee6"
      if (m.kind === "current") {
        ctx.beginPath()
        ctx.moveTo(u, v)
        ctx.lineTo(u + m.dx * px * 0.18, v + m.dy * px * 0.18)
        ctx.strokeStyle = "#fff6ca"
        ctx.lineWidth = Math.min(1.3, unit)
        ctx.stroke()
      } else ctx.fillRect(u - 1, v, 5 * unit, 1.2 * unit)
      continue
    }
    if (i % skip) continue
    const leaf = m.kind === "leaf"
    const wave = 2.04 * t - 3.7 * m.x - 2.8 * m.y + Math.sin(m.y * 6 + t * 0.47)
    const gust = Math.sin(wave) + 0.42 * Math.sin(0.82 * t - m.x * 2.7)
    const light = Math.max(0, 0.35 + 0.57 * gust)
    if (light < 0.07) continue
    const sway = unit * (1.3 + 0.95 * gust + 0.55 * Math.sin(wave * 2 + m.phase * 5))
    ctx.globalAlpha = Math.min(1, (leaf ? 0.49 : 0.43) * light)
    ctx.fillStyle = leaf ? "#d6e594" : m.phase < 0.5 ? "#fff0ae" : "#fff7d1"
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + sway * (leaf ? 1 : 1.9), y - unit * (leaf ? 2 : 3))
    ctx.lineTo(x + sway * 1.9 + unit, y - unit * 1.3)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(x + unit + sway, y + 1, unit * 2, unit)
  }
  const span = Math.min(560, Math.max(180, px * 3.4))
  ctx.globalAlpha = 0.145
  for (let j = Math.floor(-oy / span) - 1; j <= Math.ceil((h - oy) / span) + 1; j++) {
    const y = oy + span * (j + 0.89 + Math.sin(j * 55) * 0.32)
    for (let n = -2; n <= Math.ceil(w / span); n++) {
      const x = n * span + ((((ox + t * 5 + j * span * 0.42) % span) + span) % span)
      if (x + span * 1.74 > 0 && x < w) ctx.drawImage(shade, x, y - span, span * 1.74, span * 0.98)
    }
  }
  ctx.globalAlpha = 1
  for (const [x, y] of scene.hearths()) smoke(ctx, ox + x * px, oy + y * px, Math.min(px, 116), t)
}

export function animate(canvas: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext("2d")!
  const shade = cloud()
  const visibleMarks = markWindow(scene.marks)
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let elapsed = 0,
    last = 0,
    request = 0,
    paused = false,
    visible = false,
    w = 0,
    h = 0
  let interval = 1000 / 24
  let pendingPaint = false
  let composite = 0
  function frame(now: number) {
    request = requestAnimationFrame(frame)
    // Rasterization and composition may run after draw() has returned.
    // If even the first browser frame following a weather change takes
    // over 70 ms, leave a small quiet window for input before painting
    // again. Ordinary 60/120 Hz devices keep the same 24 Hz ceiling.
    if (pendingPaint) {
      composite = 0.6 * composite + 0.4 * Math.min(now - last, 300)
      pendingPaint = false
    }
    const budget = composite > 70 ? Math.min(350, composite + 80) : interval
    if (last && now - last < budget - 1) return
    if (last) elapsed += Math.min(0.1, (now - last) / 1000)
    last = now
    pendingPaint = true
    const start = performance.now()
    draw(ctx, shade, scene, visibleMarks, scene.view(w, h), elapsed, w, h)
    const cost = performance.now() - start
    interval = cost > 8 ? 1000 / 15 : Math.max(1000 / 24, interval - 1)
  }
  function update() {
    cancelAnimationFrame(request)
    last = 0
    pendingPaint = false
    composite = 0
    const state =
      reduced.matches || preferences().reducedMotion
        ? "reduced"
        : paused || !visible || document.hidden || !w || !h
          ? "paused"
          : "running"
    canvas.dataset.state = state
    if (state === "running") request = requestAnimationFrame(frame)
    else if (state === "reduced") ctx.clearRect(0, 0, w, h)
  }
  const resize = new ResizeObserver(([entry]) => {
    w = entry.contentRect.width
    h = entry.contentRect.height
    const resolution = Math.min(devicePixelRatio, 1.5, Math.sqrt(640000 / (w * h || 1)))
    canvas.width = Math.floor(w * resolution)
    canvas.height = Math.floor(h * resolution)
    ctx.setTransform(resolution, 0, 0, resolution, 0, 0)
    update()
  })
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  })
  createEffect(on(() => preferences().reducedMotion, update))
  observer.observe(canvas)
  resize.observe(canvas)
  document.addEventListener("visibilitychange", update)
  reduced.addEventListener("change", update)
  return {
    pause(value: boolean) {
      paused = value
      update()
    },
    dispose() {
      observer.disconnect()
      resize.disconnect()
      cancelAnimationFrame(request)
      document.removeEventListener("visibilitychange", update)
      reduced.removeEventListener("change", update)
    },
  }
}
