const { quickStart, atStudio, trackMap } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { gzipSync } = require("node:zlib")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Play real turns through the worker. Compare the journey, its durable
// record and what the Studio actually pays, including a mid-trip absence.
const trips = [
  [375, 667, "en", [1, 8, 3, 4, 10, 6]],
  [390, 844, "fr", [2, 7, 11, 12, 5, 6]],
  [320, 568, "fr", [1, 8, 3, 4, 3, 4, 9, 5, 6]],
  [1366, 768, "en", [2, 1, 0, 1, 8, 3, 9, 10, 6]],
  [360, 640, "en", [1, 2, "direct"]],
  [360, 740, "en", ["direct"]],
]

async function layout(page, at) {
  await page.locator('.road[data-at="' + at + '"]').waitFor()
  const grid = page.locator(".world .grid")
  await grid.locator('[data-point="' + at + '"][data-sight=clear]').waitFor()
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
    const hero = rect(document.querySelector(".grid .hiker"))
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
      "[data-go]:enabled,[data-paper]:enabled,[data-crossing=direct]:enabled",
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
    for (const [width, height, locale, route] of trips) {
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
      const tap = (selector) => page.locator(selector).tap()
      const save = () =>
        page.evaluate(() => JSON.parse(JSON.parse(localStorage["aedventure.chapter1.v1"]).payload))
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
      const coords = (await save()).chapter.crossing.stops
      assert.equal(coords.length, 13)
      assert.deepEqual(coords[0], [6, 0])
      assert.deepEqual(coords[6], [0, 3])
      const paper = page.locator("dialog[open] [data-old-map]")
      await capture("start")
      await tap("[data-paper]:visible")
      await paper.waitFor()
      await paper.locator('[data-road-pin="0"]').waitFor()
      assert((await paper.textContent()).includes("3 km"))
      assert.deepEqual(
        await paper.locator("[data-mark]").evaluateAll((els) => els.map((el) => Number(el.dataset.mark))),
        [1, 8, 3, 9, 10, 6],
      )
      await capture("paper")
      await page.keyboard.press("Escape")
      await paper.waitFor({ state: "detached" })
      await sameMap()
      await layout(page, 0)
      assert.equal((await save()).clockSeconds, 0)
      if (width === 375) {
        await tap(".road-fold")
        await page.locator(".road.folded").waitFor()
        await layout(page, 0)
        await tap(".road-fold")
        await page.locator(".road-scene").waitFor()
        await sameMap()
        assert.equal((await save()).clockSeconds, 0)
      }
      const trail = [0]
      let direct = false
      for (const to of route) {
        if (to === "direct") {
          direct = true
          await tap("[data-crossing=direct]")
          if (trail.length === 1) {
            // Stopping auto-walk finishes the current 3 km turn only.
            await tap("[data-crossing=direct][aria-pressed=true]")
            await page
              .locator('.road[data-at="1"] [data-crossing=direct][aria-pressed=false]:enabled')
              .waitFor()
            await page.waitForFunction(
              () =>
                JSON.parse(JSON.parse(localStorage["aedventure.chapter1.v1"]).payload).clockSeconds === 60,
            )
            assert.deepEqual((await save()).chapter.crossing.trail, [0, 1])
            await tap("[data-crossing=direct]")
          }
          trail.push(...(trail.length === 1 ? [1, 8, 3, 9, 10, 6] : [8, 3, 9, 10, 6]))
          break
        }
        const pin = '.grid [data-point="' + to + '"]'
        const shortcut = '.road [data-go="' + to + '"]'
        assert.equal(await page.locator(pin).getAttribute("data-qr"), coords[to].join(","))
        if (trail.length === 1 && width !== 390) {
          if (desktop) await page.locator(shortcut).press("Enter")
          else await tap(shortcut)
        } else await tap(pin)
        trail.push(to)
        if (to === 6) break
        await page.locator(".road-scene").waitFor()
        await page.waitForFunction(
          (n) =>
            JSON.parse(JSON.parse(localStorage["aedventure.chapter1.v1"]).payload).chapter.crossing.trail
              .length === n,
          trail.length,
        )
        await layout(page, to)
        await sameMap()
        const current = await save()
        assert.deepEqual([current.heroMap.q, current.heroMap.r], coords[to])
        assert.equal(current.clockSeconds, (trail.length - 1) * 60)
        assert.equal(current.chapter.crossing.scaredOfEverything, true)
        assert.deepEqual(current.chapter.crossing.trail, trail)
        if (to === 4 || to === 5) await capture("found")
        if (trail.length === 2) {
          await capture("fork")
          if (!desktop) {
            await page.setViewportSize({ width: height, height: width })
            await layout(page, to)
            await capture("rotated")
            await page.setViewportSize({ width, height })
          }
          const clock = (await save()).clockSeconds
          await page.evaluate(() => {
            sessionStorage.offset = "28800000"
          })
          await page.reload()
          sameMap = await trackMap(page)
          await layout(page, to)
          const loaded = await save()
          assert.equal(loaded.clockSeconds, clock)
          assert.deepEqual(loaded.chapter.crossing.trail, trail)
          assert.equal(await page.locator("dialog[open]").count(), 0)
        }
      }
      await atStudio(page)
      await sameMap()
      assert.equal(await page.locator("[data-skill=fear]").count(), 0)
      assert.equal(await page.locator(".grid [data-sight=clear]").count(), 7)
      await page.locator("[data-action=restore]").waitFor()
      const arrival = await save()
      const { crossing } = arrival.chapter
      assert.equal(crossing.direct, direct)
      assert.equal(crossing.scaredOfEverything, false)
      assert.equal(arrival.clockSeconds, (trail.length - 1) * 60)
      assert.deepEqual(crossing.trail, trail)
      assert.deepEqual([arrival.heroMap.q, arrival.heroMap.r], [0, 3])
      for (let j = 1; j < trail.length; j++) {
        const [q, r] = coords[trail[j]],
          [a, b] = coords[trail[j - 1]]
        assert.equal(Math.max(Math.abs(q - a), Math.abs(r - b), Math.abs(q + r - a - b)), 1)
      }
      const visited = [...new Set(trail)]
      assert.deepEqual(crossing.visited, visited)
      assert.equal(arrival.resources.chorus, visited.includes(4) ? 2 : 0)
      assert.equal(arrival.resources.bassline, visited.includes(5) ? 7 : 4)
      const story = await page.locator(".prose").first().innerText()
      assert.equal(/cuivre|copper/i.test(story), visited.includes(4))
      assert.equal(/verger|orchard/i.test(story), visited.includes(5))
      await capture("arrive")
      await page.reload()
      const grid = page.locator(".grid")
      if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
      await grid.press("End")
      await page.locator('.grid [data-hex="87"][aria-pressed=true]').waitFor()
      await tap("[data-game-menu=open]")
      await tap("[data-menu=inventory]")
      await tap("[data-paper]:visible")
      await paper.waitFor()
      await paper.locator('[data-road-pin="6"]').waitFor()
      assert.equal(await page.locator("dialog[data-game-menu][open]").count(), 0)
      await capture("review")
      const journal = page.locator("dialog[open] details[data-journal]")
      await journal.locator("summary").tap()
      const notes = await journal
        .locator("[data-journal-stop]")
        .evaluateAll((els) => els.map((el) => Number(el.dataset.journalStop)))
      assert.deepEqual(notes, visited)
      for (const id of [4, 5])
        assert.equal(
          await journal.locator('[data-journal-find="' + id + '"]').count(),
          Number(visited.includes(id)),
        )
      await tap("[data-crossing=close]")
      await paper.waitFor({ state: "detached" })
      assert.equal(await page.locator(".here").getAttribute("data-index"), "87")
      assert.equal(await page.locator('.grid [data-site="1"]').getAttribute("aria-pressed"), "true")
      assert.equal((await save()).clockSeconds, arrival.clockSeconds)
      assert.deepEqual((await save()).chapter.crossing, crossing)
      assert.deepEqual(errors, [])
      console.log(
        locale,
        width,
        terrain,
        trail,
        direct ? "shortcut" : "arrived",
        arrival.resources.bassline,
        arrival.resources.chorus,
      )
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
