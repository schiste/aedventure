const { quickStart, walkToStudio, restAtStudio } = require("./chapter-open.cjs")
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
  page.setDefaultTimeout(45000)
  const errors = []
  page.on("pageerror", (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  const grid = page.locator(".grid")
  const cell = (q, r) => grid.locator(`[data-q="${q}"][data-r="${r}"]`)
  const select = (el) => (phone ? el.tap() : el.click())
  const button = (selector) => select(page.locator(selector))
  const selected = (q, r) => cell(q, r).and(grid.locator("[aria-pressed=true]")).waitFor()
  const capture = async (label) => {
    if (process.env.CHAPTER_SHOTS)
      await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, `input-${width}-${label}.png`) })
  }
  const saved = () =>
    page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload))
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
  await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
  await walkToStudio(page, button)
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  const tap = async (el) => (phone ? el.tap() : el.click())
  const at = async (q, r, local) =>
    page.waitForFunction(
      ([q, r, local]) => {
        const s = JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload)
        return s.heroMap.q === q && s.heroMap.r === r && (local == null || s.chapter.field.local === local)
      },
      [q, r, local],
    )
  await at(0, 3)
  const arrival = await hero(0, 3)
  await capture("arrival")
  // The new menu must dismiss without walking through it. Inspect mode
  // should preserve both the actual position and the visible Bubble meter.
  await tap(page.locator("[data-game-menu=open]"))
  const menu = page.locator("dialog[data-game-menu=pause][open]")
  await menu.waitFor()
  await capture("more")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Escape")
  await menu.waitFor({ state: "detached" })
  assert.equal(await page.locator(".journey").count(), 0)
  await tap(page.locator("[data-field=inspect]"))
  assert.equal(await grid.getAttribute("data-inspect"), "true")
  assert(await page.locator("[data-field=threshold]").isVisible())
  await tap(cell(0, 2).locator(":scope > path").first())
  await selected(0, 2)
  await page.locator("[data-field=move]").waitFor()
  await capture("inspect")
  assert.equal((await hero(0, 3)).clockSeconds, arrival.clockSeconds)
  await tap(page.locator("[data-field=inspect]"))
  assert.equal(await grid.getAttribute("data-inspect"), "false")

  // The return from the first neighbour would spend the proving
  // reprieve. Walking arrows must show the quote and leave it unspent.
  await grid.press("Home")
  await selected(0, 3)
  await grid.press("ArrowUp")
  await selected(0, 2)
  const warning = page.locator("[data-field=move].urgent")
  await warning.waitFor()
  assert.match(await warning.innerText(), /Beyond your known limit|Au-delà de ta limite connue/)
  assert(await warning.isEnabled())
  assert.equal(await page.locator(".journey, [data-map-walk]:visible").count(), 0)
  assert.deepEqual(await saved(), arrival)
  await capture("risk")
  const start = await restAtStudio(page, 2)
  await warning.waitFor({ state: "detached" })
  await page.locator("[data-field=move]:not(.urgent)").waitFor()
  console.log("Arrived", arrival.clockSeconds, "safe after", start.clockSeconds - arrival.clockSeconds)
  await grid.press("ArrowUp")
  await at(0, 2)
  assert.equal((await saved()).clockSeconds, start.clockSeconds + 60)
  // With keyboard inspection off, both the first tap and a repeat on
  // the selected hex still need the quoted Walk or Home confirmation.
  const walk = async (r, action) => {
    const before = await saved()
    for (let count = 0; count < 2; count++) {
      await tap(cell(0, r).locator(":scope > path").first())
      await selected(0, r)
      assert.equal(await page.locator(".journey").count(), 0)
      const now = await saved()
      assert.deepEqual(now.heroMap, before.heroMap)
      assert.equal(now.clockSeconds, before.clockSeconds)
    }
    await button("[data-field=" + action + "]")
    await at(0, r)
  }
  await walk(3, "home")
  await walk(2, "move")
  assert.equal((await saved()).clockSeconds, start.clockSeconds + 180)
  await page.keyboard.press("ArrowDown")
  await at(0, 3)
  console.log("Arrow movement and confirmed world targets", width)
  await capture("return")
  await grid.press("Home")
  await page.locator("[data-field=hero]").click()
  const studio = cell(0, 3).locator(":scope > path").first()
  for (let i = 0; i < 8 && (await studio.boundingBox()).width < 315; i++) await grid.press("=")
  const b = await studio.boundingBox()
  const x = b.x + b.width * 0.25,
    y = b.y + b.height * 0.5
  if (phone) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await page.locator("[data-local-move]").waitFor()
  assert.equal(await page.locator(".journey").count(), 0)
  assert.equal((await saved()).clockSeconds, start.clockSeconds + 240)
  await button("[data-local-move]")
  await at(0, 3, 21)
  assert.equal((await saved()).clockSeconds, start.clockSeconds + 250)
  await capture("cart")
  await grid.press("ArrowRight")
  await at(0, 3, 22)
  console.log("Local targeting and movement", width)
  await button("[data-field=detail]")
  const ground = page.locator("dialog[data-ground][open]")
  await ground.locator("canvas[data-ground-art][data-ready=true]").waitFor()
  await tap(ground.locator("[data-local-cell='21']"))
  assert.equal(await page.locator(".journey").count(), 0)
  assert.equal((await saved()).chapter.field.local, 22)
  await select(ground.locator("[data-local-move]"))
  await at(0, 3, 21)
  await page.keyboard.press("ArrowRight")
  await at(0, 3, 22)
  await button("[data-ground-back]")
  await at(0, 3, 22)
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
