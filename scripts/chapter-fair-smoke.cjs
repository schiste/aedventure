// Restore council decisions made by chapter-fair.cjs. Tests must
// never expect the same hour of growth to produce identical field finds.
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { loadRuntime } = require("./chapter-depths-outposts.cjs")
const { check } = require("./chapter-fair.cjs")
async function review(browser, url, records, width, height, locale) {
  const label = width + "-" + locale
  const mobile = width < 760
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    locale,
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(15200)
  const errors = []
  page.on("pageerror", (error) => errors.push(String(error)))
  const tap = (selector) => (mobile ? page.locator(selector).tap() : page.locator(selector).click())
  const photo = (tag) =>
    !process.env.CHAPTER_SHOTS
      ? null
      : page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, "fair-" + tag + "-" + label + ".png") })
  try {
    await page.addInitScript((records) => {
      const slot = "aedventure.chapter1.grotto"
      const tag = location.hash.slice(1)
      if (!sessionStorage.getItem(tag) && records[tag]) {
        sessionStorage.setItem(tag, "loaded")
        localStorage.setItem(slot, JSON.stringify({ at: Date.now(), payload: records[tag] }))
      }
      window.game = () => JSON.parse(JSON.parse(localStorage.getItem(slot)).payload)
    }, records)
    const open = (name) => page.goto(url + "/app/?chapter=1&tour=" + name + "#" + name)
    const fits = async (sel) => {
      const el = page.locator(sel)
      await el.scrollIntoViewIfNeeded()
      const b = await el.boundingBox()
      assert(
        b && b.x >= 0 && b.x + b.width <= width + 0.2 && b.y >= 0 && b.y + b.height <= height + 0.2,
        JSON.stringify({ sel, b }),
      )
      assert(b.height >= 43.8, sel + " comfortable touch target")
    }
    await open("waiting")
    await tap("[data-local=town]")
    await page.locator("[data-visitors]").waitFor()
    assert(
      !(await page.evaluate(() =>
        performance.getEntriesByType("resource").some((r) => /fair-.*\.webp/.test(r.name)),
      )),
    )
    const inspect = async (tag) => {
      await page.locator(".fair-entry img").evaluate((i) => i.decode())
      await page.locator(".fair-entry").scrollIntoViewIfNeeded()
      assert(await page.locator(".within").evaluate((el) => el.clientWidth >= el.scrollWidth))
      await photo(tag)
    }
    await tap("[data-hearings] > summary")
    const answer = "[data-hearing-answer='1']"
    await fits(answer)
    await tap(answer)
    await page.waitForFunction(() => window.game().chapter.hearings.receipts.length === 1)
    await page.locator("[data-hearings] [role=status]").waitFor()
    await tap("[data-hearings] > summary")
    await tap("[data-visitors] > summary")
    await inspect("opening")
    const make = async (n) => {
      const selector = "[data-fair-pick='" + (n % 2) + "']"
      await fits(selector)
      await tap(selector)
      await page.waitForFunction((n) => window.game().chapter.fair.receipts.length === n + 1, n)
      await page.locator("[data-receipt='" + n + "']").waitFor()
    }
    await make(0)
    await inspect("outcome")
    await tap("[data-fair-next]")
    await make(1)
    await page.reload()
    await tap("[data-bag]")
    await tap("[data-item='item.fair_book'] .bag-label")
    await page.locator("[data-register] [data-receipt='1']").waitFor()
    await tap("[data-fair-page=prev]")
    await page.locator("[data-register] [data-receipt='0']").waitFor()
    await photo("bag")
    await tap("[data-fair-page=next]")
    await tap("[data-menu=back]")
    await open("after15")
    await tap("[data-local=town]")
    await tap("[data-visitors] > summary")
    await inspect("judge")
    const bag = await page.locator(".pockets").boundingBox()
    const arrows = await page.locator("[data-field=inspect]").boundingBox()
    assert(bag && arrows)
    assert(bag.y + bag.height <= arrows.y || bag.x + bag.width <= arrows.x, JSON.stringify({ bag, arrows }))
    await make(16)
    await open("after31")
    await tap("[data-bag]")
    await tap("[data-item='item.fair_book'] .bag-label")
    await page.locator("[data-register] [data-receipt='31']").waitFor()
    await page.locator(".fair-entry img").evaluate((el) => el.decode())
    await page.locator(".fair-entry").scrollIntoViewIfNeeded()
    await photo("last")
    assert.equal(await page.locator("[data-fair-page=next]").isDisabled(), true)
    assert.deepEqual(errors, [])
    console.log("Council decisions, both sets of paintings, lazy delivery and register", label)
  } catch (e) {
    await photo("issue")
    console.error(errors, (await page.locator("body").innerText()).slice(-400))
    throw e
  } finally {
    await page.close()
  }
}
async function run() {
  const records = check(await loadRuntime())
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await review(browser, url, records, 320, 568, "fr")
    await review(browser, url, records, 1366, 768, "en")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
