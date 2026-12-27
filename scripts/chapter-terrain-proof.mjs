import { build } from "vite"
import { chromium, webkit } from "playwright"
import { writeFile } from "node:fs/promises"

// Use the actual painter without adding a gallery, debug route or atlas
// downloads to the shipped game. No live server or save file required.
const bundle = await build({
  configFile: false,
  logLevel: "error",
  build: { write: false, lib: { entry: "scripts/terrain-proof.ts", name: "Terrain", formats: ["iife"] } },
})
const browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle[0].output[0].code })
  const { png, ...summary } = await page.evaluate(() => Terrain.proof())
  const output = process.env.TERRAIN_PROOF
  if (output) await writeFile(output, Buffer.from(png.split(",")[1], "base64"))
  console.log(summary)
} finally {
  await browser.close()
}
