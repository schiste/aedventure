const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Inspect the painted ground separately from the shifting Bubble and camera.
function sample(canvas) {
  const swatch = document.createElement("canvas")
  swatch.width = swatch.height = 64
  const ctx = swatch.getContext("2d")
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(canvas, 0, 0, 64, 64)
  const cells = Array.from(document.querySelectorAll(".grid [data-hex]"), ({ dataset: d }) => ({
    id: +d.hex,
    q: +d.q,
    r: +d.r,
    terrain: d.terrain,
    variant: +d.variant,
  }))
  const save = JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload)
  return {
    pixels: Array.from(ctx.getImageData(0, 0, 64, 64).data),
    size: [canvas.width, canvas.height],
    cells,
    native: save.hexes.map(({ q, r, tileId }) => [q, r, tileId]),
    hero: save.heroMap,
  }
}

async function check(browser, url, width, height) {
  const phone = width < 760
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const grid = page.locator(".grid")
  const art = page.locator(".field-scape canvas[data-terrain-art][data-ready=true]")
  const select = (s) => (phone ? page.locator(s).tap() : page.locator(s).click())
  const shot = async (label) => {
    if (process.env.CHAPTER_SHOTS)
      await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, `terrain-${width}-${label}.png`) })
  }
  await page.addInitScript(() => {
    const now = Date.now.bind(Date)
    Date.now = () => now() + Number(sessionStorage.offset || 0)
  })
  await quickStart(page, () => page.goto(url + "/app/?chapter=1"), true)
  await walkToStudio(page, select)
  await page.locator("[data-action=restore]").waitFor()
  await art.waitFor()
  const first = await art.evaluate(sample)
  const original = await art.elementHandle()
  // The Studio must keep the same coordinates on the painting even when
  // the SVG and canvas receive very different screen-space transforms.
  const alignment = () =>
    art.evaluate((c) => {
      const b = c.getBoundingClientRect()
      const h = document.querySelector(".grid [data-site='0'] path").getBoundingClientRect()
      return [(h.x + h.width / 2 - b.x) / b.width, (h.y + h.height / 2 - b.y) / b.height]
    })
  const origin = await alignment()
  const rect = await grid.boundingBox()
  assert.deepEqual([rect.x, rect.y, rect.width, rect.height].map(Math.round), [0, 0, width, height])
  assert(first.size[0] >= 13 * 120 && first.size[1] >= 11 * 120, "Under-resolved world")
  assert(new Set(first.pixels).size > 64, "Blank terrain")
  assert.equal(first.cells.length, 127)
  assert.equal(new Set(first.cells.map((c) => c.id)).size, 127)
  for (const { id, q, r, terrain, variant } of first.cells) {
    assert.deepEqual([q, r, terrain], first.native[id])
    assert(Number.isInteger(variant) && variant >= 0 && variant < 12)
  }
  // Rare terrain can have fewer than twelve cells on the canonical disk.
  const counts = {}
  for (const terrain of new Set(first.cells.map((c) => c.terrain))) {
    const family = first.cells.filter((c) => c.terrain === terrain)
    counts[terrain] = new Set(family.map((c) => c.variant)).size
    assert.equal(counts[terrain], Math.min(12, family.length), terrain)
    for (const a of family)
      for (const b of family) {
        if (b.id <= a.id || a.variant !== b.variant) continue
        const q = b.q - a.q,
          r = b.r - a.r
        assert(
          Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 1,
          terrain + " repeats on adjacent hexes",
        )
      }
  }
  const unchanged = async (label) => {
    const current = await art.evaluate(sample)
    const position = await alignment()
    assert(
      position.every((n, i) => Math.abs(n - origin[i]) < 0.001),
      label + " misaligned the Studio",
    )
    assert.deepEqual(current.cells, first.cells, label)
    assert.deepEqual(current.hero, first.hero, label)
    const error = current.pixels.reduce((sum, value, i) => sum + Math.abs(value - first.pixels[i]), 0)
    assert(error / first.pixels.length < 0.1, label + " changed the painted ground")
    await shot(label)
  }
  const bass = await page.locator("[data-tool=stocks] .reserve-rate > b").textContent()
  await page.waitForFunction((b) => document.querySelector("[data-tool=stocks] .reserve-rate > b").textContent !== b, bass)
  await unchanged("studio")
  if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
  await select(".grid [data-site='1']")
  await page.locator(".here[data-index='87']").waitFor()
  await unchanged("bresme")
  await select(".grid [data-site='0']")
  await page.locator(".here[data-index='0']").waitFor()

  await grid.press("0")
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  const overview = await art.boundingBox()
  await unchanged("overview")
  for (let n = 0; n < 4; n++) await grid.press("=")
  const zoom = await art.boundingBox()
  assert(zoom.width > overview.width)
  await page.mouse.move(width * 0.4, height * 0.34)
  await page.mouse.down()
  await page.mouse.move(width * 0.4 + 30, height * 0.34 + 35, { steps: 6 })
  await page.mouse.up()
  assert(Math.abs((await art.boundingBox()).x - zoom.x) > 10)
  await unchanged("panned")
  await select("[data-field=hero]")
  await select("[data-action=play]")
  await select("[data-action=restore].gold")
  await page.locator("[data-action=recruit]").waitFor()
  // Only time advances. The real worker performs production and marks the protected tiles.
  for (let n = 0; n < 3; n++) {
    await page.evaluate(() => (sessionStorage.offset = String(Number(sessionStorage.offset || 0) + 3600000)))
    await select("[data-return=continue]")
  }
  await page.locator(".grid .stabilized").nth(1).waitFor()
  await unchanged("expanded")
  assert(await original.evaluate((el) => el === document.querySelector("canvas[data-terrain-art]")))
  await page.reload()
  await art.waitFor()
  await unchanged("reload")
  assert.deepEqual(errors, [])
  console.log("Terrain passed", width, first.size, counts)
  await page.close()
}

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
    await check(browser, url, 375, 667)
    await check(browser, url, 1366, 768)
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
