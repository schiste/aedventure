const { quickStart, road, atStudio, trackMap } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { gzipSync } = require("node:zlib")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Exact worker coordinates, independently of camera position and scale.
const course = [
  [6, 0],
  [5, 0],
  [4, 1],
  [3, 1],
  [2, 2],
  [1, 2],
  [0, 3],
]
const trips = [
  [375, 667, "en"],
  [390, 844, "fr"],
  [320, 568, "fr"],
  [1366, 768, "en"],
]

// The ink is a projection of the real 3 km cells. It must remain legible
// even while the terrain and the scene under a future stop are unknown.
async function checkPlan(page) {
  const plan = page.locator(".grid [data-road-plan]")
  const result = await plan.evaluate(
    async (el, route) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const box = (node) => node.getBoundingClientRect()
      const top = box(document.querySelector(".road-bar")).bottom
      const sheet = document.querySelector(".road[data-at]")
      const bottom = box(sheet).top
      const stops = [...el.querySelectorAll("path[data-road-stop]")]
      const issues = [],
        sight = {}
      for (const stop of stops) {
        const id = Number(stop.dataset.roadStop)
        const [q, r] = route[id] ?? []
        const cell = document.querySelector('.grid [data-q="' + q + '"][data-r="' + r + '"]')
        sight[id] = cell?.dataset.sight
        const b = box(stop)
        const center = cell?.getScreenCTM()
        if (!center || Math.hypot(center.e - b.x - b.width / 2, center.f - b.y - b.height / 2) > 1)
          issues.push("Stop " + id + " missed its world center")
        if (
          !b.width ||
          !b.height ||
          b.left < -1 ||
          b.right > innerWidth + 1 ||
          b.top < top - 1 ||
          b.bottom > bottom + 1 ||
          getComputedStyle(stop).visibility !== "visible"
        )
          issues.push("Stop " + id + " cropped at " + JSON.stringify([b.left, b.top, b.right, b.bottom]))
        if (
          cell?.dataset.sight === "hidden" &&
          (cell.getAttribute("aria-hidden") !== "true" || getComputedStyle(cell).visibility !== "hidden")
        )
          issues.push("Hidden terrain exposed at stop " + id)
      }
      return {
        top,
        bottom,
        at: Number(sheet.dataset.at),
        sight,
        issues,
        ids: stops.map((s) => Number(s.dataset.roadStop)),
        legs: el.querySelectorAll("[data-road-leg]").length,
      }
    },
    Object.fromEntries(road.map((id, i) => [id, course[i]])),
  )
  assert.deepEqual(result.issues, [], JSON.stringify(result))
  assert.deepEqual(
    result.ids.sort((a, b) => a - b),
    [...road].sort((a, b) => a - b),
  )
  assert.equal(result.legs, 6)
  const here = road.indexOf(result.at)
  for (const [i, id] of road.entries()) {
    const expected = i < here ? "memory" : i === here ? "clear" : i === here + 1 ? "near" : "hidden"
    assert.equal(result.sight[id], expected, "Wrong sight at stop " + id + " from " + result.at)
  }
}

async function checkRefusal(page, q, r, motion) {
  const cell = page.locator('.grid [data-q="' + q + '"][data-r="' + r + '"]')
  const index = await cell.getAttribute("data-hex")
  const mark = page.locator('.grid [data-road-refusal="' + index + '"]')
  await mark.waitFor()
  assert((await mark.locator("path").count()) > 0)
  assert.equal(await mark.getAttribute("data-motion"), motion)
  const animation = await mark.locator(".red-impression").evaluate((g) => getComputedStyle(g).animationName)
  assert.equal(animation, motion === "still" ? "none" : "refusal-shiver")
  // The animated stroke can shift a few pixels. It must still surround
  // the attempted cell's center, even when that cell is hidden.
  assert(
    await mark.evaluate((el, index) => {
      const b = el.getBoundingClientRect()
      const { e: x, f: y } = document.querySelector('.grid [data-hex="' + index + '"]').getScreenCTM()
      return b.left < x && b.right > x && b.top < y && b.bottom > y
    }, index),
    "Refusal marker missed " + q + "," + r,
  )
  assert.equal(await page.locator(".grid [data-road-refusal]").count(), 1)
  assert.equal(await page.locator(".grid [data-road-target]").count(), 0)
  assert.equal(await page.locator("[data-map-walk]:visible").count(), 0)
  assert(await page.locator("[data-skill=fear].blocked").isVisible())
  await checkPlan(page)
}

async function layout(page, at) {
  await page.locator('.road[data-at="' + at + '"]').waitFor()
  const grid = page.locator(".world .grid")
  await grid.locator('[data-point="' + at + '"][data-sight=clear]').waitFor({ state: "attached" })
  await page.locator(".world [data-skill=fear]").waitFor()
  // Let the camera and ResizeObserver settle before checking a rotated phone.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
  const check = await page.evaluate(() => {
    const rect = (el) => el.getBoundingClientRect()
    const issue = []
    const land = rect(document.querySelector(".world .grid"))
    if (
      land.x !== 0 ||
      land.y !== 0 ||
      Math.abs(land.width - innerWidth) > 1 ||
      Math.abs(land.height - innerHeight) > 1
    )
      issue.push("Map no longer fills the viewport")
    const reading = rect(document.querySelector(".road[data-at]"))
    const hero = rect(
      document.querySelector(".grid [data-grotto] path") ?? document.querySelector(".grid .hiker"),
    )
    if (
      hero.x < 0 ||
      hero.y < 0 ||
      hero.right > innerWidth ||
      hero.bottom > innerHeight ||
      (hero.x < reading.right && hero.right > reading.x && hero.y < reading.bottom && hero.bottom > reading.y)
    )
      issue.push("Hero outside the visible map")
    const cells = [...document.querySelectorAll(".grid g[data-hex][data-q][data-r]")]
    if (cells.length !== 127 || new Set(cells.map((h) => h.dataset.q + "," + h.dataset.r)).size !== 127)
      issue.push("Missing hexes")
    if (cells.filter((h) => h.dataset.sight === "clear").length !== 1) issue.push("Hero sight")
    for (const cell of cells) {
      const { point, qr, q, r, sight } = cell.dataset
      if (point != null && qr !== q + "," + r) issue.push("Road over wrong world cell " + point)
      if (!["clear", "near", "charted", "memory", "hidden"].includes(sight))
        issue.push("Missing sight " + q + "," + r)
    }
    const root = document.documentElement
    if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight + 1) issue.push("overflow")
    for (const el of document.querySelectorAll(
      "[data-go]:enabled,[data-paper]:enabled,[data-crossing=leave]:enabled",
    )) {
      if (!el.getClientRects().length) continue
      const b = rect(el)
      if (
        b.width < 44 ||
        b.height < 44 ||
        b.bottom > innerHeight + 1 ||
        b.top < 0 ||
        !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
      )
        issue.push("target " + el.outerHTML.slice(0, 70))
    }
    return {
      size: [innerWidth, innerHeight],
      map: [Math.round(land.width), Math.round(land.height)],
      issue,
    }
  })
  assert.deepEqual(check.issue, [], "Stop " + at + " " + JSON.stringify(check))
  if (await page.locator(".road[data-inside=false]").count()) await checkPlan(page)
  assert(check.map[1] >= 290)
  return check.map
}

async function run() {
  const directory = process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app")
  const { server, url } = await startStaticAppServer({
    directory,
    basePath: "/app",
  })
  const requests = new Set()
  server.on("request", (req) => {
    const file = new URL(req.url, url).pathname.replace(/^\/app\//, "")
    if (!file.startsWith("/")) requests.add(file || "index.html")
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    for (const [width, height, locale] of trips) {
      const desktop = width > 1000
      const page = await browser.newPage({
        viewport: { width, height },
        locale,
        isMobile: !desktop,
        hasTouch: true,
        reducedMotion: "reduce",
      })
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      page.setDefaultTimeout(16000)
      const tap = (selector) => (desktop ? page.locator(selector).click() : page.locator(selector).tap())
      const save = () =>
        page.evaluate(() => JSON.parse(JSON.parse(localStorage["aedventure.chapter1.grotto"]).payload))
      const capture = async (label) => {
        if (process.env.CHAPTER_SHOTS)
          await page.screenshot({
            path: path.join(process.env.CHAPTER_SHOTS, "road-" + width + "-" + label + ".png"),
            fullPage: true,
          })
      }
      await page.addInitScript(() => {
        sessionStorage.now ||= String(Date.now())
        Date.now = () => Number(sessionStorage.now) + Number(sessionStorage.offset || 0)
      })
      await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
      let sameMap = await trackMap(page)
      await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
      const terrain = await layout(page, 0)
      assert.equal(await page.locator('[data-qa="add-app"]').count(), 0)
      if (width === 375) {
        const files = [...requests]
        const bodies = files.map((f) => fs.readFileSync(path.join(directory, f)))
        assert(!files.some((f) => /vendor-phaser|registry-|main-|music-director|\.mp3$/.test(f)))
        console.log(
          "Before first move",
          bodies.reduce((n, b) => n + b.length, 0),
          bodies.reduce((n, b) => n + gzipSync(b).length, 0),
          "gzip",
        )
        await tap("[data-game-menu=open]")
        await tap("[data-menu=settings]")
        await tap("[data-menu=language]")
        await page.locator("main[lang=fr]").waitFor()
        await tap("[data-menu=language]")
        await tap("[data-menu=back]")
        await tap("[data-menu=resume]")
      }
      const entry = await save()
      const grotto = entry.chapter.crossing
      await page.locator(".grid [data-grotto]").waitFor()
      assert.equal(await page.locator(".grid [data-road-plan]").count(), 0)
      assert.equal(grotto.inside, true)
      assert.equal(grotto.active, true)
      assert.equal(grotto.scaredOfEverything, true)
      assert.deepEqual(grotto.paths.flat(), [])
      assert.deepEqual(
        road.map((id) => grotto.stops[id]),
        course,
      )
      assert.equal(await page.locator(".road [data-go]").count(), 0)
      assert.equal(await page.locator(".grid [data-sight=near]").count(), 0)
      const station = (id) => page.locator('.grid [data-point="' + id + '"]')
      const sight = (id) => station(id).getAttribute("data-sight")
      assert.equal(await sight(6), "hidden")
      const paper = page.locator("dialog[open] [data-old-map]")
      await capture("start")
      await tap("[data-paper]:visible")
      await paper.waitFor()
      await paper.locator('[data-road-pin="0"]').waitFor()
      assert((await paper.textContent()).includes("3 km"))
      assert.deepEqual(
        await paper.locator("[data-mark]").evaluateAll((els) => els.map((el) => Number(el.dataset.mark))),
        road.slice(1),
      )
      await capture("paper")
      await page.keyboard.press("Escape")
      await paper.waitFor({ state: "detached" })
      await sameMap()
      await layout(page, 0)
      assert.equal((await save()).clockSeconds, 0)
      await tap("[data-crossing=leave]")
      const outside = page.locator('.road[data-inside=false][data-at="0"]')
      await outside.waitFor()
      await page.waitForFunction(
        () =>
          JSON.parse(JSON.parse(localStorage["aedventure.chapter1.grotto"]).payload).chapter.crossing
            .inside === false,
      )
      await sameMap()
      assert.equal(await page.locator(".grid [data-grotto]").count(), 0)
      const exit = await save()
      assert.deepEqual(exit.heroMap, entry.heroMap)
      assert.equal(exit.clockSeconds, entry.clockSeconds)
      assert.deepEqual(exit.chapter.crossing.trail, [0])
      assert.equal(await sight(1), "near")
      assert.equal(await sight(2), "near")
      assert.equal(await sight(6), "hidden")
      await checkPlan(page)
      await capture("threshold")

      if (width === 375) {
        await tap(".road-fold")
        await page.locator(".road.folded").waitFor()
        await layout(page, 0)
        await tap(".road-fold")
        await page.locator(".road-scene").waitFor()
        await sameMap()
        assert.equal((await save()).clockSeconds, 0)
      }
      let initialView
      for (let step = 0; step < road.length - 1; step++) {
        const from = road[step],
          to = road[step + 1]
        await layout(page, from)
        const view = await page.locator(".grid").evaluate(el => {
          const m = el.getScreenCTM()
          return [m.a, m.e, m.f]
        })
        initialView ??= view
        assert(view.every((v, i) => Math.abs(v - initialView[i]) < 0.1),
          "Road shifted at stop " + from + ": " + initialView + " -> " + view)
        await sameMap()
        const current = await save()
        const trip = current.chapter.crossing
        assert.equal(trip.active, true)
        assert.equal(trip.inside, false)
        assert.equal(trip.scaredOfEverything, true)
        assert.equal(trip.at, from)
        assert.deepEqual(trip.paths[from], [to])
        assert.deepEqual(trip.paths.flat(), [to])
        assert.deepEqual(trip.trail, road.slice(0, step + 1))
        assert.deepEqual(trip.visited, trip.trail)
        assert.deepEqual([current.heroMap.q, current.heroMap.r], course[step])
        assert.equal(current.clockSeconds, step * 60)
        assert.equal(await sight(6), to === 6 ? "near" : "hidden")
        assert.equal(await station(to).getAttribute("data-qr"), course[step + 1].join(","))
        const choice = page.locator(".road [data-go]")
        assert.equal(await choice.count(), 1)
        assert.equal(await choice.getAttribute("data-go"), String(to))
        assert.equal(await page.locator(".road [data-crossing]").count(), 0)
        if (width !== 390) {
          // A second tap on the already selected cell must not start a walk.
          for (let n = 0; n < 2; n++) {
            await tap('.grid [data-point="' + to + '"]')
            await station(to)
              .and(page.locator('[data-road-target="' + to + '"]'))
              .waitFor()
            assert.equal(await page.locator(".world[data-walking=true]").count(), 0)
            const targeted = await save()
            assert.deepEqual(targeted.heroMap, current.heroMap)
            assert.equal(targeted.clockSeconds, current.clockSeconds)
            assert.deepEqual(targeted.discoveredCells, current.discoveredCells)
          }
          if (step === 0) await capture("selected")
        }
        // The French phone also exercises the button without any selection.
        if (desktop) await choice.press("Enter")
        else await choice.tap()
        if (to === 6) {
          await page.locator(".world[data-walking=true]").waitFor()
          await checkPlan(page)
          assert.equal(await page.locator("[data-studio-arrival]").count(), 0)
          assert.equal(await sight(6), "near")
          assert.equal((await save()).chapter.crossing.at, 10)
        }
        await page.waitForFunction(
          (id) =>
            JSON.parse(JSON.parse(localStorage["aedventure.chapter1.grotto"]).payload).chapter.crossing.at ===
            id,
          to,
        )
        if (to === 1) {
          await sameMap()
          await capture("ford")
          if (!desktop) {
            await page.setViewportSize({ width: height, height: width })
            await layout(page, to)
            await capture("rotated")
            await page.setViewportSize({ width, height })
          }
          const snapshot = await save()
          await page.evaluate(() => {
            sessionStorage.offset = "28800000"
          })
          await page.reload()
          sameMap = await trackMap(page)
          await layout(page, to)
          const loaded = await save()
          assert.equal(loaded.clockSeconds, snapshot.clockSeconds)
          assert.deepEqual(loaded.heroMap, snapshot.heroMap)
          assert.deepEqual(loaded.chapter.crossing, snapshot.chapter.crossing)
          assert.equal(await page.locator("dialog[open]").count(), 0)
        }
      }
      await atStudio(page)
      assert.equal(await page.locator(".grid [data-road-plan]").count(), 0)
      await sameMap()
      assert.equal(await page.locator("[data-skill=fear]").count(), 0)
      assert.equal(await page.locator(".grid [data-sight=clear]").count(), 7)
      await page.locator("[data-action=restore]").waitFor()
      const arrival = await save()
      const { crossing } = arrival.chapter
      assert.equal(crossing.scaredOfEverything, false)
      assert.equal(arrival.clockSeconds, 360)
      assert.deepEqual(crossing.trail, road)
      assert.deepEqual(crossing.visited, road)
      assert.deepEqual(crossing.paths.flat(), [])
      assert.deepEqual(arrival.heroMap, { q: 0, r: 3 })
      assert.equal(arrival.resources.chorus, 0)
      assert.equal(arrival.resources.bassline, 4)
      await capture("arrive")
      await page.reload()
      const grid = page.locator(".grid")
      if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
      await grid.press("End")
      await page.locator('.grid [data-hex="87"][aria-pressed=true]').waitFor()
      await tap("[data-game-menu=open]")
      await tap("[data-menu=inventory]")
      await tap("dialog[open] [data-paper]")
      await paper.waitFor()
      await paper.locator('[data-road-pin="6"]').waitFor()
      assert.equal(await page.locator("dialog[data-game-menu][open]").count(), 0)
      await capture("review")
      const journal = page.locator("dialog[open] details[data-journal]")
      await journal.locator("summary").tap()
      const notes = await journal
        .locator("[data-journal-stop]")
        .evaluateAll((els) => els.map((el) => Number(el.dataset.journalStop)))
      assert.deepEqual(notes, road)
      assert.equal(await journal.locator('[data-journal-stop="0"] p').count(), 2)
      await tap("[data-crossing=close]")
      await paper.waitFor({ state: "detached" })
      assert.equal(await page.locator(".here").getAttribute("data-index"), "87")
      assert.equal(await page.locator('.grid [data-site="1"]').getAttribute("aria-pressed"), "true")
      assert.equal((await save()).clockSeconds, arrival.clockSeconds)
      assert.deepEqual((await save()).chapter.crossing, crossing)
      assert.deepEqual(errors, [])
      console.log(locale, width, terrain, "Bresme grotto and six confirmed 3 km turns passed", crossing.trail)
      await page.close()
    }
  } finally {
    await browser?.close()
    server.close()
  }
}
module.exports = { checkPlan, checkRefusal }

if (require.main === module)
  run().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
