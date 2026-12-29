/// <reference lib="webworker" />
import { paintingLayer } from "../design/geometry"
import { center } from "./projection"
import { surveyInk } from "./geography"
import { paintLandscape, pixelsPerStep as pitch, worldHeight, worldWidth } from "./landscape"
import type { PaintOrder, WorldSheet } from "./landscape-background"

function paint({ cells, road, paths, pitch: metres, images, mist }: PaintOrder): WorldSheet {
  const width = worldWidth * pitch,
    height = worldHeight * pitch
  const ctx = paintingLayer(width, height)
  ctx.setTransform(pitch, 0, 0, pitch, width / 2, height / 2)
  const studio = cells.find((h) => h.tileId === "tile.base_core")
  if (!studio) throw new Error("Studio Echo is missing")
  let approach: WorldSheet["approach"] | undefined
  let fog: ImageData | undefined
  paintLandscape(
    ctx,
    cells,
    images,
    road,
    { paths, pitch: metres, ink: surveyInk(paths) },
    undefined,
    undefined,
    () => {
      // Leave one full pixel around the crop for the fractional source
      // coordinates in takeImpression. The Studio itself is painted later.
      const [u, v] = center(studio.q, studio.r, pitch)
      const half = Math.ceil(pitch / Math.sqrt(3))
      const x = Math.floor(width / 2 + u - pitch / 2) - 1,
        y = Math.floor(height / 2 + v - half) - 1
      approach = { x, y, patch: ctx.getImageData(x, y, pitch + 3, 2 * half + 3) }
      if (mist) {
        const [w, h] = mist
        const small = paintingLayer(w, h)
        small.imageSmoothingQuality = "high"
        small.drawImage(ctx.canvas, 0, 0, w, h)
        fog = small.getImageData(0, 0, w, h)
      }
    },
  )
  if (!approach) throw new Error("Studio approach is missing")
  return { approach, pixels: ctx.getImageData(0, 0, width, height), fog }
}

self.addEventListener("message", (event: MessageEvent<PaintOrder>) => {
  try {
    const sheet = paint(event.data)
    // Transferring two canvas bitmaps can yield a solid black second image
    // in WebKit. Transfer the underlying byte buffers as a single message.
    const buffers = [sheet.pixels.data.buffer, sheet.approach.patch.data.buffer]
    if (sheet.fog) buffers.push(sheet.fog.data.buffer)
    postMessage(sheet, buffers)
  } catch {
    postMessage(null)
  }
})
