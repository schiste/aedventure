const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

async function check(browser, url, width, height, locale) {
  const phone = width < 760
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    locale,
  })
  page.setDefaultTimeout(30000)
  const errors = []
  page.on("pageerror", (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  const grid = page.locator(".grid")
  const cell = (q, r) => grid.locator(`[data-q="${q}"][data-r="${r}"]`)
  const select = (el) => (phone ? el.tap() : el.press("Enter"))
  const button = (selector) => select(page.locator(selector))
  const selected = (q, r) => cell(q, r).and(grid.locator("[aria-pressed=true]")).waitFor()
  const capture = async (label) => {
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, `zoom-${width}-${label}.png`) })
  }
  const saved = () =>
    page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload))
  const hero = async (q, r) => {
    const state = await saved()
    assert.deepEqual(state.heroMap, { q, r })
    assert.equal(state.roster.totalCrew, 0)
    assert.equal(state.objectives.recruitmentEnabled, false)
    return state
  }
  // Keep the idle clock still. Only an explicit journey can spend game time.
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  await quickStart(page, () => page.goto(url + "/app/"), true)
  await walkToStudio(page, button)
  const paint = page.locator("canvas[data-terrain-art][data-ready=true]")
  await paint.waitFor()
  await selected(0, 3)
  const start = await hero(0, 3)

  const studio = cell(0, 3).locator(":scope > path").first()
  const bounds = () => studio.boundingBox()
  const scale = () => grid.locator(".field-scale text").textContent()
  const neighbourhood = cell(0, 3).locator("[data-neighbourhood]")
  const names = grid.locator("[data-osm]")
  assert.equal(await names.count(), 0)
  assert.equal(await neighbourhood.count(), 0)
  assert.equal(await scale(), "3 km")
  assert.equal(await grid.locator("[data-settlement]").count(), 8)
  await capture("world")
  if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
  const grow = () => (phone ? grid.press("=") : button("[data-field=closer]"))
  for (let i = 0; i < 9 && (await bounds()).width < 160; i++) await grow()
  await page.locator("canvas[data-fine-art][data-fine-ready=true]").waitFor({ state: "attached" })
  assert.equal(await neighbourhood.count(), 0)
  assert.equal(await grid.locator('[data-osm][data-kind="hamlet"]').count(), 0)
  await capture("town")
  for (let i = 0; i < 4 && !(await neighbourhood.count()); i++) await grow()
  assert((await bounds()).width < 315, "A zoom step skipped the first local tier")
  assert.equal(await grid.locator("[data-neighbourhood]").count(), 25)
  assert((await grid.locator('[data-sites-for="0"] .site-hit').count()) > 0)
  assert.equal(await grid.locator("[data-survey-source]").count(), 0)
  for (let i = 0; i < 5 && (await bounds()).width < 315; i++) await grow()
  await neighbourhood.waitFor({ state: "attached" })
  await names.first().waitFor({ state: "attached" })
  assert.equal(await scale(), "500 m")
  assert.equal(await grid.locator("[data-neighbourhood]").count(), 25)
  assert.equal(await grid.locator("[data-settlement]").count(), 0)
  assert((await grid.locator("[data-poi]").count()) >= 9)
  const b = await bounds()
  const x = b.x + b.width * 0.25,
    y = b.y + b.height * 0.5
  if (phone) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await grid.locator(".sub-selected").waitFor()
  await page.locator("[data-local-move]").waitFor()
  const before = await hero(0, 3)
  assert.equal(start.clockSeconds, before.clockSeconds)
  assert.equal(start.campaign.field.local, before.campaign.field.local)
  // Admin reveals the illustration only. Neither zoom nor a preview
  // should write the 25 parents or their known sites to this save.
  assert.deepEqual(before.campaign.discovery, start.campaign.discovery)
  const studioSites = (state) => state.campaign.discovery?.located?.filter(([address]) => address < 46) ?? []
  assert.deepEqual(studioSites(before), [])
  await page.waitForTimeout(360)
  await capture("lane")
  await button("[data-local-move]")
  await page.waitForFunction(
    () =>
      JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.field
        .local === 21,
  )
  const arrival = await hero(0, 3)
  assert.equal(arrival.clockSeconds - start.clockSeconds, 10)
  assert.deepEqual(studioSites(arrival), [[21, "walk"], [22, "walk"]])
  await page.waitForTimeout(300)
  await capture("arrived")
  for (let i = 0; i < 6 && (await bounds()).width > 107; i++) await grid.press("-")
  assert.equal(await neighbourhood.count(), 0)
  assert.equal(await names.count(), 0)
  assert.equal(await scale(), "3 km")
  await selected(0, 3)
  assert.equal((await hero(0, 3)).campaign.field.local, 21)
  await capture("back")
  // One coarse wheel detent must not jump past town scale. Reverse it
  // before the off-centre pinch to keep that test's original anchor.
  const atRest = (await bounds()).width
  const wheel = (deltaY) => grid.dispatchEvent("wheel", { deltaY, clientX: width / 2, clientY: height / 2 })
  await wheel(-600)
  const ratio = (await bounds()).width / atRest
  assert(ratio > 1 && ratio < 1.19)
  await wheel(600)
  assert(Math.abs((await bounds()).width - atRest) < 0.1)
  if (phone && browser.browserType().name() === "chromium") {
    // Dispatch touch through the browser so that pointer capture, mobile
    // click synthesis and the off-centre pinch anchor all participate.
    const input = await page.context().newCDPSession(page)
    const b = await bounds()
    const mid = [Math.round(b.x + b.width / 2) + 27, Math.round(b.y + b.height / 2) - 5]
    const gesture = (type, span = 0) =>
      input.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: span
          ? [-1, 1].map((sign, id) => ({ x: mid[0] + span * sign, y: mid[1], id: id + 1 }))
          : [],
      })
    await gesture("touchStart", 35)
    for (const gap of [48, 70, 90, 110]) await gesture("touchMove", gap)
    await gesture("touchEnd")
    await page.waitForFunction(
      () => document.querySelector('[data-site="0"] > path').getBoundingClientRect().width > 250,
    )
    const after = await bounds()
    const ratio = after.width / b.width
    assert(Math.abs(after.x + after.width / 2 - mid[0] - (b.x + b.width / 2 - mid[0]) * ratio) < 2)
    assert.equal((await hero(0, 3)).clockSeconds, arrival.clockSeconds)
    await input.detach()
  }
  assert.deepEqual(errors, [])
  console.log("Continuous zoom and local travel passed", width, locale)
  await page.close()
}

async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, url, 375, 667, "en")
    await check(browser, url, 1366, 768, "fr")
  } finally {
    await browser?.close()
    server.close()
  }
}

run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
