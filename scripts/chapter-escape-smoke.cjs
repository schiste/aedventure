const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { quickStart, walkToStudio, restAtStudio } = require("./chapter-open.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only hold the idle clock still. Move, open the Hero page and
// restore through the chapter's normal surface.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const fr = process.argv.includes("--fr")
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 },
      locale: fr ? "fr-FR" : "en-US",
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    })
    const errors = []
    page.setDefaultTimeout(16000)
    page.on("pageerror", (err) => {
      errors.push(err.message)
      console.error(err.message)
    })
    await page.addInitScript(() => {
      sessionStorage.now ||= String(Date.now())
      Date.now = () => Number(sessionStorage.now)
      window.saved = () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload)
    })
    const tap = (selector) => page.locator(selector).tap()
    const at = (q, r) =>
      page.waitForFunction(
        ([q, r]) => window.saved().heroMap.q === q && window.saved().heroMap.r === r,
        [q, r],
      )
    const grid = page.locator(".grid")
    const snapshot = () => page.evaluate(() => window.saved())
    const away = async () => {
      await page.evaluate(() => {
        sessionStorage.now = String(Date.now() + 3600000)
      })
      await tap(".report [data-return=continue]")
    }
    const capture = async (label) => {
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, "escape-" + label + ".jpg") })
    }
    const sheet = async (label, kind) => {
      const before = await snapshot()
      await tap("[data-tool=more]")
      await tap("[data-menu=inventory]")
      await tap("[data-menu=hero]")
      const advice = page.locator("[data-escape]")
      await advice.waitFor()
      await capture(label)
      const result = await advice.innerText()
      assert.equal(await advice.getAttribute("data-escape"), kind, result)
      assert(
        await advice.evaluate(
          (n) => n.getBoundingClientRect().right <= innerWidth && n.scrollWidth <= n.clientWidth + 1,
        ),
      )
      assert(await page.locator("[data-character]").evaluate((n) => n.scrollWidth <= n.clientWidth + 1))
      console.log(label, result)
      await tap("[data-menu=back]")
      await tap("[data-menu=back]")
      await tap("[data-menu=resume]")
      assert.deepEqual(await snapshot(), before, "Reading directions changed the save")
      return result
    }
    await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
    await walkToStudio(page, tap)
    await sheet("studio", "sheltered")
    // Arrivals can have less protection than a single exposed return.
    // Rest before asking for a routine keyboard step.
    await restAtStudio(page)
    await grid.press("ArrowUp")
    await at(0, 2)
    const first = await sheet("one", "route")
    assert.match(first, /3 km · 1 h/)
    assert.match(first, fr ? /Sud-est \(0, 3\)/ : /Southeast \(0, 3\)/)
    assert.match(first, /Protection/)
    await page.reload()
    await page.locator("[data-tool=stocks]").waitFor()
    assert.equal(await sheet("restore", "route"), first)
    await grid.press("ArrowDown")
    await at(0, 3)
    await tap("[data-action=play]")
    await tap("[data-action=restore]")
    for (let i = 0; i < 5; i++) {
      const current = await snapshot()
      if (current.bubble.stabilizedRing >= 1 && current.heroSurvival.viralLoadRatio < 0.2) break
      await away()
    }
    await grid.press("ArrowUp")
    await at(0, 2)
    await sheet("expanded", "sheltered")
    await grid.press("ArrowDown")
    await at(0, 3)
    for (const [direction, q, r] of [
      ["ArrowRight", 1, 3],
      ["ArrowRight", 2, 3],
      ["Shift+ArrowDown", 2, 4],
    ]) {
      await page.locator(".journey").waitFor({ state: "hidden" })
      await grid.press(direction)
      await at(q, r)
      console.log("Verified axial step", q, r)
    }
    await page.locator("canvas[data-atlas=ready]").waitFor()
    await tap('[data-depart="24388"]')
    await tap('[data-atlas-step="24388"]')
    await at(2, 5)
    const beyond = await sheet("beyond", "route")
    assert.match(beyond, /\d+ km · \d+ h/)
    assert.doesNotMatch(beyond, /Studio|Bel.Air|Bresme/)
    await page.reload()
    await page.locator("[data-tool=stocks]").waitFor()
    assert.equal(await sheet("outer-restore", "route"), beyond)
    assert.deepEqual(errors, [])
    console.log("The Hero sheet quotes live distances without moving or revealing cells")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
