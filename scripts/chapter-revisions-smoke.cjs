const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const slot = "aedventure.chapter1.grotto"
async function check(browser, url, width, height, locale) {
  const phone = width < 760
  const context = await browser.newContext({
    viewport: { width, height },
    locale,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
  })
  const page = await context.newPage()
  page.setDefaultTimeout(45000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const el = (s) => page.locator(s)
  const tap = (s) => (phone ? el(s).tap() : el(s).click())
  const menu = (id) => tap('[data-menu="' + id + '"]')
  const record = (suffix = "") => page.evaluate((key) => localStorage.getItem(key), slot + suffix)
  const payload = async (suffix = "") => JSON.parse(JSON.parse(await record(suffix)).payload)
  const modal = el("dialog[data-game-menu][open]")
  const shot = async (label) => {
    if (process.env.CHAPTER_SHOTS)
      await page.screenshot({
        path: path.join(process.env.CHAPTER_SHOTS, "menu-" + width + "-" + label + ".png"),
      })
  }
  const crossing = el('.road[data-at="0"][data-inside=true]')
  await page.goto(url + "/app/?chapter=1")
  await menu("new")
  await crossing.waitFor()
  await tap('[data-game-menu="open"]:visible')
  await menu("slots")
  const slotKey = slot + ".manual.1"
  const save = async (name) => {
    await el('[data-slot="1"] input').fill(name)
    await tap('[data-save-slot="1"]')
    await menu("confirm")
    await page.waitForFunction(
      ([key, name]) => {
        try {
          return JSON.parse(localStorage.getItem(key))?.name === name
        } catch {
          return false
        }
      },
      [slotKey, name],
    )
    await el('[data-save-slot="1"]:enabled').waitFor()
  }
  for (const name of ["Alpha", "Bravo", "Charlie", "Delta", "Foxtrot"]) await save(name)
  await tap('[data-history="1"] summary')
  await el('[data-copy="1"]').first().waitFor()
  const labels = async (sel) => el(sel + " strong").allTextContents()
  assert.deepEqual(await labels('[data-checked="true"]'), ["Foxtrot", "Delta"])
  assert.deepEqual(await labels('[data-revision="true"]'), ["Delta", "Charlie", "Bravo"])
  assert.equal(await el('[data-copy="2"]').count(), 0)
  await el('[data-checked="true"]').first().scrollIntoViewIfNeeded()
  await shot("archive")
  const external = async (value) => {
    const peer = await page.context().newPage()
    try {
      await peer.route("**/storage-peer.html", (route) =>
        route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Storage test</title>" }),
      )
      await peer.goto(url + "/storage-peer.html")
      await peer.evaluate(([key, value]) => localStorage.setItem(key, value), [slotKey, value])
    } finally {
      await peer.close()
    }
  }
  await tap('[data-copy="1"]:first-of-type')
  await el("[data-menu=confirm]").waitFor()
  await external("damaged")
  await menu("confirm")
  await el("[data-menu=confirm]").waitFor({ state: "detached" })
  assert.equal(await record(".manual.1"), "damaged")
  await page.reload()
  await crossing.waitFor()
  await tap('[data-game-menu="open"]:visible')
  await menu("slots")
  await tap('[data-history="1"] summary')
  await tap('[data-copy="1"]:first-of-type')
  await el("[data-menu=confirm]").waitFor()
  assert.match(await modal.innerText(), /Foxtrot/)
  await Promise.all([page.waitForEvent("load"), menu("confirm")])
  await crossing.waitFor()
  assert.equal(await record(".manual.1"), "damaged", "Restoring should not replace a named save")
  assert.equal((await payload()).chapter.crossing.active, true)
  await tap('[data-game-menu="open"]:visible')
  await menu("slots")
  await page.evaluate(() => Object.defineProperty(window, "indexedDB", { value: undefined }))
  await save("Offline")
  await el("dialog [role=status]")
    .filter({ hasText: /indisponible|unavailable/ })
    .last()
    .waitFor()
  assert.deepEqual(errors, [])
  console.log(
    "Three revisions, two verified snapshots, concurrent edit protection, corrupt primary and unavailable IDB passed",
    width,
    locale,
  )
  await context.close()
}
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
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
