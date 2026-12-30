const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Walk the first decisions before automation has scrolled them into reach.
// Keep a reference to the real world surface across actions and local interactions.
const measure = process.argv.includes("--measure")
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    for (const [width, height, locale] of [
      [375, 667, "en"],
      [320, 568, "fr"],
      [390, 844, "fr"],
      [1366, 768, "en"],
    ]) {
      const phone = width < 760
      const page = await browser.newPage({
        viewport: { width, height },
        locale,
        isMobile: phone,
        hasTouch: true,
        reducedMotion: "reduce",
      })
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      page.setDefaultTimeout(20000)
      await page.addInitScript(() => {
        const now = Date.now.bind(Date)
        Date.now = () => now() + Number(sessionStorage.offset || 0)
      })
      const tap = (s) => page.locator(s).tap()
      const shot = async (label) => {
        if (process.env.CHAPTER_SHOTS)
          await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, label + "-" + width + ".png") })
      }
      const away = async () => {
        await page.evaluate(() => {
          sessionStorage.offset = String(Number(sessionStorage.offset || 0) + 3600000)
        })
        await page.locator("dialog[open] [data-return=continue]").waitFor()
      }
      const box = (sel) =>
        page
          .locator(sel)
          .first()
          .evaluate((el) => {
            const b = el.getBoundingClientRect()
            return {
              h: Math.round(b.height),
              end: Math.round(b.bottom),
              visible:
                b.width > 0 &&
                [b.y + 2, b.bottom - 2].every((y) =>
                  el.contains(document.elementFromPoint(b.x + b.width / 2, y)),
                ),
            }
          })
      const fits = async (label) => {
        const actual = await page.evaluate(() => document.documentElement.scrollWidth)
        assert.equal(actual, width, label + " overflows horizontally")
      }
      await quickStart(page, () => page.goto(url + "/app/?chapter=1"), true)
      await page.locator("[data-crossing=leave]").waitFor()
      await shot("road")
      await walkToStudio(page, tap)
      await page.locator("[data-action=restore]").waitFor()
      const grid = page.locator(".grid")
      const surface = await grid.elementHandle()
      const inWorld = async () => {
        assert(
          await surface.evaluate((el) => {
            const b = el.getBoundingClientRect()
            return (
              el === document.querySelector(".grid") &&
              b.x === 0 &&
              b.y === 0 &&
              Math.abs(b.width - innerWidth) < 1 &&
              Math.abs(b.height - innerHeight) < 1
            )
          }),
          "The map must stay mounted and fill the viewport",
        )
        assert.equal(
          await page.locator("[data-tab],[data-place],.docks,.more-nav,.passage,.mobile-menu").count(),
          0,
        )
        assert.equal(await page.locator(".grid [data-hex]").count(), 127)
        assert.equal(await page.locator(".grid [data-site]").count(), 10)
      }
      await inWorld()
      await shot("studio")
      await tap("[data-expand]")
      await page.locator(".encounter .site-painting").evaluate((img) => img.decode())
      await inWorld()
      await shot("inspection")
      await tap("[data-expand]")
      // Recenter after a drag. Neither gesture may confirm a trip or alter the selected hex.
      if (width === 375) {
        const selected = () => page.locator(".here").getAttribute("data-index")
        const before = await selected()
        const view = await grid.getAttribute("viewBox")
        await page.mouse.move(175, 205)
        await page.mouse.down()
        await page.mouse.move(210, 264, { steps: 6 })
        await page.mouse.up()
        assert.notEqual(await grid.getAttribute("viewBox"), view)
        assert.equal(await selected(), before)
        await tap("[data-field=hero]")
        await inWorld()
        assert.equal(await selected(), before)
      }
      if (!measure) {
        assert(await page.locator(".funding .funds").isVisible())
        assert(await page.locator(".play.lead").isEnabled())
      }
      const play = await box("[data-action=play]")
      await tap("[data-action=play]")
      await page.locator("[data-action=restore].gold").waitFor()
      const restore = await box("[data-action=restore].gold")
      if (!measure) assert(restore.visible, `Restore is clipped at ${width} × ${height} before any scrolling`)
      await shot("earned")
      await tap("[data-action=restore]")
      await page.locator("[data-action=recruit]").waitFor()
      await away()
      const named = await page
        .locator("dialog[open]")
        .evaluate(
          (d) =>
            !!(
              d.getAttribute("aria-label") ||
              document.getElementById(d.getAttribute("aria-labelledby"))?.textContent
            ),
        )
      const policy = await page.locator("dialog[open]").innerText()
      await shot("away")
      if (!measure) assert.equal(await page.locator(".report .tally span").count(), 1)
      await tap("[data-return=continue]")
      await away()
      await tap("[data-return=continue]")
      if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
      if (!measure) {
        const inspect = () =>
          page.evaluate(() =>
            JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload),
          )
        const before = await inspect()
        assert(before.resources.bassline >= 12)
        assert.equal(before.roster.totalCrew, 0)
        assert.equal(before.objectives.recruitmentEnabled, false)
        assert(await page.locator("[data-action=recruit]").isDisabled())
        await tap(".grid [data-site='1']")
        await page.locator(".here[data-index='87'] [data-action=recruit]").waitFor()
        await inWorld()
        await tap("[data-local=survey]")
        await page.locator("[data-field=bresme]").waitFor()
        await shot("corridor")
        await fits("corridor")
        const cells = await page.locator(".grid [data-hex]").evaluateAll((els) =>
          els.map((e) => {
            const b = e.querySelector("path").getBoundingClientRect()
            return [Number(e.dataset.hex), b.x + b.width / 2, b.y + b.height / 2]
          }),
        )
        assert.equal(cells.length, 127)
        const point = (q, r) => cells.find(([id]) => before.hexes[id].q === q && before.hexes[id].r === r)
        const [, x, y] = point(0, 3)
        const pitch = Math.abs(point(1, 3)[1] - x)
        assert(pitch > 0)
        for (const [id, a, b] of cells) {
          const { q, r } = before.hexes[id]
          assert(Math.abs(a - x - (q + (r - 3) / 2) * pitch) < 1)
          assert(Math.abs(b - y - (((r - 3) * Math.sqrt(3)) / 2) * pitch) < 1)
        }
        const readRoad = () => page.locator("[data-field=bresme]").innerText()
        assert.match(await readRoad(), /18\s*km/)
        for (let turn = 0; turn < 9; turn++) {
          await away()
          await tap("[data-return=continue]")
        }
        assert.equal((await inspect()).objectives.recruitmentEnabled, true)
        await shot("ready")
        await tap("[data-close]")
      }
      await tap("[data-action=recruit]")
      if (!measure) {
        await page.locator("[data-action=recruit]").waitFor({ state: "detached" })
        await page.locator("[data-field=crew]").waitFor()
        await inWorld()
        await shot("crossing-crew")
        await grid.press("Home")
      }
      await page.locator("[data-action=travel]").waitFor()
      await shot("recruited")
      await tap("[data-tool=stocks]")
      const rates = await page.locator(".inventory .readout em:visible").count()
      assert.equal(rates, 3)
      await shot("resources")
      await fits("resources")
      await tap("[data-close]")
      if (phone) {
        await tap("[data-tool=orders]")
        await tap("[data-unlock=gather]")
        const fly = await box("[data-action=flywheel]")
        const focused = await page.evaluate(
          () => document.activeElement?.dataset.action || document.activeElement?.tagName,
        )
        await shot("fly")
        await tap("[data-tool=journal]")
        await page.locator(".portable").waitFor()
        await fits("reels")
        await shot("reels")
        if (!measure) {
          const small = await page
            .locator("[data-reel]")
            .evaluateAll(
              (els) =>
                els.filter(
                  (e) => e.clientHeight + 2 < 44 || e.clientWidth + 2 < 44 || !e.getAttribute("aria-label"),
                ).length,
            )
          assert.equal(small, 0)
        }
        assert(play.visible && named)
        assert(fly.visible && focused === "flywheel")
        assert(policy.includes("25") && policy.includes("45") && policy.includes("3"))
        await tap("[data-close]")
        await tap("[data-local=town]")
        await page.locator(".tw-root").waitFor()
        await inWorld()
        await page.keyboard.press("Escape")
        await tap("[data-fold]")
        await page.locator(".here.folded").waitFor()
        assert.equal(await page.locator(".within:visible").count(), 0)
        await inWorld()
        await tap(".grid [data-site='0']")
        await page.locator("[data-action=travel]").waitFor()
        await tap("[data-tool=orders]")
        await page.locator(".orders").waitFor()
        await inWorld()
        console.log(
          "phone",
          width,
          JSON.stringify({ play, named, rates, fly, focused, breakdown: policy.includes("25") }),
        )
        await fits("return")
      } else {
        console.log("desktop", JSON.stringify({ named, rates, play }))
        if (!measure) assert(named && rates === 3 && play.visible)
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
