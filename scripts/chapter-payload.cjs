// A cold open of a built chapter. Attribute transfers to the earliest point
// we actually request each URL. Counts are compressed-size estimates, not
// a remote TTFB or the bytes paid by a specific cellular carrier.
const fs = require("node:fs")
const path = require("node:path")
const zlib = require("node:zlib")
const assert = require("node:assert/strict")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { walkToStudio } = require("./chapter-open.cjs")
async function run() {
  const directory = process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app")
  const { server, url } = await startStaticAppServer({ directory, basePath: "/app" })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({
      viewport: { width: 375, height: 667 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: "fr",
    })
    const urls = new Set(),
      problems = []
    let total = 0
    page.on("pageerror", (e) => problems.push(e.message))
    page.on("request", (r) => {
      const loc = new URL(r.url())
      if (loc.protocol === "data:" || loc.protocol === "blob:") return
      if (!loc.pathname.startsWith("/app/")) return
      urls.add(loc.pathname.slice(5) || "index.html")
    })
    page.on("response", (r) => {
      if (!r.ok()) problems.push("HTTP " + r.status() + " " + new URL(r.url()).pathname)
    })
    const seen = new Set()
    async function report(stage) {
      await page.waitForLoadState("networkidle")
      const rows = []
      for (const rel of urls) {
        if (seen.has(rel)) continue
        seen.add(rel)
        const file = path.resolve(directory, rel)
        assert(file.startsWith(path.resolve(directory) + path.sep))
        const data = fs.readFileSync(file)
        const weight = /\.(?:webp|avif|gz|woff2|ogg|mp3)$/.test(file)
          ? data.byteLength
          : zlib.gzipSync(data).byteLength
        rows.push([weight, rel])
      }
      const next = rows.reduce((n, x) => n + x[0], 0)
      total += next
      console.log(
        JSON.stringify({
          stage,
          requests: rows.length,
          bytes: next,
          total,
          assets: rows.sort((a, b) => b[0] - a[0]),
        }),
      )
      assert.deepEqual(problems, [])
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, "load-" + stage + ".png") })
    }
    await page.goto(url + "/app/?chapter=1")
    await page.locator("[data-menu=new]").waitFor()
    await report("title")
    await page.locator("[data-menu=new]").tap()
    await page.locator(".road[data-at='0'][data-inside=true]").waitFor()
    await report("grotto")
    await walkToStudio(page, (selector) => page.locator(selector).tap())
    await report("studio")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
