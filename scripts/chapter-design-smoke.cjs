const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { gzipSync } = require("node:zlib")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Use --measure to profile a previous build, including one predating the mobile nav.
const measure = process.argv.includes("--measure")
const profiles = [
  [375, 667, "en"],
  [390, 844, "fr"],
  [320, 568, "en"],
  [320, 568, "fr"],
  [360, 640, "fr"],
  [430, 932, "en"],
]
async function run() {
  const directory = process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app")
  const { server, url } = await startStaticAppServer({
    directory,
    basePath: "/app",
  })
  const requested = new Set()
  server.on("request", (req) => {
    const file = new URL(req.url, url).pathname.replace(/^\/app\//, "")
    if (!file.startsWith("/")) requested.add(file || "index.html")
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    for (const [width, height, locale] of profiles) {
      const page = await browser.newPage({
        viewport: { width, height },
        locale,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      })
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      page.setDefaultTimeout(16000)
      const open = () => page.goto(url + "/app/?chapter=1")
      const tap = (selector) => page.locator(selector).tap()
      const capture = async (label) => {
        if (process.env.CHAPTER_SHOTS)
          await page.screenshot({
            path: path.join(process.env.CHAPTER_SHOTS, `design-${label}-${width}-${locale}.png`),
            fullPage: true,
          })
      }
      await page.addInitScript(() => {
        const now = Date.now.bind(Date)
        Date.now = () => now() + Number(sessionStorage.offset || 0)
      })
      const away = async () => {
        await page.evaluate(() => {
          sessionStorage.offset = String(Number(sessionStorage.offset || 0) + 3600000)
        })
        await tap(".report button")
      }
      const usedArt = new Set()
      await quickStart(page, async()=>{
        await open()
        await page.locator("[data-menu=new]").waitFor()
        const background=await page.locator("[data-game-menu=title]").evaluate(el=>getComputedStyle(el).backgroundImage)
        for(const entry of background.matchAll(/url\("([^"]+)"\)/g))usedArt.add(new URL(entry[1],page.url()).pathname.replace(/^\/app\//,""))
      }, true)
      const displayed=await page.locator("[data-grotto] image").getAttribute("href")
      assert(displayed,"Grotto needs a painting")
      usedArt.add(new URL(displayed,page.url()).pathname.replace(/^\/app\//,""))
      await walkToStudio(page, tap)
      await page.locator('[data-action="restore"]').waitFor()
      const read = () =>
        page.evaluate(() => {
          const root = document.documentElement
          function box(s) {
            const el = document.querySelector(s),
              b = el.getBoundingClientRect()
            return {
              top: Math.round(b.top),
              bottom: Math.round(b.bottom),
              visible:
                b.width > 0 &&
                b.height >= 44 &&
                b.top >= 0 &&
                b.bottom <= innerHeight + 1 &&
                [b.y + 3, b.y + b.height / 2, b.bottom - 3].every((y) =>
                  el.contains(document.elementFromPoint(b.x + b.width / 2, y)),
                ),
            }
          }
          const map = document.querySelector(".field .grid")?.getBoundingClientRect()
          const controls = [...document.querySelectorAll("button,a")].filter(
            (el) => el.getClientRects().length,
          )
          return {
            width: root.scrollWidth,
            height: root.scrollHeight,
            controls: controls.length,
            nav: document.querySelectorAll(".docks,.more-nav,.mobile-menu,[data-place],[data-tab]").length,
            full:
              map?.x === 0 &&
              map?.y === 0 &&
              Math.abs(map.width - innerWidth) <= 1 &&
              Math.abs(map.height - innerHeight) <= 1,
            restore: box('[data-action="restore"]'),
            play: box('[data-action="play"]'),
          }
        })
      const entry = await read()
      console.log(width, locale, JSON.stringify(entry))
      await capture("arrival")
      if (width === 375) {
        // Count unique local responses, including the worker's own WASM fetch.
        // Gzip is an estimate, not a radio transfer or a real-device latency.
        const files = [...requested]
        const bodies = files.map((file) => fs.readFileSync(path.join(directory, file)))
        const size = bodies.reduce((sum, b) => sum + b.length, 0)
        const gzip = bodies.reduce((sum, b) => sum + gzipSync(b).length, 0)
        console.log("First visit through Studio arrival", { size, gzip, files })
        assert(files.some((file) => file.endsWith(".wasm")))
        if (!measure)
          assert(
            !files.some((file) =>
              !usedArt.has(file) &&
              /phaser|\.mp3|\/(town|hero|bresme(?!-road-)|depths|loft|region-touraine|remnants|field-guides|voices|fair)-.*\.(webp|svg|avif)/.test(
                file,
              ),
            ),
            "Unvisited art, title audio or classic engine loaded on arrival",
          )
      }
      if (!measure) {
        assert.equal(entry.width, width)
        assert.equal(entry.nav, 0, "Destination navigation returned")
        assert(entry.full, "The world map must reach every edge on arrival")
        assert.equal(entry.height, height, "Unexpected scroll before the first decision")
        assert(entry.play.visible, "Phrase unreachable without scrolling")
        assert(entry.restore.visible, "Repair unreachable without scrolling")
        // Change orientation without reloading. A wide phone must not inherit
        // the desktop panel's minimum height or lose its selected hex.
        const rotate = async (width, height) => {
          await page.setViewportSize({ width, height })
          await page.evaluate(
            () =>
              new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
          )
          // A full-size SVG grid can conceal a stale portrait canvas
          // stretched beneath it. Compare pixel density on both axes.
          const atlas = await page.evaluate(() => {
            const sheet = document.querySelector(".expedition-plate[data-atlas=ready]")
            if (!sheet?.getClientRects().length) return null
            const box = sheet.getBoundingClientRect()
            return [sheet.width / box.width, sheet.height / box.height]
          })
          if (atlas)
            assert(Math.abs(atlas[0] - atlas[1]) < 0.01, "Outer atlas distorted after rotation " + width)
        }
        await rotate(height, width)
        const turned = await read()
        console.log("Landscape", height, locale, JSON.stringify(turned))
        await capture("landscape")
        assert.equal(turned.width, height)
        assert(turned.restore.visible && turned.play.visible, "Opening choice hidden after rotation")
        assert(turned.full)
        assert.equal(turned.nav, 0)
        await tap("[data-tool=orders]")
        await rotate(width, height)
        await page.locator(".orders").waitFor()
        await tap("[data-close]")
        assert.equal(await page.locator(".here").getAttribute("data-index"), "0")
        await tap("[data-action=play]")
        await tap("[data-action=restore]")
        await page.locator("[data-action=recruit]").waitFor()
        await page.locator("[data-action=recruit] .wait").waitFor()
        await capture("reply")
        await page.waitForFunction(
          () =>
            JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter
              .scene === "reply",
        )
        await page.reload()
        await page.locator("[data-action=recruit]").waitFor()
        if (width === 375 || width === 390 || (width === 320 && locale === "en")) {
          for (let i = 0; i < 11; i++) await away()
          await tap("[data-action=recruit]")
          await page.locator("[data-action=travel]").waitFor({ timeout: 18000 })
          await away()
          const grid = page.locator(".grid")
          if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
          await grid.press("0")
          await page.locator(".here.folded").waitFor()
          // A compact field must still show a landscape with reachable
          // anchors. Check before tapping, so automation can't scroll first.
          await page.locator("[data-tool=more]").waitFor()
          const map = await page.locator(".field .grid").evaluate((root) => {
            const cells = [...root.querySelectorAll("[data-hex]")]
            return {
              height: root.getBoundingClientRect().height,
              hit: cells.filter((cell) => {
                const b = cell.querySelector("path").getBoundingClientRect()
                return cell.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
              }).length,
              count: cells.length,
            }
          })
          assert.equal(Math.round(map.height), height)
          assert.equal(map.count, 127)
          assert.equal(map.hit, map.count)
          await tap('.grid [data-hex="87"]')
          await page.locator('.here[data-index="87"]').waitFor()
          const zoomed = await page.locator(".grid .chosen path").first().boundingBox()
          assert(zoomed.height >= 44)
          await grid.press("Home")
          assert.equal(await page.locator(".here").getAttribute("data-index"), "0")
          assert.equal(await page.locator("[data-field=walk]").count(), 0)
          await grid.press("End")
          await tap("[data-local=survey]")
          assert.equal(await page.locator(".survey select").inputValue(), "87")
          await tap("[data-pick=frontier]")
          await page.locator(".field-route.exposed").waitFor()
          assert((await page.locator(".grid .danger.way").count()) >= 2)
          await capture("wild")
          await tap("[data-pick=covered]")
          await page.locator(".field-route:not(.exposed)").waitFor()
          assert.equal(await page.locator(".grid .way").count(), 2)
          await capture("safe")
          await tap("[data-field=walk]")
          await page.locator("[data-field=recall]").waitFor()
          // Two full game hours at one minute per hour. Watch credits
          // only 45 seconds per long absence before any spring upgrades.
          await away()
          await away()
          const enRoute = await page.evaluate(() =>
            JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload),
          )
          assert.equal(enRoute.chapter.field.walk.cursor, 1)
          assert.equal(enRoute.chapter.field.walk.returning, true)
          await away()
          await page.waitForFunction(
            () =>
              JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter.field
                .last?.cargo === 1,
          )
          await page.locator(".visited").first().waitFor()
          await capture("returned")
          await tap("[data-tool=orders]")
          await capture("orders")
          assert.equal(await page.locator(".policies button").count(), 1)
          assert.equal(await page.locator("[data-action=watch]").getAttribute("aria-pressed"), "true")
          assert.equal(await page.locator("[data-action=patrol]").count(), 0)
          await tap("[data-unlock=gather]")

          assert(
            await page.locator("[data-action=flywheel]").evaluate((el) => {
              const b = el.getBoundingClientRect()
              return (
                document.activeElement === el &&
                el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
              )
            }),
            "Upgrade lost focus or was obscured after using Find",
          )
          await tap("[data-action=flywheel]")
          await page.locator("[data-action=patrol]").waitFor()
          await capture("upgraded")
          assert.match(await page.locator("[data-action=patrol]").innerText(), /85.*(March|Marche)/s)
          await tap("[data-action=gather]")
          await page.locator("[data-action=gather][aria-pressed=true]").waitFor()
          await page.evaluate(() => {
            sessionStorage.offset = String(Number(sessionStorage.offset) + 3600000)
          })
          const report = page.locator("dialog[open] [data-return=continue]")
          await report.waitFor()
          assert.equal(await page.locator("[data-return=hold]").count(), 0)
          // Observe the decision on the other side of a rotation. Reading
          // this report must not spend any of the player's next work shift.
          await rotate(height, width)
          const stamp = () => page.evaluate(() => localStorage.getItem("aedventure.chapter1.grotto"))
          await page.waitForFunction(
            () =>
              JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter
                .lastOffline === 2340,
          )
          const beforeReading = await stamp()
          await page.evaluate(() => {
            sessionStorage.offset = String(Number(sessionStorage.offset) + 60000)
          })
          await page.waitForTimeout(900)
          assert.equal(
            (await stamp()) === beforeReading,
            true,
            "Time advanced while reading the return report",
          )
          await report.tap()
          await rotate(width, height)
          const state = () =>
            page.evaluate(
              () =>
                JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter,
            )
          assert.equal((await state()).lastOffline, 2340)
          await tap("[data-action=watch]")
          await page.locator("[data-action=watch][aria-pressed=true]").waitFor()
          await away()
          assert.equal((await state()).lastOffline, 45)
          const panels = { town: ".tw-root", region: ".rg", depths: ".depths", reels: ".portable" }
          for (const [id, selector] of Object.entries(panels)) {
            const cave = id === "depths"
            await grid.press(cave ? "End" : "Home")
            await tap(id === "reels" ? "[data-tool=journal]" : "[data-local=" + id + "]")
            await page.locator(selector).waitFor()
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
            assert(await grid.isVisible())
            await tap("[data-close]")
            assert.equal(await page.locator(".here").getAttribute("data-index"), cave ? "87" : "0")
          }
          await page.locator("[data-action=travel]").waitFor({ timeout: 18000 })
        }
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
