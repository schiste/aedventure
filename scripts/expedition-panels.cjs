#!/usr/bin/env node
// Real shipped survey geometry in isolated engines. No live map traffic.
// Build the ADD runtime first. CAMPAIGN_SHOTS keeps a 37-district contact sheet.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const zlib = require("node:zlib")
const ts = require("typescript")
const { chromium, webkit } = require("playwright")
const { WAYMARKS, REGION_PLACES, FRONTIER_WORLD } = require("@aedventure/add-runtime-client")
const root = path.resolve(__dirname, "../apps/add-rpg")
const terrain = path.join(root, "src/browser/campaign/terrain")
const assets = path.join(root, "public/expedition")
const district = path.join(assets, "districts")
const files = {}
for (const id of [
  "../design/geometry",
  "./projection",
  "./variants",
  "./atlas-grid",
  "./atlas-routing",
  "./atlas-vectors",
  "./cartography",
  "./expedition-paint",
  "./expedition-local",
  "./expedition-ecology",
  "./expedition",
]) {
  files[id] = ts.transpileModule(fs.readFileSync(path.resolve(terrain, id + ".ts"), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
}
files["../world-hex"] = files["./projection"]
const unpack = (file) => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)))
const pages = unpack(path.join(assets, "sites.geo.gz"))
const extra = fs.readdirSync(district).filter((n) => n.endsWith(".geo.gz"))
for (const name of extra) Object.assign(pages, unpack(path.join(district, name)))
assert.equal(Object.keys(pages).length, 37)
const optional = !process.argv.includes("--fallback")
const profile = process.argv.includes("--profile")
const habitat = zlib.gunzipSync(fs.readFileSync(path.join(assets, "ecology.geo.gz")))
assert.equal(habitat.subarray(0, 8).toString(), "AECO001\n")
const references = JSON.parse(habitat.subarray(8 + 242 * 140 * 34))
assert.equal(references.length, 2095)
assert.equal(new Set(references.map(([id]) => id)).size, references.length)
assert.equal(references.filter((p) => p[4] === "music_venue").length, 83)

async function run(browser) {
  const name = browser.browserType().name(),
    shots = process.env.CAMPAIGN_SHOTS
  const p = await browser.newPage(
    profile
      ? { viewport: { width: 375, height: 740 }, deviceScaleFactor: 2 }
      : { viewport: { width: 1160, height: 2920 }, deviceScaleFactor: 1 },
  )
  let loads = 0,
    atlasLoads = 0,
    ecologyLoads = 0
  await p.route("**/*", (route) => {
    const url = new URL(route.request().url()),
      file = path.basename(url.pathname)
    if (url.protocol === "blob:") return route.continue()
    if (url.hostname !== "game.local") return route.abort()
    if (url.pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: "<title>Survey QA</title><style>body{margin:0;background:#102527} canvas{margin:2px;vertical-align:top}</style>",
      })
    if (/^[a-z-]+\.webp$/.test(file))
      return route.fulfill({ contentType: "image/webp", path: path.join(terrain, file) })
    if (!/^(sites|atlas|ecology|\d+)\.geo\.gz$/.test(file)) return route.abort()
    if (file === "atlas.geo.gz") atlasLoads++
    else if (file === "ecology.geo.gz") {
      ecologyLoads++
      if (!optional) return route.fulfill({ status: 404, body: "" })
    } else if (++loads === 1) return route.fulfill({ status: 404, body: "" })
    else if (loads === 2) {
      const bad = unpack(path.join(assets, file))
      bad[24390].places[0][0] = 46
      return route.fulfill({ contentType: "application/octet-stream", body: JSON.stringify(bad) })
    }
    const bytes = fs.readFileSync(path.join(extra.includes(file) ? district : assets, file))
    return route.fulfill({
      contentType: "application/octet-stream",
      body: name === "webkit" ? zlib.gunzipSync(bytes) : bytes,
    })
  })
  await p.goto("https://game.local/")
  const result = await p.evaluate(
    async ({ files, pages, marks, places, frontier, shots, references, optional, profile }) => {
      const modules = {}
      function require(id) {
        if (id === "@aedventure/add-runtime-client")
          return { WAYMARKS: new Map(marks), REGION_PLACES: places, FRONTIER_WORLD: frontier }
        if (id.endsWith(".webp")) return { default: "https://game.local/" + id.slice(2) }
        if (!modules[id]) {
          const exports = {}
          new Function("exports", "require", files[id])(exports, require)
          modules[id] = exports
        }
        return modules[id]
      }
      const check = (test, msg) => {
        if (!test) throw Error(msg)
      }
      const {
        loadLocal,
        localAt,
        centerOf,
        adjacentLocal,
        localNames,
        paintLocal,
      } = require("./expedition-local")
      const { xy, range, indexOf, nearest } = require("./atlas-grid")
      const disk = new Set()
      for (let i = 0; i < 38400; i++) if (range(indexOf(0, 0), i) <= 6) disk.add(i)
      if (profile) {
        const start = performance.now()
        const chart = await require("./expedition").loadChart()
        const ready = Math.round(performance.now() - start)
        const page = document.createElement("canvas")
        const pen = page.getContext("2d")
        document.body.append(page)
        const scenes = [
          ["Bel-Air", 24388, 107, false],
          ["Paris", 9311, 130, false],
          ["Vouvray", 24153, 145, false],
          ["Brest", 14180, 102, false],
          ["Tours", 24390, 215, true],
          ["Overview", 24390, 32, true],
        ].map(([label, at, px, reveal]) => {
          const visited = new Set()
          for (let i = 0; i < 38400; i++) if (range(at, i) < 3) visited.add(i)
          const [u, v] = xy(at, px)
          return {
            label,
            crops: [],
            pans: [],
            view: {
              w: 375,
              h: 740,
              px,
              sx: 187.5 - u,
              sy: 370 - v,
              at,
              reveal,
              paper: false,
              radius: 1,
              visited,
              disk,
            },
          }
        })
        // A new centre drops the old crop. Finish each sample with a
        // centre readback so deferred raster work counts in both engines.
        const paint = (view) => {
          chart.draw(page, view)
          pen.getImageData(375, 740, 1, 1)
        }
        for (let i = 0; i < 5; i++)
          for (const { view, crops, pans } of scenes) {
            const begin = performance.now()
            paint(view)
            const pan = performance.now()
            for (let n = 1; n <= 4; n++) paint({ ...view, sx: view.sx + n * 1.25, sy: view.sy - n * 0.5 })
            crops.push(pan - begin)
            pans.push((performance.now() - pan) / 4)
          }
        const median = (values) => Math.round(values.sort((a, b) => a - b)[2] * 10) / 10
        return {
          ready,
          named: chart.names.size,
          rows: scenes.map(({ label, crops, pans }) => ({ label, crop: median(crops), pan: median(pans) })),
        }
      }
      let edges = 0,
        points = 0,
        samples = 0
      for (let i = 0; i < 46; i++)
        for (let d = 0; d < 6; d++) {
          const n = adjacentLocal(i, d)
          if (n != null) {
            check(adjacentLocal(n, (d + 3) % 6) === i, "non-reciprocal edge")
            edges++
          }
        }
      for (const size of [285, 320, 375, 410, 600]) {
        for (let j = 0; j < 46; j++) check(localAt(...centerOf(j, size), size) === j, "bad centroid")
        const s = (size - 8) / 2000 / Math.sqrt(3)
        for (let x = 0; x < size; x += 1.024)
          for (let y = 0; y < size; y += 1.024) {
            const dx = Math.abs(x - size / 2) / s,
              dy = Math.abs(y - size / 2) / s
            const inside = dx <= 1500 && dx + Math.sqrt(3) * dy <= 3000
            check(inside === (localAt(x, y, size) != null), "edge mismatch")
            samples++
          }
      }
      for (const id of [-1, 9311, 38400, 24390.01, 24390, 24390]) {
        let rejected = false
        try {
          await loadLocal(id)
        } catch {
          rejected = true
        }
        check(rejected, "bad district ID, missing asset or bad section must be recoverable")
      }
      await Promise.all([loadLocal(24390), loadLocal(24390)])
      for (const [key, page] of Object.entries(pages)) {
        const id = Number(key),
          [x0, y0] = xy(id, 3000)
        await Promise.all([loadLocal(id), loadLocal(id)])
        const size = 285,
          s = (size - 8) / 2000 / Math.sqrt(3)
        const hit = (x, y) => localAt(size / 2 + (x - x0) * s, size / 2 + (y - y0) * s, size)
        for (const [j, x, y, label] of page.places) {
          check(hit(x, y) === j && localNames(id, j).includes(label), "POI " + id + " " + label)
          points++
        }
        for (const [j, p] of page.anchors.entries()) if (p.length) check(hit(...p) === j, "wrong dry anchor")
        for (const [a, b] of page.bends)
          check(Array.from({ length: 6 }, (_, d) => adjacentLocal(a, d)).includes(b), "lane jump")
        const elm = document.createElement("canvas")
        elm.style.width = elm.style.height = size + "px"
        elm.width = elm.height = size * 2
        const ctx = elm.getContext("2d")
        ctx.scale(2, 2)
        const dry = page.wet.findIndex((w) => w < 50)
        const [a, b] = page.bends[Math.floor(page.bends.length * 0.45)] ?? [dry, dry]
        for (let f = 0; f <= 1; f += 0.25) paintLocal(ctx, id, size, a, b, [a, b], f)
        paintLocal(ctx, id, size, b, a, [b, a], 0.5)
        check(
          ctx.getTransform().a === 2 && ctx.getTransform().b === 0 && ctx.globalAlpha === 1,
          "context leaked",
        )
        check(
          ctx.getImageData(10, 10, 1, 1).data[3] === 0 && ctx.getImageData(size, size, 1, 1).data[3] > 0,
          "plate clip",
        )
        if (shots) document.body.append(elm)
      }
      const { loadChart } = require("./expedition"),
        chart = await loadChart()
      check(chart.names.size === (optional ? 13766 : 13470), "optional place count")
      for (const [id, x, y, label] of references) {
        check(
          nearest(x / 3000, y / 3000) === id && !disk.has(id) && !pages[id] && chart.grid[4 * id],
          "bad venue " + label,
        )
        if (optional) check(chart.names.get(id)?.slice(0, 8).includes(label), "missing venue " + label)
      }
      const elm = document.createElement("canvas"),
        at = 24390,
        w = 375,
        h = 360
      const [x, y] = xy(at),
        visited = new Set()
      const ctx = elm.getContext("2d", { willReadFrequently: true })
      function draw(px, options = {}) {
        const sx = w / 2 - x * px,
          sy = h / 2 - y * px
        const v = { w, h, px, sx, sy, at, reveal: false, paper: false, radius: 0, visited, disk, ...options }
        chart.draw(elm, v)
        return (i) => {
          const [u, t] = xy(i)
          return ctx.getImageData(sx + u * px, sy + t * px, 1, 1).data[3]
        }
      }
      let sample = draw(15)
      for (let i = 0; i < 38400; i++) {
        const [u, t] = xy(i)
        const xx = w / 2 + (u - x) * 15,
          yy = h / 2 + (t - y) * 15
        if (xx > 2 && xx < w - 3 && yy > 2 && yy < h - 3)
          check(sample(i) > 0 === (!disk.has(i) && range(at, i) < 2), "visibility " + i)
      }
      visited.add(at + 3)
      check(draw(15)(at + 3) === 255, "visited mask")
      visited.clear()
      visited.add(at + 4)
      sample = draw(15)
      check(sample(at + 3) === 0 && sample(at + 4) === 255, "same-count recovery")
      check(
        draw(26.99, { paper: true })(at + 3) > 0 && draw(27, { paper: true })(at + 3) === 0,
        "postal boundary",
      )
      check(draw(37, { reveal: true })(at + 3) > 0 && draw(37)(at + 3) === 0, "admin state escaped")
      // After an inspection the very same riverbank remains at 3 km.
      const inset = document.createElement("canvas")
      inset.width = inset.height = 285
      paintLocal(inset.getContext("2d"), at, 285, -1, -1, [])
      const painting = require("./expedition-paint").recentPlate(at)
      const reference = document.createElement("canvas")
      reference.width = w
      reference.height = h
      const c = reference.getContext("2d"),
        px = 228,
        span = (px * 2) / Math.sqrt(3)
      c.drawImage(painting, (w - span) / 2, (h - span) / 2, span, span)
      draw(px)
      const cut = (g) => g.getImageData(159, 205, 47, 38).data
      const pixels = cut(ctx),
        wanted = cut(c)
      const error = pixels.reduce((sum, n, i) => sum + Math.abs(n - wanted[i]), 0) / pixels.length
      check(error < 0.6, "inconsistent survey at 3 km")
      // The upper home painting covers the outside atlas. Sample every
      // caption's ink box along its edges at the Bel-Air seam.
      const edge = document.createElement("canvas")
      const pen = edge.getContext("2d"),
        original = pen.fillText
      const [u, t] = xy(24388)
      let captions = 0
      for (const pitch of [58, 72, 146, 107]) {
        const sx = w / 2 - u * pitch,
          sy = h / 2 - t * pitch
        pen.fillText = function (label, x, y) {
          const end = x + pen.measureText(label).width
          if (pitch === 107 && label === "Bel-Air")
            check(y >= h / 2 - 32 && y <= h / 2 - 25, "active name touches the border or the hero")
          if (pitch === 58 && label === "Bel-Air")
            check(y >= h / 2 + 18, "reached name crosses incoming path")
          for (let a = x; a <= end; a += 2)
            for (const b of [y - 13, y - 4, y + 5])
              check(!disk.has(nearest((a - sx) / pitch, (b - sy) / pitch)), "home sheet cropped " + label)
          captions++
          original.call(pen, label, x, y)
        }
        chart.draw(edge, {
          w,
          h,
          px: pitch,
          sx,
          sy,
          at: pitch === 58 ? indexOf(2, 4) : 24388,
          visited: new Set(),
          disk,
          paper: false,
          radius: 0,
          reveal: true,
        })
      }
      check(captions >= 3, "missing names at Bel-Air")
      if (shots) {
        document.body.append(edge)
        for (const id of [9311, 24153, 11615]) {
          const snap = document.createElement("canvas")
          const [u, v] = xy(id)
          chart.draw(snap, {
            w,
            h,
            px: 209,
            sx: w / 2 - u * 209,
            sy: h / 2 - v * 209,
            at: id,
            visited: new Set(),
            disk,
            paper: false,
            radius: 0,
            reveal: true,
          })
          document.body.append(snap)
        }
      }
      return { edges, points, samples, error, named: chart.names.size, captions }
    },
    {
      files,
      pages,
      marks: [...WAYMARKS],
      places: REGION_PLACES,
      frontier: FRONTIER_WORLD,
      shots: !!shots,
      references,
      optional,
      profile,
    },
  )
  assert.equal(loads, profile ? 0 : extra.length + 3)
  assert.equal(atlasLoads, 1)
  assert.equal(ecologyLoads, 1)
  if (profile) {
    assert.equal(result.named, optional ? 13766 : 13470)
    console.log(name, optional ? "ecology" : "fallback", "atlas ready", result.ready, "ms")
    console.table(result.rows)
    return
  }
  assert.equal(result.edges, 226)
  assert.equal(result.points, 2104)
  if (shots) {
    fs.mkdirSync(shots, { recursive: true })
    await p.screenshot({
      path: path.join(shots, name + (optional ? "-districts.png" : "-fallback.png")),
      fullPage: true,
    })
  }
  console.log(name, result, { loads, atlasLoads, ecologyLoads })
}
async function main() {
  const engine = process.argv.includes("--webkit") ? webkit : chromium
  const browser = await engine.launch({ headless: true })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
