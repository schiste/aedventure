import type { Atlas } from "./geography"
import { paintLandscape, plates, pixelsPerStep, worldWidth, worldHeight } from "./landscape"
import { roadArcs } from "./roads"
import { center } from "./projection"
import type { PaintedCell } from "./variants"

export type PaintOrder = {
  cells: readonly PaintedCell[]
  road: [number, number][][]
  pitch: number
  paths: Atlas["paths"]
  images: Map<string, ImageBitmap>
  mist?: [number, number]
}
export type WorldSheet = {
  pixels: ImageData
  fog?: ImageData
  approach: { x: number; y: number; patch: ImageData }
}

// This short-lived worker paints only the static plate. It receives no
// save, sight data or game commands. Keep the simulation worker separate.
function prepare(order: Omit<PaintOrder, "images">, plates: Map<string, HTMLImageElement>) {
  return new Promise<WorldSheet>((resolve, reject) => {
    const painter = new Worker(new URL("./landscape.worker.ts", import.meta.url), { type: "module" })
    const timer = setTimeout(() => fail(), 10000)
    const images = new Map<string, ImageBitmap>()
    let closed = false
    function close() {
      closed = true
      clearTimeout(timer)
      painter.terminate()
      for (const image of images.values()) image.close()
    }
    function fail() {
      if (closed) return
      close()
      reject(new Error("Cannot paint offscreen"))
    }
    painter.onerror = (e) => {
      e.preventDefault()
      fail()
    }
    painter.onmessageerror = fail
    painter.onmessage = (event: MessageEvent<WorldSheet | null>) => {
      if (!event.data) return fail()
      close()
      resolve(event.data)
    }
    // Transfer copies so the original images remain usable during zoom
    // and after recovery from a missing worker or unsupported browser API.
    void Promise.all(
      [...plates].map(async ([url, sheet]) => {
        const image = await createImageBitmap(sheet)
        if (closed) image.close()
        else images.set(url, image)
      }),
    )
      .then(() => {
        if (!closed) painter.postMessage({ ...order, images }, [...images.values()])
      })
      .catch(fail)
  })
}

export async function compose(
  canvas: HTMLCanvasElement,
  cells: readonly PaintedCell[],
  road: readonly number[],
  source?: Promise<Atlas | undefined>,
  beforeSites?: () => void,
  mist?: HTMLCanvasElement,
) {
  const [images, atlas] = await Promise.all([plates(cells), source])
  if (!canvas.isConnected) return
  // Use exactly the player's measured lane. Transferring those arcs keeps
  // the complete road database and runtime client out of the paint worker.
  const path = roadArcs(
    road.map((i) => center(cells[i].q, cells[i].r)),
    1,
  )
  const sheet =
    atlas && typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap === "function"
      ? await prepare(
          {
            cells,
            road: path,
            pitch: atlas.pitch,
            paths: atlas.paths,
            mist: mist && [mist.width, mist.height],
          },
          images,
        ).catch(() => undefined)
      : undefined
  if (!canvas.isConnected) return
  canvas.width = worldWidth * pixelsPerStep
  canvas.height = worldHeight * pixelsPerStep
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Missing terrain canvas")
  const fog = mist?.getContext("2d")
  if (sheet) {
    const { x, y, patch } = sheet.approach
    ctx.putImageData(patch, x, y)
    beforeSites?.()
    if (fog && sheet.fog) fog.putImageData(sheet.fog, 0, 0)
    ctx.putImageData(sheet.pixels, 0, 0)
    canvas.dataset.paint = "worker"
  } else {
    ctx.setTransform(pixelsPerStep, 0, 0, pixelsPerStep, canvas.width / 2, canvas.height / 2)
    paintLandscape(ctx, cells, images, path, atlas, undefined, undefined, () => {
      beforeSites?.()
      // Take the mist before either site is stamped, just like the worker.
      if (mist && fog) {
        fog.imageSmoothingQuality = "high"
        fog.drawImage(canvas, 0, 0, mist.width, mist.height)
      }
    })
    canvas.dataset.paint = "foreground"
  }
  canvas.dataset.ready = "true"
  return atlas
}
