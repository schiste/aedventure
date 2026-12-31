#!/usr/bin/env node
// Compare the native painter with and without the survey viewport index.
// The same image decode, world scale, cell variants and camera are used.
// No server or network access. Set CAMPAIGN_SHOTS for optional references.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { chromium, webkit } = require("playwright")
const ts = require("typescript")
const root = path.resolve(__dirname, "../apps/add-rpg/src/browser/campaign/terrain")
const files = [
  "./geography",
  "./projection",
  "../design/geometry",
  "./variants",
  "./water",
  "./cartography",
  "./road",
  "./road-data",
  "./roads",
  "./groves",
  "./landscape",
]
function source(folder) {
  const modules = {}
  for (const id of files) {
    const file =
      folder && id.startsWith("./") && fs.existsSync(path.resolve(folder, id + ".ts"))
        ? path.resolve(folder, id + ".ts")
        : path.resolve(root, id + ".ts")
    const text = fs.readFileSync(file, "utf8").replaceAll("import.meta.url", "location.href")
    modules[id] = ts.transpileModule(text, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText
  }
  modules["../world-hex"] = modules["./projection"]
  return modules
}

async function test(browser) {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 })
  const engine = browser.browserType().name()
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url())
    if (url.hostname !== "game.local") return route.abort()
    if (url.pathname === "/")
      return route.fulfill({ contentType: "text/html", body: "<title>Survey paint comparison</title>" })
    const name = path.basename(url.pathname)
    if (name === "touraine.geo.gz" || /^[a-z-]+\.webp$/.test(name))
      return route.fulfill({
        path: path.resolve(root, name),
        contentType: name.endsWith(".webp") ? "image/webp" : "application/octet-stream",
      })
    return route.abort()
  })
  await page.goto("https://game.local/")
  const shots = process.env.CAMPAIGN_SHOTS
  if (shots) fs.mkdirSync(shots, { recursive: true })
  const report = await page.evaluate(
    async ({ before, after, shots }) => {
      function load(files, full) {
        const modules = {}
        function require(id) {
          if (id === "@aedventure/add-runtime-client")
            return {
              selectAddMapScaleForMode() {
                return { metersPerCell: 3000 }
              },
            }
          if (id.endsWith(".webp")) return { default: "https://game.local/" + id.slice(2) }
          if (!modules[id]) {
            const exports = {}
            modules[id] = exports
            new Function("exports", "require", files[id])(exports, require)
            if (full && id === "./geography") exports.focusSurvey = (atlas) => atlas
          }
          return modules[id]
        }
        return require
      }
      const through = load(before, true),
        indexed = load(after, false)
      const atlas = await indexed("./geography").readAtlas()
      const { center } = indexed("../world-hex")
      const cells = indexed("./variants").paintPlan(
        Object.keys(atlas.terrain).map((key) => {
          const [q, r] = key.split(",").map(Number)
          const kind =
            q === 0 && r === 3
              ? "base_core"
              : q === 6 && r === 0
                ? "survivor_cave"
                : r === 1 && q >= -1 && q <= 2
                  ? "river_shallows"
                  : q <= -3 && r >= 4
                    ? "mountain_wall"
                    : q >= 2 && r >= 5
                      ? "ridge_line"
                      : q <= 0 && r <= 0
                        ? "scrub_patch"
                        : "plains_open"
          return { q, r, tileId: "tile." + kind }
        }),
      )
      const images = await indexed("./landscape").plates(cells)
      const make = () => {
        const el = document.createElement("canvas")
        return el.getContext("2d", { willReadFrequently: true })
      }
      const a = make(),
        b = make()
      const cases = [
        ["pernay", 0, 3, 540],
        ["cliffs", -4, 4, 375],
        ["grotto", 6, 0, 410],
        ["loire", 0, 6, 685],
        ["gate", -6, 3, 620],
        ["orchard", -1, 3, 300],
        ["rille", -6, 2, 245],
        ["forest", -1, 1, 680],
        ["studio-detail", 0, 3, 640, true],
      ]
      const reports = []
      for (const [name, q, r, scale, local] of cases) {
        const cell = cells.find((c) => c.q === q && c.r === r)
        if (!cell) throw new Error(name)
        const [x, y] = center(q, r)
        const width = local ? scale : 616,
          height = local ? Math.ceil((2 * scale) / Math.sqrt(3)) : 738
        const area = {
          left: x - width / scale / 2,
          top: y - height / scale / 2,
          right: x + width / scale / 2,
          bottom: y + height / scale / 2,
        }
        const render = (ctx, require) => {
          ctx.canvas.width = width
          ctx.canvas.height = height
          ctx.setTransform(scale, 0, 0, scale, -area.left * scale, -area.top * scale)
          if (local) {
            const { outline } = indexed("../world-hex")
            ctx.save()
            ctx.translate(x, y)
            ctx.clip(new Path2D(outline(1)))
            ctx.translate(-x, -y)
          }
          const start = performance.now()
          require("./landscape").paintLandscape(
            ctx,
            cells,
            images,
            [],
            atlas,
            local ? cell : undefined,
            local ? undefined : area,
          )
          const pixels = ctx.getImageData(0, 0, width, height).data
          const elapsed = performance.now() - start
          if (local) ctx.restore()
          return { pixels, elapsed }
        }
        const raw = render(a, through)
        const fast = render(b, indexed)
        let sum = 0,
          bad = 0,
          peak = 0
        for (let i = 0; i < raw.pixels.length; i += 4) {
          let diff = 0
          for (let c = 0; c < 4; c++) {
            const delta = Math.abs(raw.pixels[i + c] - fast.pixels[i + c])
            sum += delta
            diff = Math.max(diff, delta)
          }
          if (diff > 12) bad++
          peak = Math.max(peak, diff)
        }
        reports.push({
          name,
          before: Math.round(raw.elapsed),
          after: Math.round(fast.elapsed),
          error: sum / raw.pixels.length,
          bad: bad / (width * height),
          peak,
          images: shots ? [a, b].map((ctx) => ctx.canvas.toDataURL("image/png").split(",")[1]) : undefined,
        })
      }
      return reports
    },
    { before: source(process.env.EXPEDITION_REFERENCE), after: source(), shots: !!shots },
  )
  await page.close()
  const median = (key) => report.map((r) => r[key]).sort((a, b) => a - b)[Math.floor(report.length / 2)]
  for (const { name, before, after, error, bad, peak, images } of report) {
    if (images)
      for (const [i, png] of images.entries())
        fs.writeFileSync(
          path.join(shots, engine + "-" + name + (i ? "-indexed" : "-full") + ".png"),
          Buffer.from(png, "base64"),
        )
    console.log(
      engine,
      name,
      before,
      "→",
      after,
      "ms",
      error.toFixed(5),
      "mean",
      (bad * 100).toFixed(4) + "% >12",
      peak,
      "peak",
    )
  }
  console.log(engine, "median", median("before"), "→", median("after"), "ms")
  for (const r of report) assert(r.error < 0.015 && r.bad < 0.0002, r.name + " diverges")
}
async function run() {
  const browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
  try {
    await test(browser)
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
