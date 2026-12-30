#!/usr/bin/env node
// Exercise an isolated built copy of the playable map. Performance output
// describes this browser run. It is not a hardware FPS certification.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { chromium, webkit } = require("playwright")
const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const shots = process.env.CHAPTER_SHOTS
const still = process.argv.includes("--still")
const wk = process.argv.includes("--webkit")
const rate = wk ? 1 : Number(process.env.PROFILE_CPU || 3)
const round = (v) => Math.round(v * 10) / 10
const median = (xs) => round(xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] || 0)
async function measure(browser, url) {
  const traces = []
  const page = await browser.newPage({
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "fr",
    reducedMotion: still ? "reduce" : "no-preference",
  })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.setDefaultTimeout(40000)
  const monitor = wk ? null : await page.context().newCDPSession(page)
  if (monitor) {
    await monitor.send("Emulation.setCPUThrottlingRate", { rate })
    await monitor.send("Performance.enable")
  }
  const metrics = async () =>
    !monitor
      ? {}
      : Object.fromEntries(
          (await monitor.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]),
        )
  let before = await metrics()
  await page.addInitScript(() => {
    const b = (window.motionProbe = { raf: [], long: [], worker: [], last: 0, start: performance.now() })
    if (PerformanceObserver.supportedEntryTypes.includes("longtask"))
      new PerformanceObserver((o) =>
        o.getEntries().forEach((e) => b.long.push(Math.round(e.duration))),
      ).observe({ type: "longtask", buffered: true })
    const frames = (t) => {
      if (b.last) b.raf.push(t - b.last)
      b.last = t
      requestAnimationFrame(frames)
    }
    requestAnimationFrame(frames)
    // Keep only timings from the worker's own telemetry. Never record
    // save data, actions, event payloads, player details or world state.
    const Native = window.Worker
    window.Worker = class extends Native {
      constructor(...args) {
        super(...args)
        this.q = []
        this.addEventListener("message", (e) => {
          const { workerMs, snapshotMs, diffMs, workerPostAt } = e.data
          const start = this.q.shift()
          if (start === undefined || !Number.isFinite(workerMs)) return
          b.worker.push({
            workerMs,
            snapshotMs,
            diffMs,
            ms: performance.now() - start,
            delivery: performance.now() + performance.timeOrigin - workerPostAt,
          })
        })
      }
      postMessage(m, ...args) {
        this.q.push(performance.now())
        super.postMessage(m, ...args)
      }
    }
  })
  const collect = async (label) => {
    const row = await page.evaluate(() => {
      const b = window.motionProbe
      const t = performance.now(),
        dt = t - b.start
      const canvases = [...document.querySelectorAll("canvas")].map((c) => [
        Object.keys(c.dataset).join("."),
        c.width,
        c.height,
      ])
      const rec = { ms: dt, frames: b.raf, long: b.long, worker: b.worker, canvases }
      b.start = t
      b.raf = []
      b.long = []
      b.worker = []
      return rec
    })
    const after = await metrics()
    const cost = (key) => round(1000 * (after[key] - before[key]) || 0)
    const sorted = [...row.frames].sort((a, b) => a - b)
    const quant = (p) => round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] || 0)
    const stats = {
      label,
      ms: round(row.ms),
      medianFrameMs: quant(0.5),
      p95: quant(0.95),
      max: quant(1),
      drops50: sorted.filter((x) => x > 50).length,
      ...(monitor
        ? {
            scriptMs: cost("ScriptDuration"),
            layoutMs: cost("LayoutDuration"),
            styleMs: cost("RecalcStyleDuration"),
            heapMB: round((after.JSHeapUsedSize || 0) / 1e6),
          }
        : {}),
      canvasMB: round(row.canvases.map(([, w, h]) => w * h * 4).reduce((a, b) => a + b) / 1e6),
      messages: row.worker.length,
      workerMs: median(row.worker.map((w) => w.workerMs)),
      roundTripMs: median(row.worker.map((w) => w.ms)),
    }
    before = after
    traces.push({ stats, row })
  }
  const grid = page.locator(".grid")
  const button = (s) => page.locator(s).tap()
  const studio = grid.locator("[data-q='0'][data-r='3'] > path").first()
  await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await page.waitForTimeout(300)
  await collect("boot")
  await page.waitForTimeout(1300)
  await collect("grotto")
  await walkToStudio(page, button)
  await page.waitForTimeout(380)
  await collect("walk")
  await page.waitForTimeout(2800)
  await collect("studio")
  for (let i = 0; i < 8 && (await studio.boundingBox()).width < 315; i++) await grid.press("=")
  await page.locator("canvas[data-fine-ready=true]").waitFor({ state: "attached" })
  await page.waitForTimeout(420)
  await collect("zoom")
  await page.waitForTimeout(2100)
  await collect("zoomed")
  for (const direction of [1, -1]) {
    await page.mouse.move(187 + 115 * direction, 135)
    await page.mouse.down()
    await page.mouse.move(187 - 115 * direction, 118, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(400)
  }
  await collect("pan")
  await button("[data-field=detail]")
  await page.locator("[data-ground-art][data-ready=true]").waitFor()
  await page.waitForTimeout(400)
  await collect("survey")
  await page.waitForTimeout(1300)
  await collect("surveyed")
  await button("[data-ground-back]")
  await page.waitForTimeout(350)
  await collect("closed")
  assert.deepEqual(errors, [])
  const engine = browser.browserType().name(),
    mode = still ? "reduced" : "motion"
  console.log(engine, browser.version(), mode, "CPU", rate)
  console.table(traces.map((t) => t.stats))
  if (shots) {
    fs.mkdirSync(shots, { recursive: true })
    fs.writeFileSync(
      path.join(shots, engine + "-" + mode + "-" + rate + "x.json"),
      JSON.stringify({ engine, version: browser.version(), rate, mode, traces }),
    )
  }
}

async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = await (wk ? webkit : chromium).launch()
    await measure(browser, url)
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
