// Restore real field recordings made by chapter-soundcheck.cjs. Tests must
// never expect the same hour of growth to produce identical field finds.
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { loadRuntime } = require("./chapter-depths-outposts.cjs")
const { check } = require("./chapter-soundcheck.cjs")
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
      : page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, "tour-" + tag + "-" + label + ".png") })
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
    await open("venue")
    await page.locator("[data-room='24869'] [data-soundcheck=voice]").waitFor()
    await fits("[data-soundcheck=voice]")
    await photo("venue")
    await tap("[data-soundcheck=bass]")
    await page.waitForFunction(() => window.game().chapter.recorder.rooms?.length === 1)
    await page.reload()
    await page.locator("[data-room='24869']").waitFor()
    assert.equal(await page.locator("[data-soundcheck]").count(), 0)
    await open("home")
    const book = async () => {
      await tap("[data-bag]")
      await tap("[data-menu=hero]")
      await tap("[data-tour-book] > summary")
    }
    await tap("[data-bag]")
    await tap("[data-menu=hero]")
    await tap("[data-alpha] > summary")
    for (const [leaf, answer] of [0, 1, 1].entries()) {
      await tap("[data-alpha-pick='" + (1 - answer) + "']")
      await page.waitForFunction(() => window.game().chapter.recorder.correction)
      await tap("[data-alpha-pick='" + answer + "']")
      await page.waitForFunction((leaf) => window.game().chapter.recorder.alpha > leaf, leaf)
    }
    await tap("[data-alpha] > summary")
    await tap("[data-tour-book] > summary")
    const share = locale === "fr"
    const select = share ? "[data-premiere=share]" : "[data-premiere=shelve]"
    await fits(select)
    await photo("premiere")
    await tap(select)
    await page.waitForFunction((share) => window.game().chapter.recorder.premiere === share, share)
    await fits("[data-mix]")
    await tap("[data-mix]")
    await page.waitForFunction((share) => window.game().chapter.recorder.playback === !share, share)
    await page.reload()
    await book()
    await fits("[data-mix]")
    assert.equal(await page.locator("[data-premiere]").count(), 0)
    assert.equal(await page.locator("[data-mix]").getAttribute("aria-pressed"), String(!share))
    await tap("[data-tour-book] .room-take:first-of-type > summary")
    await page.locator("[data-tour-book] .room-take[open] .prose").scrollIntoViewIfNeeded()
    await fits("[data-menu=back]")
    await photo("mix")
    assert.deepEqual(errors, [])
    console.log("Recorded, played the premiere and changed mix", label)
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
