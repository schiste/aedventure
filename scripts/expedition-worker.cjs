#!/usr/bin/env node
// Compare first-approach and final terrain through real browser worker
// transfers and an unavailable-worker fallback. Never modify a source save.
const { chromium, webkit } = require("playwright")
const { PNG } = require("pngjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { quickStart } = require("./chapter-open.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const shots = process.env.CHAPTER_SHOTS
async function render(context, url, mode) {
  const page = await context.newPage()
  const errors = []
  page.setDefaultTimeout(25000)
  page.on("pageerror", (e) => errors.push(e.message))
  await page.addInitScript((mode) => {
    const trace = (window.paintTrace = { frames: [], last: 0, mark: 0, source: null })
    if (mode === "fallback") {
      const Native = window.Worker
      window.Worker = class extends Native {
        constructor(url, options) {
          if (String(url).includes("landscape.worker")) throw new Error("test worker blocked")
          super(url, options)
        }
      }
    }
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (src, ...args) {
      const ret = original.call(this, src, ...args)
      if (
        src.dataset?.terrainArt !== undefined &&
        args.length === 8 &&
        this.canvas.width === 176 &&
        !trace.source
      ) {
        trace.source = this.canvas
      }
      return ret
    }
    const measure = () => {
      const now = performance.now()
      if (trace.last) trace.frames.push(now - trace.last)
      trace.last = now
      if (document.querySelector("[data-terrain-art][data-ready=true]")) trace.mark = now
      else requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
  }, mode)
  const open = () => page.goto(url + "/app/?chapter=1")
  await quickStart(page, open)
  await page.locator("[data-terrain-art][data-ready=true]").waitFor()
  await page.waitForFunction(() => window.paintTrace.mark && window.paintTrace.source)
  const extracted = await page.evaluate(() => {
    const trace = window.paintTrace
    const terrain = document.querySelector("[data-terrain-art]")
    const pitch = 176,
      height = 204
    const final = document.createElement("canvas")
    final.width = pitch
    final.height = height
    final
      .getContext("2d")
      .drawImage(
        terrain,
        terrain.width / 2 + pitch,
        terrain.height / 2 + pitch * 1.5 * Math.sqrt(3) - height / 2,
        pitch,
        height,
        0,
        0,
        pitch,
        height,
      )
    function sample(src, w, h) {
      const snap = document.createElement("canvas")
      snap.width = w
      snap.height = h
      const ctx = snap.getContext("2d")
      ctx.drawImage(src, 0, 0, w, h)
      const pixels = ctx.getImageData(0, 0, w, h).data
      const rows = []
      for (let j = 0; j < pixels.length; j += 8192)
        rows.push(String.fromCharCode(...pixels.subarray(j, j + 8192)))
      return { data: btoa(rows.join("")), png: snap.toDataURL("image/png").split(",")[1] }
    }
    return {
      method: terrain.dataset.paint,
      start: Math.round(trace.mark),
      max: Math.round(Math.max(...trace.frames)),
      frames: trace.frames.length,
      world: sample(terrain, 560, 520),
      before: sample(trace.source, pitch, height),
      after: sample(final, pitch, height),
    }
  })
  // Compare rendered fog. A canvas readback would ignore the CSS filter.
  await page.locator("[data-crossing=leave]").click()
  await page.locator(".road[data-inside=false]").waitFor()
  const layer = page.locator(".mist canvas")
  await layer.waitFor({ state: "visible" })
  const filter = await layer.evaluate((el) => getComputedStyle(el).filter)
  assert.match(filter, /blur\(/)
  await page.waitForTimeout(300)
  const screenshot = await page.screenshot({
    clip: { x: 0, y: 62, width: 375, height: 224 },
    animations: "disabled",
  })
  extracted.mist = {
    png: screenshot.toString("base64"),
    data: PNG.sync.read(screenshot).data.toString("base64"),
  }
  assert.deepEqual(errors, [])
  const engine = context.browser().browserType().name()
  if (shots) {
    fs.mkdirSync(shots, { recursive: true })
    for (const frame of ["world", "before", "after", "mist"])
      fs.writeFileSync(
        path.join(shots, engine + "-" + mode + "-" + frame + ".png"),
        Buffer.from(extracted[frame].png, "base64"),
      )
  }
  await page.close()
  console.log(
    engine,
    mode,
    extracted.method,
    "ready",
    extracted.start,
    "ms, longest gap",
    extracted.max,
    "ms,",
    extracted.frames,
    "frames",
  )
  return extracted
}
function compare(a, b) {
  const x = Buffer.from(a.data, "base64"),
    y = Buffer.from(b.data, "base64")
  assert.equal(x.length, y.length)
  let sum = 0,
    bad = 0
  for (let i = 0; i < x.length; i += 4) {
    let peak = 0
    for (let j = 0; j < 4; j++) {
      const delta = Math.abs(x[i + j] - y[i + j])
      sum += delta
      peak = Math.max(peak, delta)
    }
    if (peak > 12) bad++
  }
  return { mae: sum / x.length, changed: bad / (x.length / 4) }
}
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
    const make = () =>
      browser.newContext({
        viewport: { width: 375, height: 667 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        locale: "fr",
        reducedMotion: "reduce",
      })
    const blocked = await make()
    const normal = await render(blocked, url, "fallback")
    assert.equal(normal.method, "foreground")
    await blocked.close()
    const context = await make()
    const fresh = await render(context, url, "fresh")
    assert.equal(fresh.method, "worker")
    assert(compare(fresh.before, fresh.after).mae > 1, "Studio and unrevealed ground match")
    for (const frame of ["world", "before", "after", "mist"]) {
      const diff = compare(normal[frame], fresh[frame])
      console.log(frame, diff)
      assert(diff.mae < 1 && diff.changed < 0.025, "Worker image diverged")
    }
    await context.close()
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
