const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Compare the visible part of each canvas, independent of the SVG markers and HUD.
async function motion(page, state) {
  const weather = page.locator(`canvas[data-weather][data-state="${state}"]`)
  await weather.waitFor({ state: "attached" })
  const changes = await weather.evaluate(async (weather) => {
    const land = document.querySelector("canvas[data-terrain-art]")
    const brush = document.createElement("canvas")
    brush.width = innerWidth
    brush.height = innerHeight
    const ctx = brush.getContext("2d", { willReadFrequently: true })
    function sample(canvas) {
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      const { x, y, width, height } = canvas.getBoundingClientRect()
      if (canvas.width && canvas.height) ctx.drawImage(canvas, x, y, width, height)
      return new Uint32Array(ctx.getImageData(0, 0, innerWidth, innerHeight).data.buffer)
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const canvases = [land, weather]
    const before = canvases.map(sample)
    await new Promise((resolve) => setTimeout(resolve, 1050))
    return canvases.map((canvas, i) => {
      const after = sample(canvas)
      let n = 0
      for (let j = 0; j < after.length; j++) if (after[j] !== before[i][j]) n++
      return n
    })
  })
  assert.equal(changes[0], 0, "The underlying painting moved")
  if (state === "running") {
    assert(await weather.isVisible())
    assert(changes[1] > 1, "Ambient layer never moved")
  } else assert.equal(changes[1], 0, "Weather kept moving while " + state)
  return changes[1]
}

async function check(browser, url, width, height, locale) {
  const phone = width < 760
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    locale,
    reducedMotion: "no-preference",
  })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const select = (el) => (phone ? el.tap() : el.click())
  const grid = page.locator(".grid")
  const detail = page.locator("[data-field=detail]")
  const dialog = page.locator("dialog[data-ground][open]")
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("aedventure.game.save")).payload)
  const paint = () => page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  const capture = async (label) => {
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, `living-${width}-${label}.png`) })
  }
  // Idle resources must not mask a side effect of inspection. Animation frames
  // and performance.now still run on the browser's real clock.
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  await quickStart(page, () => page.goto(url + "/app/"), true)
  await walkToStudio(page)
  await paint()
  const moving = await motion(page, "running")
  const original = await saved()
  const inspect = async (label, escape = false) => {
    const element = await grid.elementHandle()
    const tile = grid.locator("[data-hex][aria-pressed=true]")
    const selected = await tile.getAttribute("data-hex")
    const payload = await saved()
    await select(detail)
    await dialog.waitFor()
    assert(await dialog.evaluate((el) => el.matches(":modal")))
    const row = dialog.locator("[data-local-cell][data-local-row='0']")
    await row.first().waitFor()
    assert.equal(await row.count(), 6)
    assert.match(await dialog.locator("[data-ground-scale]").textContent(), /500\s*m/)
    const readout = dialog.locator("[data-ground-readout]")
    const back = dialog.locator("[data-ground-back]")
    if (label === "studio") {
      await motion(page, "paused")
      // The Admin overlay is deliberately on for this first survey.
      assert.equal(await dialog.locator('[data-section="8"] .site-hit').count(), 1)
    }
    const choice = () =>
      dialog.evaluate((el) => {
        const cells = Array.from(el.querySelectorAll("[data-local-cell]"))
        return [
          cells.findIndex((c) => c.matches("[aria-pressed=true],[aria-selected=true]")),
          el.querySelector("[data-ground-readout]").textContent,
        ]
      })
    await select(row.nth(1))
    const left = await choice()
    await select(row.nth(4))
    assert.notDeepEqual(await choice(), left, "The second local pick had no effect")
    assert.match(await readout.innerText(), /\d\s*%/)
    for (const control of [dialog, row.first(), row.last(), readout, back]) {
      const b = await control.boundingBox()
      assert(
        b && b.x >= -1 && b.y >= -1 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1,
        label + " detail escaped the viewport",
      )
    }
    await capture(label)
    if (escape) await page.keyboard.press("Escape")
    else await select(back)
    await dialog.waitFor({ state: "hidden" })
    assert(await element.evaluate((el) => el === document.querySelector(".grid")))
    assert.equal(await tile.getAttribute("data-hex"), selected)
    assert((await saved()) === payload, "Detail view mutated the game save")
  }
  if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
  await inspect("studio")
  await page.locator("canvas[data-weather][data-state=running]").waitFor()
  await select(grid.locator("[data-site='1']"))
  await inspect("bresme", true)
  await grid.press("0")
  await select(grid.locator("[data-site]:not([data-site='0'],[data-site='1'])").first())
  await inspect("region")
  await grid.press("0")
  await select(grid.locator("[data-q='0'][data-r='6']"))
  await select(detail)
  await dialog.locator("canvas[data-ground-art][data-ready=true]").waitFor()
  const coverage = dialog.locator("[data-ground-readout]")
  assert.match(await coverage.innerText(), /10[.,]8%/)
  const wet = dialog.locator("[data-local-row='1']").first()
  assert(Math.abs(Number(await wet.getAttribute("data-water")) - 0.5935) < 0.001)
  // The western half of this boundary hex lies outside the parent.
  const b = await wet.boundingBox()
  await wet.click({ position: { x: b.width * 0.75, y: b.height * 0.5 } })
  assert.match(await coverage.innerText(), /59[.,]3%/)
  await capture("loire")
  await select(dialog.locator("[data-ground-back]"))
  await grid.press("0")
  // The closest plain (-1,4) qualifies because of its ponds. (0,2) is
  // a non-site plain with only 1.06% water and no majority-water pieces.
  const plain = grid.locator("[data-q='0'][data-r='2'][data-terrain='tile.plains_open']:not([data-site])")
  await select(plain)
  assert.equal(await plain.getAttribute("aria-pressed"), "true")
  assert(!(await detail.isVisible()), "Plain land offered a local map")
  assert((await saved()) === original, "Looking around changed game state")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await motion(page, "reduced")
  await select(page.locator("[data-tool=more]"))
  await select(page.locator("[data-tool=language]"))
  await page.reload()
  await paint()
  assert.equal(await page.locator("main").getAttribute("lang"), locale === "en" ? "fr" : "en")
  await motion(page, "reduced")
  if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
  await inspect("reloaded", true)
  const before = JSON.parse(original)
  const after = JSON.parse(await saved())
  for (const key of ["heroMap", "objectives", "clockSeconds"]) assert.deepEqual(after[key], before[key])
  assert.equal(after.bubble.stabilizedRing, before.bubble.stabilizedRing)
  // Reload removes the Admin overlay. A preview of the same address must
  // withhold its sign and the OSM link until the Hero learns about it.
  await grid.press("i")
  await select(detail)
  const cell = (n) => dialog.locator(`[data-local-cell="${n}"]`)
  const mill = dialog.locator('[data-section="8"] .site-hit')
  const link = dialog.locator('a[href*="way/75990683"]')
  await select(cell(8))
  assert.equal(await mill.count(), 0)
  assert.equal(await link.count(), 0)
  assert.doesNotMatch(await coverage.innerText(), /Garget/i)
  assert.deepEqual(JSON.parse(await saved()), after)
  await select(cell(21))
  await select(dialog.locator("[data-local-move]"))
  await select(dialog.locator('[data-discover="strip"]'))
  await mill.waitFor({ state: "attached" })
  await select(cell(8))
  await link.waitFor()
  assert.match(await link.innerText(), /Moulin de Garget/)
  assert.equal(await dialog.locator('[data-discover="repair"]').count(), 0)
  const found = JSON.parse(await saved())
  assert.equal(found.campaign.field.local, 21)
  assert.equal(found.clockSeconds, after.clockSeconds + 10)
  await capture("earned-mill")
  assert.deepEqual(errors, [])
  console.log("Living map passed", width, locale, moving, "moving pixels")
  await page.close()
}

async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, url, 375, 667, "en")
    await check(browser, url, 1366, 768, "fr")
  } finally {
    await browser?.close()
    server.close()
  }
}

run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
