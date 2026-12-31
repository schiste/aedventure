const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only interfere with transport and storage. All progress is earned through
// the worker. A retry should never depend on mutating a save by hand.
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      locale: "fr",
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
    })
    page.setDefaultTimeout(9000)
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    const entry = url + "/app/"
    const tap = (selector) => page.locator(selector).tap()
    const open = async (id) => {
      await tap(id === "town" ? "[data-local=town]" : "[data-tool=journal]")
    }
    const saved = () =>
      page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload))
    await quickStart(page, () => page.goto(entry))
    await walkToStudio(page, tap)
    await tap("[data-action=play]")
    await tap("[data-action=restore]")
    await page.locator("[data-action=recruit]").waitFor()
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).base
          .studioRestored,
    )
    const before = await saved()
    await page.route(/\/town-[^/]+\.js$/, (route) => route.abort(), { times: 1 })
    await open("town")
    await tap("[data-retry=leave]")
    await open("reels")
    await page.locator(".portable").waitFor()
    await tap("[data-close]")
    await open("town")
    const retry = "[data-retry=area]"
    await page.locator(retry).waitFor()
    await page.setViewportSize({ width: 844, height: 390 })
    // A disconnected retry leaves the game open. So does a full save slot.
    await page.route(
      (u) => u.href === entry,
      (route) => route.abort(),
      { times: 1 },
    )
    await tap(retry)
    const status = page.locator(".area-recovery [role=status]")
    await status.filter({ hasText: /connexion/ }).waitFor()
    await page.evaluate(() => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key === "aedventure.game.save") throw new DOMException("Test quota", "QuotaExceededError")
        return write.call(this, key, value)
      }
      window.allowWrites = () => {
        Storage.prototype.setItem = write
      }
    })
    await tap(retry)
    await status.filter({ hasText: /stockage/ }).waitFor()
    await page.evaluate(() => window.allowWrites())
    await tap(retry)
    await page.locator(".tw-root").waitFor()
    const after = await saved()
    assert.equal(after.campaign.scene, before.campaign.scene)
    assert.equal(after.campaign.cycle, before.campaign.cycle)
    assert.equal(after.campaign.memory, before.campaign.memory)
    assert(after.base.studioRestored)
    assert.equal(await page.locator("main").getAttribute("lang"), "fr")
    // This navigation marker is for one recovery, never a permanent reroute.
    await page.reload()
    await page.locator("[data-action=recruit]").waitFor()
    assert.equal(await page.locator(".tw-root").count(), 0)
    // Transfer the same check to a different area, a stylesheet failure,
    // a second language and a desktop user switching directly between doors.
    await page.setViewportSize({ width: 1280, height: 800 })
    await tap("[data-tool=more]")
    await tap("[data-tool=language]")
    await page.route(/\/region-[^/]+\.css$/, (route) => route.abort(), { times: 1 })
    await tap("[data-local=region]")
    await page.locator(retry).waitFor()
    await tap("[data-tool=journal]")
    await page.locator(".portable").waitFor()
    await tap("[data-close]")
    await tap("[data-local=region]")
    await tap(retry)
    await page.locator(".rg[data-region-site='0'] .rg-credit").waitFor()
    assert.equal(await page.locator(".grid [data-hex]").count(), 127)
    assert.equal(await page.locator(".grid [data-site]").count(), 10)
    assert.equal(await page.locator(".grid [data-site='7']").count(), 0, "Tours lies beyond the grid")
    assert.equal(await page.locator("main").getAttribute("lang"), "en")
    assert.equal((await saved()).campaign.scene, before.campaign.scene)
    assert.deepEqual(errors, [])
    console.log("Blocked panel, exit, offline retry, failed save and one-shot recovery passed")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
