const { quickStart, walkToStudio } = require("./chapter-open.cjs")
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
  page.setDefaultTimeout(15000)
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
  const inspect = async (q, r, ...keys) => {
    if (phone) await cell(q, r).tap()
    else for (const key of keys) await grid.press(key)
    await selected(q, r)
  }
  const capture = async (label) => {
    if (process.env.CHAPTER_SHOTS)
      await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, `roam-${width}-${label}.png`) })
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
  const go = async (q, r, action = "move") => {
    const command = page.locator(`[data-field="${action}"]`)
    await command.waitFor()
    assert(await command.isEnabled())
    await select(command)
    // Wait for the worker's durable export before navigating away.
    await page.waitForFunction(
      ([q, r]) => {
        const record = JSON.parse(localStorage.getItem("aedventure.chapter1.grotto"))
        const { heroMap } = JSON.parse(record.payload)
        return heroMap.q === q && heroMap.r === r
      },
      [q, r],
    )
    return hero(q, r)
  }
  // Keep the idle clock still. Only an explicit journey can spend game time.
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  await quickStart(page, () => page.goto(url + "/app/?chapter=1"), true)
  await walkToStudio(page, button)
  const paint = page.locator("canvas[data-terrain-art][data-ready=true]")
  await paint.waitFor()
  await selected(0, 3)
  const start = await hero(0, 3)
  if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
  await inspect(6, 0, "End")
  await page.locator(".here[data-index='87']").waitFor()
  assert.equal((await hero(0, 3)).clockSeconds, start.clockSeconds)
  await inspect(0, 3, "Home")
  await inspect(0, 2, "ArrowUp")
  await capture("preview")
  const first = await go(0, 2)
  assert.equal(first.clockSeconds - start.clockSeconds, 60)
  await page.reload()
  await paint.waitFor()
  await selected(0, 2)
  assert.equal((await hero(0, 2)).clockSeconds, first.clockSeconds)
  await capture("reloaded")
  if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
  await inspect(1, 2, "ArrowRight")
  const second = await go(1, 2)
  assert.equal(second.clockSeconds - first.clockSeconds, 60)
  const home = await go(0, 3, "home")
  assert.equal(home.roster.heroAssigned, true)
  await selected(0, 3)
  await capture("home")

  // The local step changes the Studio's 500 m position, never the world hex.
  await button("[data-field=detail]")
  const ground = page.locator("dialog[data-ground][open]")
  await ground.locator("canvas[data-ground-art][data-ready=true]").waitFor()
  assert.match(await ground.locator("[data-ground-scale]").textContent(), /500\s*m/)
  const row = ground.locator("[data-local-cell][data-local-row='0']")
  assert.equal(await row.count(), 6)
  const before = (await saved()).chapter.field.local
  await select(row.nth(1))
  assert.equal(await row.nth(1).getAttribute("aria-pressed"), "true")
  assert.deepEqual((await saved()).chapter.field.local, before)
  await button("[data-local-move]")
  await page.waitForFunction((previous) => {
    const record = JSON.parse(localStorage.getItem("aedventure.chapter1.grotto"))
    const { local } = JSON.parse(record.payload).chapter.field
    return local != null && JSON.stringify(local) !== previous
  }, JSON.stringify(before))
  await hero(0, 3)
  await capture("local")
  await button("[data-ground-back]")
  await ground.waitFor({ state: "hidden" })
  await selected(0, 3)

  // Admin sight is intentionally transient. Re-enable the test overlay
  // after the reload so this verifies the actual cliff, not a fogged hit.
  if ((await cell(-3, 4).getAttribute("data-sight")) === "hidden") {
    await button("[data-game-menu=open]")
    for(const action of ["settings","admin","reveal","back","back","resume"])
      await button("[data-menu="+action+"]")
    await cell(-3,4).and(grid.locator('[data-sight="clear"]')).waitFor()
  }
  if (phone) await button("[data-field=zoom]")
  await inspect(-3, 4, "ArrowDown", "ArrowLeft", "ArrowLeft")
  const cliff = cell(-3, 4)
  assert.equal(await cliff.getAttribute("data-terrain"), "tile.mountain_wall")
  assert.equal(await page.locator("[data-field=move]:visible:enabled").count(), 0)
  await hero(0, 3)
  await capture("cliff")
  assert.deepEqual(errors, [])
  console.log("World and local walks passed", width, locale)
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
