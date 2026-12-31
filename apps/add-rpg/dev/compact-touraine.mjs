// Keep the distributed ODbL data a standard gzipped JSON document with
// usable SVG paths. The original source file is also the dev-mode fallback.
import { readFileSync } from "node:fs"
import { resolve, dirname } from "node:path"
import { gunzipSync, gzipSync } from "node:zlib"

export function relativePath(d) {
  let prevX = 0,
    prevY = 0,
    first = false,
    consumed = 0
  const path = d.replace(/([ M])(-?\d+),(-?\d+)(Z?)/g, (pair, op, x, y, close) => {
    consumed += pair.length
    const absolute = op === "M"
    const prefix = first ? "l" : " "
    const dx = Number(x) - prevX,
      dy = Number(y) - prevY
    first = absolute
    prevX = Number(x)
    prevY = Number(y)
    return absolute ? pair : prefix + dx + " " + dy + close
  })
  if (consumed !== d.length) throw Error("Unknown Touraine SVG command. Update the path codec first.")
  return path
}

export function compact(raw) {
  const territory = JSON.parse(gunzipSync(raw))
  for (const [k, d] of Object.entries(territory.paths)) territory.paths[k] = relativePath(d)
  return gzipSync(JSON.stringify(territory), { level: 9 })
}

export function compactTouraine() {
  const original = 'new URL("./touraine.geo.gz", import.meta.url).href'
  return {
    name: "aedventure-compact-touraine",
    apply: "build",
    enforce: "pre",
    transform(source, id) {
      if (!id.replaceAll("\\", "/").endsWith("/campaign/terrain/geography.ts")) return
      if (!source.includes(original)) this.error("Missing Touraine import in geography.ts")
      const filename = resolve(dirname(id), "touraine.geo.gz")
      this.addWatchFile(filename)
      const ref = this.emitFile({
        type: "asset",
        name: "touraine.geo.gz",
        source: compact(readFileSync(filename)),
      })
      return { code: source.replace(original, "import.meta.ROLLUP_FILE_URL_" + ref), map: null }
    },
  }
}
