const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { quickStart, atStudio, trackMap, restAtStudio } = require("./chapter-open.cjs")

const slot = "aedventure.chapter1.grotto"
const light = "canvas.arrival-light"

// Observe in the page so host scheduling and Playwright round trips can't
// choose which frame we see. Never read from the large regional painting.
function observe({ slot, light, q, r }) {
  const before = localStorage.getItem(slot)
  const { heroMap } = JSON.parse(JSON.parse(before).payload)
  const cell = (x, y) => document.querySelector('.grid [data-q="' + x + '"][data-r="' + y + '"]')
  const origin = cell(heroMap.q, heroMap.r),
    target = cell(q, r)
  const dy = ((r - heroMap.r) * Math.sqrt(3)) / 2,
    dx = q - heroMap.q + (r - heroMap.r) / 2
  const frames = []
  const trace = { frames, mounted: false, early: false, geometry: null }
  const watcher = new MutationObserver((records) => {
    for (const record of records)
      for (const node of record.addedNodes) if (node.matches?.(light)) trace.mounted = true
  })
  watcher.observe(document.querySelector(".field-scape"), { childList: true, subtree: true })
  let frame
  const sample = () => {
    frame = requestAnimationFrame(sample)
    const canvas = document.querySelector(light)
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    const w = canvas.width,
      h = canvas.height
    const alpha = (x, y) =>
      ctx.getImageData(Math.round(w / 2 + x * w), Math.round(h / 2 + y * w), 1, 1).data[3]
    const start = alpha(-dx * 0.36, -dy * 0.36),
      middle = alpha(0, 0),
      end = alpha(dx * 0.36, dy * 0.36)
    // Equal-x samples distinguish a diagonal from a horizontal wipe which
    // would otherwise brighten the north-east point before the south-west.
    frames.push([start, middle, end, alpha(0, -0.36), alpha(0, 0.36)])
    if (target.dataset.sight !== "near" || localStorage.getItem(slot) !== before) trace.early = true
    if (!trace.geometry && start > 200 && middle > 30 && end < 40) {
      const b = canvas.getBoundingClientRect()
      const a = target.querySelector("path").getBoundingClientRect()
      trace.geometry = {
        correct: canvas.dataset.entering === target.dataset.hex && canvas.dataset.from === origin.dataset.hex,
        clip: getComputedStyle(canvas).clipPath,
        offset: Math.hypot(b.x + b.width / 2 - a.x - a.width / 2, b.y + b.height / 2 - a.y - a.height / 2),
        pitch: Math.abs(b.width - a.width),
      }
    }
  }
  window.arrivalProbe = trace
  window.finishProbe = () => {
    watcher.disconnect()
    cancelAnimationFrame(frame)
    return trace
  }
  sample()
}

function verify(trace, label) {
  const { frames, geometry } = trace
  const message =
    label +
    " " +
    JSON.stringify({
      geometry,
      samples: frames.filter((_, i) => !(i % Math.max(1, Math.floor(frames.length / 8)))),
    })
  assert(trace.mounted && geometry?.correct, message)
  assert(geometry.offset < 2 && geometry.pitch < 2, message)
  assert.match(geometry.clip, /^polygon\(/)
  assert.equal(trace.early, false, "Sight or save changed while the overlay was active")
  const first = frames.findIndex(([a, b, c]) => a > 180 && b < 150 && c < 50)
  const second = frames.findIndex(([a, b, c]) => a > 200 && b > 150 && c < 100)
  const last = frames.findIndex(([a, b, c]) => a > 200 && b > 200 && c > 180)
  assert(first >= 0 && second > first && last > second, message)
  if (label === "southwest")
    assert(
      frames.some(([, , , north, south]) => north > 200 && south < 55),
      message,
    )
  console.log(label, frames.length, "frames", frames[first], frames[second], frames[last])
}

async function check(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    locale: "fr",
    reducedMotion: "no-preference",
  })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.addInitScript(() => {
    // Freeze idle production only. User-selected pacing, RAF, the worker
    // and the journey's timer all use the real browser clock.
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
    localStorage.setItem("aedventure.chapter.pace", "4")
  })
  const click = (selector) => page.locator(selector).click()
  const cell = (q, r) => page.locator('.grid [data-q="' + q + '"][data-r="' + r + '"]')
  const saved = () => page.evaluate((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload), slot)
  const walk = async (q, r, action, label) => {
    const start = await saved()
    if (label) assert.equal(await cell(q, r).getAttribute("data-sight"), "near")
    await page.evaluate(observe, { slot, light, q, r })
    await action()
    await page.locator(".world[data-walking=true]").waitFor()
    // A full Playwright screenshot can block the WebKit compositor for
    // a large part of a step. Only read the five tiny samples in flight.
    await page.waitForFunction(
      ({ slot, clock }) => JSON.parse(JSON.parse(localStorage.getItem(slot)).payload).clockSeconds >= clock,
      { slot, clock: start.clockSeconds + 60 },
    )
    await page.locator(".world[data-walking=true]").waitFor({ state: "detached" })
    const trace = await page.evaluate(() => window.finishProbe())
    if (label) verify(trace, label)
    else assert(!trace.mounted && !trace.frames.length, "Unexpected reveal on a reduced or clear step")
    assert.equal(await page.locator(light).count(), 0)
    const end = await saved()
    assert.equal(end.clockSeconds, start.clockSeconds + 60)
    assert.deepEqual(end.heroMap, { q, r })
    assert.equal(await cell(q, r).getAttribute("data-sight"), "clear")
  }

  await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
  const sameMap = await trackMap(page)
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await click("[data-crossing=leave]")
  await page.waitForFunction(
    (k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload).chapter.crossing.inside === false,
    slot,
  )
  const first = await saved()
  await page.evaluate(observe, { slot, light, q: 5, r: 0 })
  await cell(5, 1).tap()
  await page.locator("[data-skill=fear].blocked").waitFor()
  await cell(5, 0).tap()
  await page.locator('[data-road-target="1"]').waitFor()
  const preview = await page.evaluate(() => window.finishProbe())
  assert(!preview.mounted && !preview.frames.length)
  assert.equal(await page.locator(light).count(), 0)
  assert.deepEqual(await saved(), first)
  const go = (id) => click('.road [data-go="' + id + '"]')
  await walk(5, 0, () => go(1), "west")
  await page.setViewportSize({ width: 1366, height: 768 })
  await walk(4, 1, () => go(8), "southwest")

  // Slow only the three sampled walks. Faster legs use the default pace.
  const pace = async (presses) => {
    await click("[data-game-menu=open]")
    await click("[data-menu=settings]")
    for (let i = 0; i < presses; i++) await click("[data-menu=pace]")
    await click("[data-menu=back]")
    await click("[data-menu=resume]")
  }
  await pace(1)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await walk(3, 1, () => go(3))
  await page.emulateMedia({ reducedMotion: "no-preference" })
  for (const id of [9, 10, 6]) await go(id)
  await atStudio(page)
  assert.equal((await saved()).clockSeconds, 360)
  assert.equal(await page.locator(light).count(), 0)
  await restAtStudio(page, 3)
  // Studio sight already covers the first neighbor. The next one is mist.
  assert.equal(await cell(1, 3).getAttribute("data-sight"), "clear")
  await walk(1, 3, () => page.keyboard.press("ArrowRight"))
  await pace(2)
  await cell(1, 4).locator(":scope > path").first().click()
  await walk(1, 4, () => click("[data-field=move]"), "field")
  await sameMap()
  assert.deepEqual(errors, [])
  await page.close()
}

async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, url)
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
