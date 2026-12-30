import { paintSurface } from "../design/geometry"
import * as UI from "../design/elements"
import * as geometry from "../design/geometry"
import { createEffect, createMemo } from "solid-js"
import { pixelsPerStep as pitch } from "./landscape"
import type { Point } from "../vision"

// Just one 3 km crop. A higher camera zoom must never require a larger
// offscreen world or a readback of its pixels.
const height = Math.ceil(pitch / Math.sqrt(3)) * 2
function surface(w: number, h: number) {
  const page = paintSurface()
  page.width = w
  page.height = h
  return page
}

export function takeImpression(world: HTMLCanvasElement, [x, y]: Point) {
  const tile = surface(pitch, height)
  const left = world.width / 2 + x * pitch - pitch / 2
  const top = world.height / 2 + y * pitch - height / 2
  tile.getContext("2d")?.drawImage(world, left, top, pitch, height, 0, 0, pitch, height)
  return tile
}

// An uneven soft edge in the direction of travel. Paint it once and slide
// the same little wash across every hex, including diagonals and returns.
function makeWash() {
  const brush = surface(144, 72)
  const ctx = brush.getContext("2d")!
  const rgba = ctx.createImageData(brush.width, brush.height)
  for (let y = 0; y < brush.height; y++) {
    const edge = 72 + 1.65 * Math.sin(y * 0.31) + 1.1 * Math.cos(y * 0.53) + 0.42 * Math.sin(y * 2)
    for (let x = 0; x < brush.width; x++) {
      const t = Math.max(0, Math.min(1, 0.5 + (edge - x) / 17))
      rgba.data[4 * (y * brush.width + x) + 3] = 255 * t * t * (3 - 2 * t)
    }
  }
  ctx.putImageData(rgba, 0, 0)
  return brush
}
let brush: HTMLCanvasElement | undefined

export type Passage = { from: number; to: number; fraction: number }
export function ArrivalLight(p: {
  leg: Passage
  impression: (i: number) => HTMLCanvasElement
  xy: (i: number) => Point
  project: (i: number) => Point
  pixels: number
}) {
  let canvas!: HTMLCanvasElement
  const end = createMemo(() => p.leg.to)
  // Do not subscribe the crop to the changing frame fraction.
  const image = createMemo(() => p.impression(end()))
  const position = () => {
    const [x, y] = p.project(end())
    return "translate(" + x + "px," + y + "px) scale(" + p.pixels / pitch + ") translate(-50%, -50%)"
  }
  createEffect(() => {
    const { from, to, fraction } = p.leg
    const [x, y] = p.xy(from),
      [u, v] = p.xy(to)
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const mask = (brush ??= makeWash())
    ctx.save()
    ctx.globalCompositeOperation = "copy"
    ctx.drawImage(image(), 0, 0)
    ctx.globalCompositeOperation = "destination-in"
    ctx.translate(pitch / 2, height / 2)
    ctx.rotate(Math.atan2(v - y, u - x))
    // At halfway the leading edge goes through the centre. The shared
    // side is -0.5 and the far side is +0.5 in the rotated coordinate.
    const edge = (fraction - 0.5) * 1.4
    ctx.drawImage(mask, (edge - 1.5) * pitch, -0.75 * pitch, 3 * pitch, 1.5 * pitch)
    ctx.restore()
  })
  return (
    <UI.Canvas
      aria-hidden="true"
      ref={canvas}
      class="arrival-light"
      data-entering={end()}
      data-from={p.leg.from}
      width={pitch}
      height={height}
      style={geometry.painting(position())}
    />
  )
}
