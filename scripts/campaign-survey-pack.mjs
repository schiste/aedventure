import { strict as assert } from "node:assert"
import { readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { gunzipSync } from "node:zlib"
import ts from "typescript"
import { compact, relativePath } from "../apps/add-rpg/dev/compact-touraine.mjs"

const src = (file) =>
  readFileSync(new URL("../apps/add-rpg/src/browser/campaign/terrain/" + file, import.meta.url))
const module = ts.transpileModule(
  src("geography.ts")
    .toString()
    .replaceAll("import.meta.url", JSON.stringify(import.meta.url)),
  {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  },
).outputText
const { absolutePath } = await import("data:text/javascript;base64," + Buffer.from(module).toString("base64"))
const raw = src("touraine.geo.gz")
const packed = compact(raw)
const atlas = JSON.parse(gunzipSync(packed))
let points = 0
const now = performance.now()
for (const [k, d] of Object.entries(atlas.paths)) {
  atlas.paths[k] = absolutePath(d)
}
const ms = performance.now() - now
for (const d of Object.values(atlas.paths)) points += d.split(",").length - 1
assert.deepEqual(atlas, JSON.parse(gunzipSync(raw)))
assert(packed.length < raw.length * 0.7)
for (const example of ["", "M0,0", "M0,0 0,0 -1,2ZM5,-6 1,-3Z", "M-1250,-1 0,-1M4,1 9,1"]) {
  assert.equal(absolutePath(example), example)
  assert.equal(absolutePath(relativePath(example)), example)
}
assert.throws(() => relativePath("M1,2Q3,4 5,6"))
assert.throws(() => absolutePath("M1,2l0 "))
if (process.env.CAMPAIGN_BUILD) {
  const dir = resolve(process.env.CAMPAIGN_BUILD, "assets")
  const files = readdirSync(dir).filter((f) => /^touraine\.geo-.*\.gz$/.test(f))
  assert.equal(files.length, 1, "emit just one survey")
  assert(readFileSync(resolve(dir, files[0])).equals(packed))
}
console.log("Restored every point and label", {
  points,
  original: raw.length,
  packed: packed.length,
  decode_ms: ms.toFixed(1),
})
