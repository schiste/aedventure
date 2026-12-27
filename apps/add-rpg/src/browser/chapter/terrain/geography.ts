// Positions use metres, east and south of the axial origin. The local
// surveys describe physical land cover. They never decide route legality.
export type Area = [water: number, woods: number, settlement: number, vines: number, fields: number]
export type Section = [col: number, row: number, metres2: number, ...cover: Area]
export type Survey = { area: Area; nearest: number; marks: number[]; sections: Section[] }
export type Commune = {
  name: string
  lat: number
  lon: number
  x: number
  y: number
  osm: number
  qid: string
  insee: string
}
export type Landmark = [x: number, y: number, name: string, kind: string, source: string]
export type Layer =
  | "water"
  | "woods"
  | "residential"
  | "vineyards"
  | "roads"
  | "rivers"
  | "streams"
  | "farms"
  | "lanes"
export interface Atlas {
  pitch: number
  local: number
  origin: [number, number]
  terrain: Record<string, Survey>
  places: Commune[]
  landmarks: Landmark[]
  paths: Record<Layer, string>
  ink: Record<Layer, Path2D>
}

export const atlasURL = new URL("./touraine.geo.gz", import.meta.url).href
export const osmCredit = "https://www.openstreetmap.org/copyright"
export const key = (q: number, r: number) => q + "," + r
export const areaOf = (pitch: number) => (Math.sqrt(3) * pitch * pitch) / 2
export function percent(area: number, total: number, fr: boolean) {
  if (area > 0 && area / total < 0.001) return "<0.1%".replace(".", fr ? "," : ".")
  return ((area * 100) / total).toLocaleString(fr ? "fr-FR" : "en-US", { maximumFractionDigits: 1 }) + "%"
}

// This package still targets the DOM types from TypeScript 4.x.
declare const DecompressionStream: new (format: "gzip") => TransformStream<Uint8Array, Uint8Array>
let cached: Promise<Atlas> | undefined
export function readAtlas() {
  // All source queries run at build time. Browsers only read this local
  // snapshot. Some hosts apply HTTP content decoding to .gz files.
  return (cached ??= download().catch((e) => {
    cached = undefined
    throw e
  }))
}
async function download(): Promise<Atlas> {
  const response = await fetch(atlasURL)
  if (!response.ok) throw Error("Touraine data unavailable")
  const data = await response.arrayBuffer()
  const file = new Blob([data])
  const content =
    new Uint8Array(data)[0] === 31
      ? new Response(file.stream().pipeThrough(new DecompressionStream("gzip")))
      : new Response(file)
  const atlas: Atlas = await content.json()
  if (atlas.pitch !== 3000 || atlas.local * 6 !== atlas.pitch || Object.keys(atlas.terrain).length !== 127)
    throw Error("Incompatible landscape")
  atlas.ink = Object.fromEntries(
    Object.entries(atlas.paths).map(([layer, path]) => [layer, new Path2D(path)]),
  ) as Atlas["ink"]
  return atlas
}

// The six centre cells straddle the axis. Boundary cells are clipped by the parent.
export function sectionOffset([col, row]: Section, pitch: number): [number, number] {
  return [(col + (row % 2 ? 0 : 0.5)) * pitch, (row * Math.sqrt(3) * pitch) / 2]
}
