import * as UI from "../design/elements"
import * as geometry from "../design/geometry"
import { createEffect, onCleanup } from "solid-js"
import { areaOf, key, sectionOffset, type Atlas } from "./geography"
import { paintLandscape, plates } from "./landscape"
import { corners } from "../world-hex"
import type { PaintedCell } from "./variants"

const pitch = 20
// Draw and hit-test the exact clipped cells in the survey. The compiler
// checks that every parent has the same layout as the reference at Studio.
export function sectionLayout(a: Atlas) {
  const step = (pitch * a.local) / a.pitch
  const offsets = a.terrain["0,3"].sections.map((s) => sectionOffset(s, step))
  return {
    offsets,
    grid: offsets
      .map(
        ([x, y]) =>
          "M" +
          corners(step)
            .map(([u, v]) => [x + u, y + v])
            .join(" ") +
          "Z",
      )
      .join(""),
    nearest: (x: number, y: number) => {
      let best = 0,
        dist = Infinity
      offsets.forEach(([u, v], i) => {
        const d = (u - x) ** 2 + (v - y) ** 2
        if (d < dist) {
          best = i
          dist = d
        }
      })
      return best
    },
  }
}
export function canExplore(a: Atlas | undefined, h: PaintedCell, site: number) {
  const s = a?.terrain[key(h.q, h.r)]
  return (
    !!a &&
    !!s &&
    (site >= 0 ||
      h.tileId === "tile.river_shallows" ||
      s.area[0] >= 0.03 * areaOf(a.pitch) ||
      s.sections.some((t) => t[3] * 2 >= t[2]))
  )
}

type Camera = { x: number; y: number; px: number }
// Keep only a padded window of fine art, scaled and panned by the exact
// same camera as the original. During pinch the browser moves the texture.
// Street and field geometry is repainted only when the view settles.
export function FineGround(p: {
  camera: Camera
  frame: { x: number; y: number; w: number; h: number }
  atlas: Atlas
  cells: PaintedCell[]
}) {
  let canvas!: HTMLCanvasElement
  let cache: { x: number; y: number; resolution: number; px: number } | undefined
  createEffect(() => {
    const { x, y, px } = p.camera
    const f = p.frame
    const left = x / pitch - f.x / px,
      top = y / pitch - f.y / px
    const opacity = Math.max(0, Math.min(1, (px - 135) / 95))
    if (!opacity) {
      geometry.zoom(canvas, 0)
      return
    }
    const align = () => {
      if (!cache) return
      geometry.zoom(canvas, opacity, (cache.x - left) * px, (cache.y - top) * px, px / cache.resolution)
    }
    align()
    if (
      cache &&
      px / cache.px >= 0.81 &&
      px / cache.px <= 1.28 &&
      left > cache.x &&
      top > cache.y &&
      left + f.w / px < cache.x + canvas.width / cache.resolution &&
      top + f.h / px < cache.y + canvas.height / cache.resolution
    )
      return
    let stale = false
    // Let a continuous wheel or pinch finish before scheduling the native
    // resolution pass. Keep the aligned previous frame during the gesture.
    const pending = setTimeout(async () => {
      const images = await plates(p.cells)
      if (stale || !canvas.isConnected) return
      const w = f.w * 1.35,
        h = f.h * 1.35
      const density = Math.min(1.7, Math.sqrt(1900000 / (w * h)))
      const resolution = px * density
      const u = left - (w - f.w) / (2 * px),
        v = top - (h - f.h) / (2 * px)
      canvas.width = Math.ceil(w * density)
      canvas.height = Math.ceil(h * density)
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.setTransform(resolution, 0, 0, resolution, -u * resolution, -v * resolution)
      paintLandscape(ctx, p.cells, images, [], p.atlas, undefined, {
        left: u,
        top: v,
        right: u + w / px,
        bottom: v + h / px,
      })
      cache = { x: u, y: v, resolution, px }
      canvas.dataset.fineReady = "true"
      align()
    }, 180)
    onCleanup(() => {
      stale = true
      clearTimeout(pending)
    })
  })
  return <UI.Canvas aria-hidden="true" data-fine-art="" ref={canvas} />
}
