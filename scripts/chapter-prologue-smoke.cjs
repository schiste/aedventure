const { quickStart, atStudio, trackMap } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const slot = "aedventure.chapter1.v1"
async function check(browser, url, width, height, locale) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    locale,
    reducedMotion: width === 320 ? "reduce" : "no-preference",
  })
  p.setDefaultTimeout(18000)
  const errors = []
  p.on("pageerror", (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await p.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  const snap = async (name) => {
    await p.waitForTimeout(500)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.CHAPTER_SHOTS)
      await p.screenshot({
        path: path.join(process.env.CHAPTER_SHOTS, "intro-" + width + "-" + name + ".png"),
      })
  }
  const saved = () => p.evaluate((key) => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), slot)
  // Snapshot delivery ends the animation. Export is a separate worker
  // request, so wait for the corresponding durable state before reloading.
  const recorded = (clock) =>
    p.waitForFunction(
      ({ key, clock }) => JSON.parse(JSON.parse(localStorage.getItem(key)).payload).clockSeconds === clock,
      { key: slot, clock },
    )
  const tap = (sel) => p.locator(sel).tap()
  await p.goto(url + "/app/?chapter=1")
  await tap("[data-menu=new]")
  const at = (q, r) => p.locator('.grid [data-q="' + q + '"][data-r="' + r + '"]')
  const sight = (q, r) => at(q, r).getAttribute("data-sight")
  const bresme = p.locator('.world .road[data-at="0"]')
  await bresme.waitFor()
  await p.locator(".world [data-skill=fear]").waitFor()
  assert.equal(await p.locator(".grid [data-hex]").count(), 127)
  assert.equal(await p.locator(".grid [data-sight=clear]").count(), 1)
  assert.equal(await sight(6, 0), "clear")
  assert.equal(await sight(5, 0), "near")
  await snap("road")
  assert.equal((await saved()).chapter.crossing.scaredOfEverything, true)
  await tap("[data-paper]:visible")
  const paper = p.locator("dialog[open] [data-old-map]")
  await paper.waitFor()
  assert.equal(await paper.locator("[data-mark]").count(), 6)
  await snap("map")
  await p.keyboard.press("ArrowLeft")
  await tap("[data-crossing=close]")
  await paper.waitFor({ state: "detached" })
  assert.equal((await saved()).chapter.crossing.at, 0)
  await p.reload()
  await bresme.waitFor()
  assert.equal((await saved()).clockSeconds, 0)
  const sameMap = await trackMap(p)
  let clock = 0
  for (const i of [1, 8, 3, 4, 10, 6]) {
    const pin = p.locator('.grid [data-point="' + i + '"]')
    if (i === 1) await p.keyboard.press("ArrowLeft")
    else await pin.tap()
    clock += 60
    await recorded(clock)
    if (i === 6) break
    await p.locator('.road[data-at="' + i + '"]').waitFor()
    await p.locator("[data-skill=fear]").waitFor()
    const { crossing } = (await saved()).chapter
    assert.equal(crossing.scaredOfEverything, true)
    assert.equal(crossing.at, i)
    assert.equal(await sight(6, 0), "memory")
    if (i === 8) {
      // Adjacent but missing from the carried map. No worker path or UI
      // shortcut should admit it, and tapping the cell must cost nothing.
      assert.equal(crossing.paths[i].includes(11), false)
      assert.equal(await p.locator('[data-go="11"]:enabled').count(), 0)
      await at(3, 2).tap()
      await p.locator("[data-skill=fear].blocked").waitFor()
      await snap("verge")
      assert.equal(await p.locator(".journey").count(), 0)
      assert.equal((await saved()).clockSeconds, clock)
      assert.equal((await saved()).chapter.crossing.at, i)
    }
  }
  await atStudio(p)
  await p.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await p.locator("[data-opening=investigate]").waitFor()
  await sameMap()
  assert.equal(await p.locator("[data-skill=fear]").count(), 0)
  const first = await saved()
  assert.equal(first.clockSeconds, 360)
  assert.equal(first.resources.chorus, 2)
  assert.equal(first.chapter.crossing.scaredOfEverything, false)
  const studioSight = async () => {
    assert.equal(await p.locator(".grid [data-sight=clear]").count(), 7)
    for (const [q, r] of [
      [0, 3],
      [0, 2],
      [1, 2],
      [1, 3],
      [0, 4],
      [-1, 4],
      [-1, 3],
    ])
      assert.equal(await sight(q, r), "clear")
    assert.equal(await sight(6, 0), "memory")
  }
  await studioSight()
  assert.equal(await sight(3, 2), "charted")
  assert(await at(3, 2).getAttribute("data-clue"))
  assert.equal(await sight(-3, 2), "hidden")
  assert.equal(await at(-3, 2).isVisible(), false)
  assert(await p.locator(".terrain-window").evaluate((e) => getComputedStyle(e).clipPath.startsWith("path(")))
  await snap("studio")
  await p.keyboard.press("ArrowDown")
  if (width !== 320) await p.locator(".journey").waitFor()
  await p.locator(".journey").waitFor({ state: "detached" })
  await recorded(420)
  await sameMap()
  const moved = await saved()
  assert.equal(moved.clockSeconds, 420)
  assert.equal(await sight(moved.heroMap.q, moved.heroMap.r), "clear")
  await studioSight()
  await snap("step")
  await p.keyboard.press("ArrowUp")
  await p.locator("[data-opening]").waitFor()
  await recorded(480)
  await p.reload()
  await p.locator("[data-opening=investigate]").waitFor()
  await studioSight()
  assert.equal(await sight(3, 2), "charted")
  assert.deepEqual(errors, [])
  console.log(width, locale, "World, paper, road restriction, mill clue, sight and return passed")
  await p.close()
}
async function upgrade(browser, url, prev) {
  const original = await startStaticAppServer({ directory: prev })
  try {
    const open = async () => {
      const p = await browser.newPage({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })
      await p.addInitScript(() => {
        Date.now = () => 1850000000000
      })
      return p
    }
    const migrate = async (oldPage, selector) => {
      const old = await oldPage.evaluate((k) => localStorage.getItem(k), slot)
      const before = JSON.parse(JSON.parse(old).payload)
      const p = await open()
      await p.addInitScript(({ slot, old }) => localStorage.setItem(slot, old), { slot, old })
      await p.goto(url + "/app/?chapter=1")
      await p.locator(selector).waitFor()
      await p.locator(".world .grid").waitFor()
      assert.equal(await p.locator("[data-prologue], dialog[open]").count(), 0)
      const current = await p.evaluate((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload), slot)
      assert.deepEqual(current.heroMap, before.heroMap)
      assert.deepEqual(current.chapter.crossing.trail, before.chapter.crossing.trail)
      assert.equal(current.clockSeconds, before.clockSeconds)
      assert.equal(current.base.studioRestored, before.base.studioRestored)
      await p.close()
    }
    const entry = original.url + "/app/?chapter=1"
    // Genuine v15 saves from the second illustrated page and the opening
    // at Studio. The retired page buttons are only used on the old build.
    const book = await open()
    await book.goto(entry)
    await book.locator("[data-menu=new]").click()
    await book.locator('[data-prologue="0"] [data-story=next]').click()
    await book.locator('[data-prologue="1"]').waitFor()
    await book.waitForFunction(
      (k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload).chapter.crossing.page === 1,
      slot,
    )
    await migrate(book, '.road[data-at="0"]')
    await book.locator('[data-prologue="1"] [data-story=next]').click()
    await book.locator("[data-crossing=direct]").click()
    await book.locator("[data-opening=investigate]").waitFor()
    await atStudio(book)
    await migrate(book, "[data-opening=investigate]")
    await book.close()
    // Also cover an established Studio on the shorter campaign path.
    const campaign = await open()
    await quickStart(campaign, () => campaign.goto(entry))
    await campaign.locator("[data-crossing=direct]").click()
    await campaign.locator("[data-action=play]").click()
    await campaign.locator("[data-action=restore]").click()
    await campaign.locator("[data-action=recruit]").waitFor()
    await campaign.waitForFunction(
      (k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload).base.studioRestored,
      slot,
    )
    await migrate(campaign, "[data-action=recruit]")
    await campaign.close()
    console.log("Prior release mid-prologue and both Studio openings resumed without restarting")
  } finally {
    original.server.close()
  }
}
async function main() {
  const app = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, app.url, 375, 667, "en")
    await check(browser, app.url, 320, 568, "fr")
    if (process.env.CHAPTER_PREVIOUS_BUILD)
      await upgrade(browser, app.url, process.env.CHAPTER_PREVIOUS_BUILD)
  } finally {
    await browser?.close()
    app.server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
