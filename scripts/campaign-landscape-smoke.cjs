const { quickStart, useTestPace, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only advance wall time. Every transferred slot comes straight from the worker.
const slot = "aedventure.game.save"
const road = [
  [0, 3],
  [1, 2],
  [2, 2],
  [3, 1],
  [4, 1],
  [5, 0],
  [6, 0],
]
const saved = (page) => page.evaluate((key) => localStorage.getItem(key), slot)
const read = (record) => JSON.parse(JSON.parse(record).payload)
const tap = (page, selector) => page.locator(selector).tap()
const away = async (page, times, seconds = 3600) => {
  for (let i = 0; i < times; i++) {
    await page.evaluate((s) => (sessionStorage.now = String(Date.now() + s * 1000)), seconds)
    await tap(page, ".report [data-return=continue]")
  }
}

// Measure the rendered scale, hit targets and each end of the actual route in
// screen pixels. Camera zoom, sheet height and artwork resolution are independent.
async function checkRoad(page, covered) {
  const { bar, room, points, legs } = await page.locator(".grid").evaluate((grid, route) => {
    const points = route.map(([q, r]) => {
      const el = grid.querySelector(`[data-q="${q}"][data-r="${r}"] path`)
      const b = el.getBoundingClientRect()
      return [b.x + b.width / 2, b.y + b.height / 2]
    })
    const legs = Array.from(grid.querySelectorAll(".field-leg"), (leg) => {
      const path = leg.querySelector("polyline")
      const points = Array.from(path.points, (point) => {
        const { x, y } = point.matrixTransform(path.getScreenCTM())
        return [x, y]
      })
      return { points, protected: leg.classList.contains("protected") }
    })
    return {
      bar:grid.querySelector(".field-scale line").getBoundingClientRect().width,
      room:grid.querySelector(".field-scale rect").getBoundingClientRect().width, points, legs
    }
  }, road)
  // At close range the small ruler shows a kilometre and spans one
  // third of a cell. Check the physical measurement in either layout.
  const scale=(await page.locator(".field-scale").textContent()).trim()
  assert.match(scale,/^(1|3) km$/)
  const pitch=bar*3/Number.parseInt(scale,10)
  assert(bar<=room-10,"ruler overflows its frame")
  assert.equal(scale,pitch>room-11.99?"1 km":"3 km")
  assert(pitch > 0)
  assert.equal(legs.length, 6)
  const near = ([x, y], [a, b]) => assert(Math.hypot(x - a, y - b) < 1, "Projected road missed its hex")
  for (const [i, [q, r]] of road.entries()) {
    near(points[i], [
      points[0][0] + (q + (r - 3) / 2) * pitch,
      points[0][1] + (((r - 3) * Math.sqrt(3)) / 2) * pitch,
    ])
    if (i === 0) continue
    const leg = legs[i - 1]
    near(leg.points[0], points[i - 1])
    near(leg.points.at(-1), points[i])
    assert.equal(leg.protected, i <= covered)
  }
}

async function run() {
  const directory = process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app")
  const target = await startStaticAppServer({ directory })
  const errors = []
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const open = async (record = null) => {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
        locale: "en-US",
      })
      page.setDefaultTimeout(12000)
      await useTestPace(page)
      page.on("pageerror", (e) => errors.push(e.message))
      await page.addInitScript(
        ({ slot, record }) => {
          if (record && !sessionStorage.now) localStorage.setItem(slot, record)
          // Freeze between inputs so an extra trip or a charge on reload is observable.
          sessionStorage.now ||= String(record ? JSON.parse(record).at : Date.now())
          Date.now = () => Number(sessionStorage.now)
        },
        { slot, record },
      )
      await quickStart(page, () => page.goto(target.url + "/app/"), true)
      if (record) await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
      return page
    }

    const source = await open()
    await walkToStudio(source, (s) => tap(source, s))
    for (const choice of ["[data-action=play]", "[data-action=restore]"]) await tap(source, choice)
    await source.locator("[data-action=recruit]").waitFor()
    // At ring two the missing third step leaves four hours exposed.
    // At ring three the first crew can cross. Neither save grants a supply line.
    for (const covered of [2, 3]) {
      await away(source, covered === 2 ? 7 : 2)
      // 42 seconds of Watch production leaves just enough for ring three
      // without filling storage. Calling the crew will consume the margin.
      if (covered === 3) await away(source, 1, 168)
      const record = await saved(source)
      const before = read(record)
      assert.equal(before.bubble.stabilizedRing, covered)
      assert.equal(before.objectives.recruitmentEnabled, covered === 3)
      const page = await open(record)
      const recruit = page.locator("[data-action=recruit]")
      assert.equal(await recruit.isEnabled(), covered === 3)
      await checkRoad(page, covered)
      const grid = page.locator(".grid")
      if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
      await tap(page, ".grid [data-site='1']")
      await page.locator(".here[data-index='87']").waitFor()
      await tap(page, "[data-local=survey]")
      assert.match(await page.locator(".field-distance").innerText(), /6 hexes · 18 km · 6 h/)
      assert.match(
        await page.locator(".field-protection").innerText(),
        new RegExp("Covered " + covered + "/6"),
      )
      await checkRoad(page, covered)
      await tap(page, "[data-close]")
      await tap(page, "[data-local=region]")
      await page.locator(".rg [data-region-lock]").waitFor()
      await tap(page, "[data-close]")
      await tap(page, ".grid [data-site='0']")
      const inspected = read(await saved(page))
      assert.deepEqual(inspected.heroMap, { q: 0, r: 3 })
      assert.equal(inspected.hexes.length, 127)
      for (const [i, { progress, ...cell }] of inspected.hexes.entries()) {
        const { progress: oldProgress, ...previousCell } = before.hexes[i]
        assert.deepEqual(cell, previousCell)
        // Recomputing frontier coverage on import can round the last decimal.
        assert(Math.abs(progress - oldProgress) < 1e-9)
      }
      assert.equal(inspected.clockSeconds, before.clockSeconds)
      assert.equal(inspected.roster.totalCrew, 0)
      if (covered === 3) {
        await recruit.tap()
        await page.locator("[data-field=crew]").waitFor()
        // Watch credits 31 seconds. The crew arrives under the hold, then
        // the Bubble retreats after funding their trip. Recheck access live.
        await away(page, 1, 124)
        assert.equal(read(await saved(page)).bubble.stabilizedRing, 2)
        assert(await page.locator("[data-action=travel]").isDisabled())
        await checkRoad(page, 2)
        await away(page, 2)
        const home = read(await saved(page))
        assert.equal(home.roster.totalCrew, 2)
        await checkRoad(page, 3)
        await tap(page, "[data-action=travel]")
        await page.locator("[data-action=cross]").waitFor()
        await page.waitForFunction(
          (key) => JSON.parse(JSON.parse(localStorage[key]).payload).heroMap.q === 6,
          slot,
        )
        await page.reload()
        await page.locator("[data-action=cross]").waitFor()
        await page.locator(".grid [data-site='1'][aria-label*=Hero]").waitFor()
        const cave = read(await saved(page))
        assert.deepEqual(cave.heroMap, { q: 6, r: 0 })
        assert.equal(cave.clockSeconds - home.clockSeconds, 360)
        await tap(page, "[data-action=return]")
        await page.locator("[data-action=travel]").waitFor()
        await page.locator(".grid [data-site='0'][aria-label*=Hero]").waitFor()
        await page.waitForFunction(
          (key) => JSON.parse(JSON.parse(localStorage[key]).payload).heroMap.q === 0,
          slot,
        )
        const back = read(await saved(page))
        assert.deepEqual(back.heroMap, home.heroMap)
        assert.equal(back.clockSeconds - home.clockSeconds, 720)
      }
      await page.close()
    }
    assert.deepEqual(errors, [])
    console.log("Saved ring 2 and 3, six 3 km steps, inspection, crew access and round trip passed")
  } finally {
    await browser?.close()
    target.server.close()
  }
}

run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
