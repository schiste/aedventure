const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only interfere with transport and storage. All progress is earned through
// the worker. A retry should never depend on mutating a save by hand.
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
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
    const entry = url + "/app/?chapter=1"
    const tap = (selector) => page.locator(selector).tap()
    const open = async (id) => {
      await tap(".more-nav")
      await tap(".mobile-menu [data-place=" + id + "]")
    }
    const saved = () =>
      page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).payload))
    await page.goto(entry)
    await page.locator("[data-crossing=direct]").click()
    await tap("[data-action=play]")
    await tap("[data-action=restore]")
    await page.locator("[data-action=recruit]").waitFor()
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).payload).base.studioRestored,
    )
    const before = await saved()
    await page.route(/\/town-[^/]+\.js$/, (route) => route.abort(), { times: 1 })
    await open("town")
    await tap("[data-retry=leave]")
    await open("reels")
    await page.locator(".portable").waitFor()
    await tap(".passage .leave")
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
        if (key === "aedventure.chapter1.v1") throw new DOMException("Test quota", "QuotaExceededError")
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
    assert.equal(after.chapter.scene, before.chapter.scene)
    assert.equal(after.chapter.cycle, before.chapter.cycle)
    assert.equal(after.chapter.memory, before.chapter.memory)
    assert(after.base.studioRestored)
    assert.equal(await page.locator("main").getAttribute("lang"), "fr")
    // This navigation marker is for one recovery, never a permanent reroute.
    await page.reload()
    await page.locator("[data-action=recruit]").waitFor()
    assert.equal(await page.locator(".tw-root").count(), 0)
    // Transfer the same check to a different area, a stylesheet failure,
    // a second language and a desktop user switching directly between doors.
    await page.setViewportSize({ width: 1280, height: 800 })
    await tap(".tools button:first-of-type")
    await page.route(/\/region-[^/]+\.css$/, (route) => route.abort(), { times: 1 })
    await tap(".docks [data-place=region]")
    await page.locator(retry).waitFor()
    await tap(".passage [data-place=reels]")
    await page.locator(".portable").waitFor()
    await tap(".passage [data-place=region]")
    await tap(retry)
    await page.locator(".rg-pin").first().waitFor()
    assert.equal(await page.locator(".rg-hex").count(), 127)
    assert.equal(await page.locator(".rg-pin").count(), 10)
    assert.equal(await page.locator(".rg-pin[data-site='7']").count(), 0, "Tours lies beyond the grid")
    assert.equal(
      await page
        .locator(".rg-pin")
        .first()
        .evaluate((el) => getComputedStyle(el).position),
      "absolute",
    )
    assert.equal(await page.locator("main").getAttribute("lang"), "en")
    assert.equal((await saved()).chapter.scene, before.chapter.scene)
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
