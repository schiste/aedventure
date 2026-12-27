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
  await p.locator('[data-prologue="0"]').waitFor()
  await snap("caves")
  await tap("[data-story=next]")
  await p.locator("[data-old-map]").waitFor()
  assert.equal(await p.locator("[data-mark]").count(), 6)
  await snap("map")
  await p.reload()
  await p.locator('[data-prologue="1"]').waitFor()
  assert.equal((await saved()).clockSeconds, 0)
  await tap("[data-story=next]")
  await p.locator("[data-skill=fear]").waitFor()
  await snap("road")
  assert.equal((await saved()).chapter.crossing.scaredOfEverything, true)
  await tap("[data-paper]")
  await p.locator("dialog[open] [data-old-map]").waitFor()
  await p.keyboard.press("ArrowLeft")
  await p.keyboard.press("Escape")
  await p.locator(".ink-reader").waitFor({ state: "detached" })
  assert.equal((await saved()).chapter.crossing.at, 0)
  for (const i of [1, 8, 3, 4, 10, 6]) {
    const pin = p.locator('[data-point="' + i + '"]')
    if (i === 1) await p.keyboard.press("ArrowLeft")
    else await pin.tap()
    await p.locator('.road[data-at="' + i + '"]').waitFor()
    if (i === 8) assert(await p.locator('[data-point="11"]').isDisabled(), "Unmarked crossing allowed")
  }
  await tap("[data-crossing=enter]")
  await p.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await p.locator("[data-opening=investigate]").waitFor()
  await p.waitForFunction(
    (k) => !JSON.parse(JSON.parse(localStorage.getItem(k)).payload).chapter.crossing.active,
    slot,
  )
  const first = await saved()
  assert.equal(first.clockSeconds, 360)
  assert.equal(first.resources.chorus, 2)
  assert.equal(first.chapter.crossing.scaredOfEverything, false)
  const at = (q, r) => p.locator('.grid [data-q="' + q + '"][data-r="' + r + '"]')
  const sight = (q, r) => at(q, r).getAttribute("data-sight")
  assert.equal(await p.locator(".grid [data-sight=clear]").count(), 1)
  assert.equal(await p.locator(".grid [data-sight=near]").count(), 6)
  assert.equal(await sight(0, 3), "clear")
  assert.equal(await sight(0, 4), "near")
  assert.equal(await sight(3, 2), "charted")
  assert(await at(3, 2).getAttribute("data-clue"))
  assert.equal(await sight(-3, 2), "hidden")
  assert.equal(await at(-3, 2).isVisible(), false)
  assert(await p.locator(".terrain-window").evaluate((e) => getComputedStyle(e).clipPath.startsWith("path(")))
  await snap("studio")
  await p.keyboard.press("ArrowDown")
  await p.locator(".journey").waitFor()
  await p.locator(".journey").waitFor({ state: "detached" })
  await recorded(420)
  const moved = await saved()
  assert.equal(moved.clockSeconds, 420)
  assert.equal(await sight(moved.heroMap.q, moved.heroMap.r), "clear")
  assert.equal(await sight(0, 3), "near")
  await snap("step")
  await p.keyboard.press("ArrowUp")
  await p.locator("[data-opening]").waitFor()
  await recorded(480)
  await p.reload()
  await p.locator('[data-sight="clear"]').waitFor()
  assert.equal(await sight(3, 2), "charted")
  assert.deepEqual(errors, [])
  console.log(width, locale, "Pages, road restriction, mill clue, sight and return passed")
  await p.close()
}
async function upgrade(browser, url, prev) {
  const original = await startStaticAppServer({ directory: prev })
  try {
    const p = await browser.newPage({ viewport: { width: 375, height: 667 } })
    await p.addInitScript(() => {
      Date.now = () => 1850000000000
    })
    await p.goto(original.url + "/app/?chapter=1")
    await p.locator("[data-crossing=direct]").click()
    await p.locator("[data-action=play]").click()
    await p.locator("[data-action=restore]").click()
    await p.locator("[data-action=recruit]").waitFor()
    const old = await p.evaluate((k) => localStorage.getItem(k), slot)
    assert.equal(JSON.parse(JSON.parse(old).payload).base.studioRestored, true)
    await p.addInitScript(({ slot, old }) => localStorage.setItem(slot, old), { slot, old })
    await p.goto(url + "/app/?chapter=1")
    await p.locator("[data-action=recruit]").waitFor()
    assert.equal(await p.locator("[data-prologue], [data-opening], dialog[open]").count(), 0)
    const current = await p.evaluate((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload), slot)
    assert.equal(current.base.studioRestored, true)
    assert.equal(current.clockSeconds, 360)
    console.log("Prior release restored Studio without restarting")
    await p.close()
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
