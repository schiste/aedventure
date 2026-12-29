const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Play through the first ceiling without injecting currency, changing a
// save, opening the admin menu or hard-coding the field conversion rate.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  const fr = process.argv.includes("--fr")
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
      locale: fr ? "fr-FR" : "en-US",
    })
    const errors = []
    page.on("pageerror", (err) => {
      errors.push(err.message)
      console.error(err.message)
    })
    page.setDefaultTimeout(16000)
    await page.addInitScript(() => {
      sessionStorage.now ||= String(Date.now())
      Date.now = () => Number(sessionStorage.now)
      window.saved = () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload)
    })
    const saved = () => page.evaluate(() => window.saved())
    const tap = (sel) => page.locator(sel).tap()
    const act = (id) => tap("[data-action=" + id + "]")
    const stocks = () => tap("[data-tool=stocks]")
    const orders = () => tap("[data-tool=orders]")
    const threshold = page.locator("[data-field=threshold]")
    const link = page.locator("[data-unlock=storage]")
    const timer = page.locator("[data-storage-wait]")
    const storage = page.locator("[data-action=storage]")
    const advance = (seconds) =>
      page.evaluate((t) => {
        sessionStorage.now = String(Date.now() + t * 1000)
      }, seconds)
    const away = async (times = 1) => {
      for (let i = 0; i < times; i++) {
        await advance(3600)
        await tap(".report [data-return=continue]")
      }
    }
    const tick = async () => {
      const old = (await saved()).clockSeconds
      await advance(4.25) // Cross the autosave threshold while still online.
      await page.waitForFunction((t) => window.saved().clockSeconds > t, old)
    }
    const check = async (label, control, focus = false) => {
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        label + " page width",
      )
      assert(
        await page.locator(".within").evaluate((el) => el.scrollWidth <= el.clientWidth),
        label + " sheet width",
      )
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, "town-" + label + ".jpg") })
      if (!control) return
      if (focus) assert(await control.evaluate((n) => document.activeElement === n), label + " focus")
      assert(
        await control.evaluate((n) => {
          const r = n.getBoundingClientRect()
          return (
            r.height >= 44 && n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        }),
        label + " centre hit",
      )
    }
    const story = process.argv.includes("--story")
    if (story) {
      // A first visit can hit the limit even before starting the Studio
      // repairs. The shortcut must land on the current work order.
      await page.goto(url + "/app/?chapter=1")
      await tap("[data-menu=new]")
      await walkToStudio(page, tap)
      const task = (id) => page.locator("[data-opening] [data-action=" + id + "]")
      const until = async (id) => {
        for (let i = 0; i < 12 && !(await task(id).isVisible()); i++) await tick()
        assert(await task(id).isVisible(), id)
      }
      const job = async (id) => {
        await until(id)
        const before = await page.evaluate(() => JSON.stringify(window.saved()))
        await task(id).tap()
        await page.waitForFunction((old) => JSON.stringify(window.saved()) !== old, before)
      }
      for (const id of ["investigate", "explore", "clean"]) await job(id)
      await until("gatherStone")
      await away(12)
      await stocks()
      await check("before-stone", link)
      await link.tap()
      await check("stone", task("gatherStone"), true)
      for (const id of ["gatherStone", "restore", "chorus"]) await job(id)
      for (let i = 0; i < 12 && !(await task("firePit").isVisible()); i++) {
        if (await task("gatherStone").isVisible()) await job("gatherStone")
        await tick()
      }
      await job("firePit")
      await job("vibes")
      await away(5)
      await job("bass")
      for (
        let i = 0;
        i < 12 && ((await task("recruit").isDisabled()) || (await saved()).resources.bassline < 90);
        i++
      )
        await away()
      assert(await task("recruit").isEnabled())
    } else {
      await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
      await walkToStudio(page, tap)
      await act("play")
      await act("restore")
      await away(11)
      // The first invitation is tied to the Studio. The shortcut must
      // explain the return trip, never march the hero back to buy it.
      const move = async (key, r) => {
        await page.locator(".field .grid").press(key)
        await page.waitForFunction(
          (row) => window.saved().heroMap.q === 0 && window.saved().heroMap.r === row,
          r,
        )
      }
      await move("ArrowUp", 2)
      await stocks()
      await check("away")
      assert.match(await timer.innerText(), fr ? /Rentre au Studio/ : /Return to Studio/)
      assert.equal(await link.count(), 0)
      await orders()
      assert.match(await timer.innerText(), fr ? /Rentre au Studio/ : /Return to Studio/)
      assert.equal(await page.locator("[data-unlock=gather]").count(), 0)
      assert.equal((await saved()).heroMap.r, 2)
      await tap("[data-close]")
      await move("ArrowDown", 3)
    }
    const first = await saved()
    assert.equal(first.resources.bassline, 90)
    assert.equal(first.resources.basslineCap, 90)
    assert.equal(first.bubble.stabilizedRing, 3)
    const capMessage = fr ? "Limite de stock" : "Storage limit"
    assert.equal(await threshold.innerText(), capMessage)
    await stocks()
    await check("pre", link)
    const capacity = await page.locator("[data-field=capacity]").innerText()
    const cost = Number(capacity.match(/4 · ([0-9.,]+)/)?.[1].replace(",", "."))
    assert(cost > 90 && cost <= 150, capacity)
    assert.match(capacity, /90$/)
    await link.tap()
    await check("recruit", page.locator("[data-action=recruit]"), true)
    assert.equal((await saved()).chapter.crewArrival, 0)
    await act("recruit")
    await page.waitForFunction(() => window.saved().chapter.crewArrival > 0)
    await stocks()
    assert.match(await timer.innerText(), /6 s/)
    assert.equal(await link.count(), 0)
    await check("pending")
    await orders()
    assert.equal(await page.locator("[data-unlock=gather]").count(), 0)
    await tick()
    assert.match(await timer.innerText(), /2 s/)
    await check("waiting")
    await stocks()
    await tick()
    assert.equal((await saved()).roster.totalCrew, 2)
    assert.equal(await timer.count(), 0)
    await link.tap()
    await check("chorus", storage, true)
    if (!story || (await saved()).resources.chorus < 2) {
      assert.equal(await storage.getAttribute("aria-disabled"), "true")
      assert.match(await storage.innerText(), fr ? /Chœur dans \d+ s/ : /Chorus in \d+ s/)
      await page.keyboard.press("Enter")
    }
    await tick()
    assert.equal((await saved()).crystalCircle.storageLevel, 0)
    await away(2)
    await stocks()
    await check("stocks", link)
    await link.tap()
    await check("storage", storage, true)
    assert(await storage.isEnabled())
    assert.match(await storage.innerText(), fr ? /20 Basses \+ 2 Chœur/ : /20 Bassline \+ 2 Chorus/)
    const before = await saved()
    assert.equal(before.crystalCircle.storageLevel, 0)
    assert.equal(before.resources.bassline, 90)
    assert.deepEqual(before.heroMap, first.heroMap)
    await storage.tap()
    await page.waitForFunction(() => window.saved().crystalCircle.storageLevel === 1)
    const paid = await saved()
    assert.equal(paid.resources.bassline, 70)
    assert.equal(paid.resources.chorus, before.resources.chorus - 2)
    await tick()
    assert.equal((await saved()).resources.basslineCap, 150)
    await away(2)
    await stocks()
    assert.equal((await saved()).bubble.stabilizedRing, 3)
    assert.notEqual(await threshold.innerText(), capMessage)
    assert.equal(await link.count(), 0)
    await check("expanded")
    await away(2)
    assert.equal((await saved()).bubble.stabilizedRing, 4)
    await orders()
    await tap("[data-unlock=gather]")
    await check("flywheel", page.locator("[data-action=flywheel]"), true)
    assert.equal((await saved()).chapter.automation, false)
    await page.reload()
    await stocks()
    const final = await saved()
    assert.equal(final.crystalCircle.storageLevel, 1)
    assert.equal(final.bubble.stabilizedRing, 4)
    assert.deepEqual(final.heroMap, first.heroMap)
    assert.equal(final.chapter.orders, "watch")
    await check("ring4")
    // Only the player's explicit choices unlock the longer shift. Fill
    // each new bank and check the link follows the changing quote.
    await orders()
    await tap("[data-unlock=gather]")
    await act("flywheel")
    await act("gather")
    await page.waitForFunction(() => window.saved().chapter.orders === "gather")
    for (let level = 1; level <= 4; level++) {
      await away()
      await stocks()
      const current = await saved()
      assert.equal(current.resources.bassline, current.resources.basslineCap)
      assert.equal(current.crystalCircle.storageLevel, level)
      if (current.bubble.stabilizedRing === 6) break
      await check("cap-" + level, link)
      const quote = await page.locator("[data-field=capacity]").innerText()
      assert(quote.includes(String(current.bubble.stabilizedRing + 1) + " · "), quote)
      assert(quote.endsWith(String(current.resources.basslineCap)), quote)
      await link.tap()
      await storage.tap()
      await page.waitForFunction((lvl) => window.saved().crystalCircle.storageLevel === lvl, level + 1)
    }
    const full = await saved()
    assert.equal(full.bubble.stabilizedRing, 6)
    assert.equal(await threshold.innerText(), fr ? "Portée maximale" : "Full reach")
    assert.equal(await link.count(), 0)
    assert.deepEqual(full.heroMap, first.heroMap)
    await check("ring6")
    assert.deepEqual(errors, [])
    console.log(
      "The Studio storage path reached ring 4 at",
      cost,
      "Bassline and covered all six after",
      full.crystalCircle.storageLevel,
      "upgrades",
    )
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
