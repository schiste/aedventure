const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { gzipSync } = require("node:zlib")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Play real turns through the worker. Compare the journey, its durable
// record and what the Studio actually pays, including a mid-trip absence.
const trips = [
  [375, 667, "en", [1, 3, 4, 6]],
  [390, 844, "fr", [2, 7, 5, 6]],
  [320, 568, "fr", [2, 1, 3, 5, 7, 5, 4, 5, 6]],
  [1366, 768, "en", [2, 7, 5, 4, 3, 1, 0, 1, 3, 4, 6]],
  [360, 640, "en", [1, 2, "direct"]],
]

async function layout(page, at) {
  await page.locator('.road[data-at="' + at + '"]').waitFor()
  const check = await page.evaluate(() => {
    const rect = (el) => el.getBoundingClientRect()
    const issue = []
    const land = rect(document.querySelector(".road-plane"))
    const hero = rect(document.querySelector(".road-walker"))
    const overlaps = (a, b) => a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y
    const names = [...document.querySelectorAll(".road [data-point] span")]
    for (const [i, label] of names.entries()) {
      const b = rect(label)
      if (
        b.x < 0 ||
        b.right > innerWidth ||
        b.y < 0 ||
        b.bottom > innerHeight ||
        overlaps(b, hero) ||
        names.slice(i + 1).some((other) => overlaps(b, rect(other)))
      )
        issue.push("label " + label.textContent)
    }
    const root = document.documentElement
    if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight + 1) issue.push("overflow")
    for (const el of document.querySelectorAll(".road button:enabled")) {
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
    return { size: [innerWidth, innerHeight], map: [Math.round(land.width), Math.round(land.height)], issue }
  })
  assert.deepEqual(check.issue, [], "Stop " + at + " " + JSON.stringify(check))
  assert(check.map[1] >= 290)
  return check.map
}

async function run() {
  const directory = process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app")
  const { server, url } = await startStaticAppServer({ directory, basePath: "/app" })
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
      page.setDefaultTimeout(9000)
      const tap = (selector) => page.locator(selector).tap()
      const done = () =>
        page.waitForFunction(
          () =>
            JSON.parse(JSON.parse(localStorage["aedventure.chapter1.v1"]).payload).chapter.crossing.active ===
            false,
        )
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
        const now = Date.now.bind(Date)
        Date.now = () => now() + Number(sessionStorage.offset || 0)
      })
      // Even if the painting is missing, the map and every choice work.
      if (width === 360) await page.route(/bresme-road-.*webp/, (r) => r.abort())
      await page.goto(url + "/app/?chapter=1")
      const terrain = await layout(page, 0)
      assert.equal(await page.locator('[data-qa="add-app"]').count(), 0)
      if (width === 375) {
        const files = [...requests]
        const bodies = files.map((f) => fs.readFileSync(path.join(directory, f)))
        assert(!files.some((f) => /vendor-phaser|registry-|main-|music-director|\.mp3$/.test(f)))
        assert.equal(files.filter((f) => f.endsWith(".webp")).length, 1)
        assert(files.some((f) => f.includes("bresme-road-")))
        console.log(
          "Before first move",
          bodies.reduce((n, b) => n + b.length, 0),
          bodies.reduce((n, b) => n + gzipSync(b).length, 0),
          "gzip",
        )
        await tap(".road-tools [aria-pressed]")
        await tap(".road-tools button:first-of-type")
        await page.locator("main[lang=fr]").waitFor()
        await tap(".road-tools button:first-of-type")
      }
      await capture("start")
      const trail = [0]
      let direct = false
      for (const to of route) {
        if (to === "direct") {
          direct = true
          await tap("[data-crossing=direct]")
          break
        }
        const pin = '[data-point="' + to + '"]'
        if (desktop) await page.locator(pin).press("Enter")
        else if (trail.length === 1) await tap('[data-go="' + to + '"]')
        else await tap(pin)
        trail.push(to)
        await layout(page, to)
        await page.waitForFunction(
          (n) =>
            JSON.parse(JSON.parse(localStorage["aedventure.chapter1.v1"]).payload).chapter.crossing.trail
              .length === n,
          trail.length,
        )
        if (trail.includes(4) || trail.includes(5)) {
          const cargo = await page.locator(".road-cargo").innerText()
          assert.equal(cargo.includes("+2"), trail.includes(4))
          assert.equal(cargo.includes("+3"), trail.includes(5))
          if (to === 4 || to === 5) await capture("found")
        }
        if (trail.length === 2) {
          await capture("fork")
          if (!desktop) {
            await page.setViewportSize({ width: height, height: width })
            await layout(page, to)
            await page.setViewportSize({ width, height })
          }
          const clock = (await save()).clockSeconds
          await page.evaluate(() => {
            sessionStorage.offset = "28800000"
          })
          await page.reload()
          await layout(page, to)
          const loaded = await save()
          assert.equal(loaded.clockSeconds, clock)
          assert.deepEqual(loaded.chapter.crossing.trail, trail)
          assert.equal(await page.locator("dialog[open]").count(), 0)
        }
      }
      if (!direct) await tap("[data-crossing=enter]")
      await done()
      await page.locator("[data-action=restore]").waitFor()
      const arrival = await save()
      const { crossing } = arrival.chapter
      assert.equal(crossing.direct, direct)
      assert.deepEqual(crossing.trail, trail)
      const visited = [...new Set(trail)]
      assert.deepEqual(crossing.visited, visited)
      assert.equal(arrival.resources.chorus, !direct && visited.includes(4) ? 2 : 0)
      assert.equal(arrival.resources.bassline, !direct && visited.includes(5) ? 7 : 4)
      const story = await page.locator(".prose").first().innerText()
      assert.equal(/cuivre|copper/i.test(story), !direct && visited.includes(4))
      assert.equal(/verger|orchard/i.test(story), !direct && visited.includes(5))
      await capture("arrive")
      await page.reload()
      await tap("[data-tab=map]")
      await tap('.grid [data-hex="87"]')
      await tap("[data-field=road]")
      await page.locator(".road.atlas").waitFor()
      await layout(page, trail.at(-1))
      await capture("review")
      await tap('[data-point="3"]')
      await layout(page, 3)
      assert.equal(await page.locator("[data-crossing=enter]").count(), 0)
      await page.keyboard.press("Escape")
      await page.locator("[data-field=road]").waitFor()
      assert.equal(await page.locator(".survey select").inputValue(), "87")
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.field), "road")
      if (!desktop) await tap(".more-nav")
      await tap((desktop ? ".docks " : ".mobile-menu ") + "[data-place=reels]")
      await tap(".log-toggle")
      await tap(".log-pages button:last-child")
      const notes = await page
        .locator("[data-journal-stop]")
        .evaluateAll((els) => els.map((el) => Number(el.dataset.journalStop)))
      assert.deepEqual(notes, visited)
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
