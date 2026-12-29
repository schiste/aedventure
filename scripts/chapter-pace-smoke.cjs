const { quickStart, walkToStudio, restAtStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

async function check(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    hasTouch: true,
    reducedMotion: "no-preference",
  })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.addInitScript(() => {
    // Pause idle income, leaving the animation and high-resolution clock live.
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
    window.journeys = []
    let active
    // The local step lasts ~167 ms. Observe insertion and removal inside
    // the browser rather than timing two Playwright round trips.
    new MutationObserver(() => {
      const el = document.querySelector(".journey[data-journey]")
      if (el && !active) {
        active = { cost: Number(el.dataset.journey), start: performance.now() }
        window.journeys.push(active)
      } else if (!el && active) {
        active.ms = performance.now() - active.start
        active = undefined
      }
    }).observe(document, { childList: true, subtree: true })
  })
  const saved = () =>
    page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload))
  const grid = page.locator(".grid")
  const cell = (q, r) => grid.locator(`[data-q="${q}"][data-r="${r}"] > path`).first()
  const painted = page.locator("canvas[data-terrain-art][data-ready=true]")
  await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
  await walkToStudio(page)
  await painted.waitFor()
  // Closing a tab before arrival must neither teleport nor charge a turn.
  // Reserve two round-trip returns and the final two-hex outing.
  const original = await restAtStudio(page, 5)
  await page.keyboard.press("ArrowUp")
  await page.locator(".journey").waitFor()
  await page.reload()
  await painted.waitFor()
  const start = await saved()
  assert.equal(start.clockSeconds, original.clockSeconds)
  assert.deepEqual(start.heroMap, { q: 0, r: 3 })
  const keyboard = page.keyboard
  const chord = async (a, b, repeat = false) => {
    await keyboard.down(a)
    if (repeat) await page.waitForTimeout(38)
    await keyboard.down(b)
    if (repeat) await keyboard.down(b)
    await keyboard.up(b)
    await keyboard.up(a)
  }
  const timings = []
  let spent = 0
  const trip = async (cost, r, act, local = null, q = 0) => {
    const index = timings.length
    await act()
    await page.waitForFunction((i) => window.journeys[i]?.ms != null, index, { timeout: 5000 })
    const journeys = await page.evaluate(() => window.journeys)
    assert.equal(journeys.length, index + 1, "An extra walk was queued")
    const last = journeys[index]
    assert.equal(last.cost, cost)
    const expected = (cost * 1000) / 60
    assert(last.ms >= expected * 0.9 && last.ms < expected + 650, JSON.stringify(last))
    timings.push(Math.round(last.ms))
    spent += cost
    await page.waitForFunction((clock) => {
      const record = JSON.parse(localStorage.getItem("aedventure.chapter1.grotto"))
      return JSON.parse(record.payload).clockSeconds >= clock
    }, start.clockSeconds + spent)
    const state = await saved()
    assert.equal(state.clockSeconds, start.clockSeconds + spent)
    assert.deepEqual(state.heroMap, { q, r })
    assert.equal(state.chapter.field.local ?? null, local)
  }

  await chord("ArrowLeft", "ArrowRight")
  await chord("ArrowDown", "ArrowUp")
  await page.waitForTimeout(170)
  assert.equal(await page.evaluate(() => window.journeys.length), 0)
  assert.equal((await saved()).clockSeconds, start.clockSeconds)

  await trip(60, 4, async () => {
    const target = await cell(0, 2).boundingBox()
    await chord("ArrowDown", "ArrowRight", true)
    await page.locator(".journey[data-journey='60']").waitFor()
    await keyboard.press("ArrowRight")
    await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2)
    const midway = await saved()
    assert.deepEqual(midway.heroMap, start.heroMap)
    assert.equal(midway.clockSeconds, start.clockSeconds)
  })
  await trip(60, 3, () => chord("ArrowUp", "ArrowLeft"))
  await trip(60, 4, () => chord("ArrowRight", "ArrowDown"))
  await trip(60, 3, () => chord("ArrowLeft", "ArrowUp"))

  await page.locator("[data-field=hero]").click()
  const studio = cell(0, 3)
  for (let i = 0; i < 8 && (await studio.boundingBox()).width < 315; i++) await grid.press("=")
  const tile = await studio.boundingBox()
  await page.touchscreen.tap(tile.x + tile.width / 4, tile.y + tile.height / 2)
  await trip(10, 3, () => page.locator("[data-local-move]").tap(), 21)
  await trip(10, 3, () => keyboard.press("ArrowRight"), 22)
  await grid.press("0")
  // Retrace two steps on the known road. Uncharted cells two steps
  // north are now deliberately out of sight.
  await cell(2, 2).tap()
  await trip(120, 2, () => page.locator("[data-field=move]").tap(), null, 2)
  await page.reload()
  await painted.waitFor()
  const restored = await saved()
  assert.deepEqual(restored.heroMap, { q: 2, r: 2 })
  assert.equal(restored.clockSeconds, start.clockSeconds + spent)
  assert.deepEqual(errors, [])
  console.log("World, local and multi-step journey durations (ms)", timings)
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
