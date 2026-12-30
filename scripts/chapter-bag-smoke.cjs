const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { walkToStudio, beforeMossCleared } = require("./chapter-open.cjs")

const key = "aedventure.chapter1.grotto"
const paper = "item.lindquist_map"
const tag = "item.wire_tag"
async function check(browser, url, locale) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(25000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  await page.addInitScript((key) => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
    window.saved = () => JSON.parse(JSON.parse(localStorage.getItem(key)).payload)
  }, key)
  const saved = () => page.evaluate(() => window.saved())
  const tap = (selector) => page.locator(selector).tap()
  const snapshot = async (name) => {
    assert(
      await page.evaluate(() =>
        [...document.querySelectorAll("dialog[open]")].every((d) => d.scrollWidth <= d.clientWidth + 1),
      ),
    )
    if (process.env.CHAPTER_SHOTS)
      await page.screenshot({
        path: path.join(process.env.CHAPTER_SHOTS, "bag-" + name + "-" + locale + ".png"),
      })
  }
  const quick = page.locator("[data-quick-slot]")
  const bag = page.locator("[data-bag]")
  const leaflet = page.locator("[data-old-map]")
  const panel = page.locator("dialog[data-game-menu=bag][open]")
  await page.goto(url + "/app/?chapter=1")
  await tap("[data-menu=new]")
  await quick.waitFor()
  await page.waitForFunction((k) => !!localStorage.getItem(k), key)
  assert.equal(await quick.getAttribute("data-quick-slot"), paper)
  assert.equal(await bag.count(), 0)
  const origin = await saved()
  assert.deepEqual(origin.chapter.inventory, [paper])
  await quick.tap()
  await leaflet.waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert(
    await page.evaluate(() =>
      [...document.fonts].some((font) => font.family === "Caveat" && font.status === "loaded"),
    ),
  )
  assert.match(await leaflet.locator("[data-hand]").textContent(), /Voltage Cathedral.*10\/14/s)
  assert.match(await leaflet.locator("[data-print]").textContent(), /BON DE RÉSERVATION/)
  assert.equal(await leaflet.locator("[data-mark]").count(), 6)
  assert.equal(await leaflet.locator("[data-studio-sketch]").count(), 0)
  for (const [width, height] of [
    [1440, 900],
    [844, 390],
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const b = await leaflet.boundingBox()
    assert(
      b.x >= 0 && b.x + b.width <= width && b.y > 0 && b.y + b.height <= height,
      JSON.stringify({ width, b }),
    )
    await snapshot("leaflet-" + width)
  }
  const lens = page.locator("[data-enlarge]")
  await lens.tap({ position: { x: 120, y: 97 } })
  assert.equal(await lens.getAttribute("aria-pressed"), "true")
  assert(await lens.evaluate((el) => el.scrollWidth >= 1.95 * el.clientWidth))
  await snapshot("handwriting")
  await lens.tap()
  assert.equal(await lens.getAttribute("aria-pressed"), "false")
  await tap("[data-crossing=close]")
  for (const k of ["clockSeconds", "heroMap", "discoveredCells"])
    assert.deepEqual((await saved())[k], origin[k])
  await walkToStudio(page, tap)
  assert.equal(await bag.count(), 0)
  await tap("[data-opening] [data-action=investigate]")
  const tick = async (secs) => {
    const clock = (await saved()).clockSeconds
    await page.evaluate((s) => (sessionStorage.now = String(Date.now() + s * 1000)), secs)
    await page.waitForFunction((before) => window.saved().clockSeconds > before, clock)
  }
  await page.locator("[data-opening=investigate] progress").waitFor()
  // Autosave every four seconds, just before the five-second pickup.
  await tick(4)
  assert.equal(await bag.count(), 0)
  await page.reload()
  await page.locator("[data-opening=investigate] progress").waitFor()
  assert.equal(await bag.count(), 0)
  await tick(4)
  await bag.waitFor()
  await page.waitForFunction((id) => window.saved().chapter.inventory.includes(id), tag)
  const found = await saved()
  assert.deepEqual(found.chapter.inventory, [paper, tag])
  await beforeMossCleared(page, found)
  await snapshot("found")
  await bag.tap()
  await panel.waitFor()
  await tap('[data-item="item.wire_tag"] .bag-label')
  await page.locator(".tag-note").waitFor()
  await snapshot("inside")
  const rows = () => panel.locator("[data-item]").evaluateAll((list) => list.map((el) => el.dataset.item))
  assert.deepEqual(await rows(), [paper, tag])
  await tap("[data-sort]")
  assert.deepEqual(await rows(), locale.startsWith("fr") ? [tag, paper] : [paper, tag])
  await tap("[data-sort]")
  await tap("dialog[open] [data-paper]")
  await leaflet.locator('[data-road-pin="6"]').waitFor()
  assert.equal(await leaflet.locator("[data-studio-sketch]").count(), 1)
  await snapshot("at-studio")
  await page.keyboard.press("Escape")
  await leaflet.waitFor({ state: "detached" })
  assert(await panel.isVisible())
  assert(await page.locator(".tag-note").isVisible())
  await tap("[data-menu=back]")
  await panel.waitFor({ state: "detached" })
  for (const k of ["clockSeconds", "heroMap", "discoveredCells", "chapter"])
    assert.deepEqual((await saved())[k], found[k])
  await page.reload()
  await bag.tap()
  assert.deepEqual(await rows(), [paper, tag])
  await page.keyboard.press("Escape")
  await panel.waitFor({ state: "detached" })
  await quick.tap()
  await leaflet.waitFor()
  await tap("[data-crossing=close]")
  assert.deepEqual(errors, [])
  console.log(locale, "leaflet, delayed acquisition, bag, sort, modal return and reload passed")
  await page.close()
}
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, url, process.env.CHAPTER_LOCALE || "fr-FR")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
