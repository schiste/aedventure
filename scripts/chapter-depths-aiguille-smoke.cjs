// The return is accessible by touch without walking to Bresme. Import an
// unedited save earned by the command replay into an isolated test page.
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { loadRuntime } = require("./chapter-depths-outposts.cjs")
const { verify } = require("./chapter-depths-aiguille.cjs")

async function route(browser, url, payload, width, height, locale) {
  const page = await browser.newPage({
    viewport: { width, height },
    locale,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(16_000)
  const errors = []
  page.on("pageerror", (error) => errors.push(String(error)))
  const photo = (tag) =>
    !process.env.CHAPTER_SHOTS
      ? null
      : page.screenshot({
          path: path.join(process.env.CHAPTER_SHOTS, "depths-" + width + "-" + tag + ".jpg"),
        })
  const tap = (selector) => page.locator(selector).tap()
  const step = (name) => tap("[data-depths=" + name + "]")
  const choose = (name) => tap("[data-needle=" + name + "]")
  const expect = async (stage) => {
    await page.locator("[data-aiguille=" + stage + "]").waitFor()
    await page.waitForFunction((stage) => window.book().aiguille === stage, stage)
    await page.locator("[data-aiguille]").evaluate((node) => node.scrollIntoView({ block: "center" }))
    const bag = await page.locator(".pockets").boundingBox()
    const commands = await page.locator(".field-lens").boundingBox()
    if (bag && commands) {
      assert(
        bag.x + bag.width <= commands.x || bag.y + bag.height <= commands.y,
        "Bag overlaps map controls " + JSON.stringify({ width, bag, commands }),
      )
    }
    await photo(stage)
  }
  const visible = async (selector) => {
    const fits = await page.locator(selector).evaluate((node) => {
      const r = node.getBoundingClientRect()
      const p = node.closest(".within").getBoundingClientRect()
      return (
        r.height >= 43.8 &&
        r.y >= p.y - 1 &&
        r.bottom <= p.bottom + 1 &&
        node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      )
    })
    assert(fits, "Out of view or obscured " + width + " " + selector)
  }
  try {
    await page.addInitScript((payload) => {
      const slot = "aedventure.chapter1.grotto"
      if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({ at: Date.now(), payload }))
      window.book = () => JSON.parse(JSON.parse(localStorage.getItem(slot)).payload).chapter.depths
    }, payload)
    const open = async () => {
      await tap("[data-local=route]")
      await tap("[data-local=depths]")
      await page.locator("[data-needle-lead]").waitFor()
      await step("galleries")
      await tap("[data-aiguille]>summary")
    }
    await page.goto(url + "/app/?chapter=1")
    await open()
    await choose("claim")
    await expect("mistake")
    await choose("check")
    await expect("checked")
    await choose("preview")
    await photo("confirm")
    if (width === 390) {
      await choose("teach")
      await expect("lesson")
      assert.equal(await page.locator("[data-needle=promise]").count(), 0)
    } else {
      await choose("back")
      await choose("promise")
      await expect("promised")
      await choose("cancel")
      await expect("checked")
      await choose("promise")
      await expect("promised")
      await page.reload()
      await open()
      await expect("promised")
      await step("piaf")
      await step("seek")
      await page.locator("[data-needle-choice]").waitFor({ timeout: 45_000 })
      await photo("choice")
      await visible("[data-depths=pack]")
      await visible("[data-depths=use]")
      await step("use")
      await step("auto")
      await page.locator("[data-needle-receipt]").waitFor({ timeout: 60_000 })
      await photo("receipt")
      await step("bank")
      await tap("[data-aiguille]>summary")
      await expect("delivered")
      assert.equal(await page.evaluate(() => window.book().lastSupplies), 7)
    }
    const overflow = await page.locator(".within").evaluate((node) => node.scrollWidth - node.clientWidth)
    assert(overflow <= 1)
    assert.deepEqual(errors, [])
  } catch (error) {
    await photo("failed")
    throw error
  } finally {
    await page.close()
  }
}

async function main() {
  const { studio } = verify(await loadRuntime())
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await route(browser, url, studio, 390, 844, "en-US")
    await route(browser, url, studio, 320, 568, "fr-FR")
    console.log("Operation Aiguille passed the Studio map, lesson, return and receipt by touch")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
