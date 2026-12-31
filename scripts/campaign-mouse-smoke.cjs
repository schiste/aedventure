const { checkPlan, checkRefusal } = require("./campaign-crossing-smoke.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { road, atStudio, trackMap, restAtStudio } = require("./campaign-open.cjs")

const slot = "aedventure.game.save"
const course = [
  [6, 0],
  [5, 0],
  [4, 1],
  [3, 1],
  [2, 2],
  [1, 2],
  [0, 3],
  [0, 2],
  [0, 3],
]

// Use the rendered polygon, not the group bounds (names and arrows extend
// beyond the hex). Mouse coordinates must work without scrolling or force.
async function click(page, target) {
  await target.waitFor()
  const { x, y, hit, cover } = await target.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2
    const front = document.elementFromPoint(x, y)
    const cell = el.closest("[data-hex]")
    return {
      x,
      y,
      hit: cell ? front?.closest("[data-hex]") === cell : el.contains(front),
      cover: front?.outerHTML.slice(0, 100),
    }
  })
  assert(hit, target + " center covered by " + cover)
  await page.mouse.click(x, y)
}

async function layout(target) {
  const issues = await target.evaluate(async (el) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const issues = []
    const box = (el) => el.getBoundingClientRect()
    const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    const bar = document.querySelector(".road-bar")
    const sheet = document.querySelector(".road[data-at]")
    if (sheet) {
      const r = box(sheet)
      if (
        Math.abs(r.left + r.width / 2 - innerWidth / 2) > innerWidth * 0.03 ||
        r.bottom < innerHeight * 0.92 ||
        r.bottom > innerHeight + 1
      )
        issues.push("Story not centered at bottom")
      if (!bar || box(bar).top > innerHeight * 0.1) issues.push("Missing road header")
    }
    const hero = document.querySelector(".grid [data-grotto] path") ?? document.querySelector(".grid .hiker")
    const visible = (item, label) => {
      const r = box(item)
      if (
        !r.width ||
        !r.height ||
        r.left < 0 ||
        r.top < 0 ||
        r.right > innerWidth ||
        r.bottom > innerHeight ||
        (bar && overlap(r, box(bar))) ||
        (sheet && overlap(r, box(sheet)))
      )
        issues.push(label + " cropped or covered")
    }
    visible(hero, "Hero")
    visible(el, "Target")
    for (const control of document.querySelectorAll(".field-lens button, [data-map-walk]")) {
      if (
        !control.getClientRects().length ||
        control.closest("[inert]") ||
        getComputedStyle(control).visibility === "hidden"
      )
        continue
      visible(control, control.dataset.field ?? "Walk")
      const r = box(control)
      if (!control.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
        issues.push("Blocked " + control.outerHTML.slice(0, 90))
      if (control.matches("[data-map-walk]")) {
        const cell = box(el)
        const x = cell.x + cell.width / 2,
          y = cell.y + cell.height / 2
        if (
          Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) > cell.width
        )
          issues.push("Walk too far from target")
        if (overlap(r, box(hero))) issues.push("Walk covers Hero")
      }
    }
    return issues
  })
  assert.deepEqual(issues, [], String(target) + " " + issues.join(", "))
}

async function check(browser, url, width, height, locale) {
  const page = await browser.newPage({ viewport: { width, height }, locale, reducedMotion: "no-preference" })
  page.setDefaultTimeout(16000)
  const errors = []
  page.on("pageerror", (err) => {
    console.error(err.stack)
    errors.push(err.message)
  })
  // Freeze only the idle clock. The worker, camera and journey run normally.
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  const saved = () => page.evaluate((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload), slot)
  const press = (s) => click(page, page.locator(s))
  const hex = ([q, r]) => page.locator('.grid [data-q="' + q + '"][data-r="' + r + '"]')
  const polygon = (qr) => hex(qr).locator(":scope > path").first()
  const shot = async (label) => {
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({
        path: path.join(process.env.CAMPAIGN_SHOTS, "mouse-" + width + "-" + label + ".png"),
      })
  }
  const stories = new Set()
  const story = async (id, inside = false) => {
    const sheet = page.locator('.road[data-at="' + id + '"][data-inside="' + inside + '"]')
    await sheet.waitFor()
    const copy = sheet.locator(".road-scene:visible,.road-story:visible").first()
    await copy.waitFor()
    const line = (await copy.innerText()).trim()
    assert(line && !stories.has(line), "Story repeated at " + id)
    stories.add(line)
  }
  const noSpend = async (before) => {
    assert.equal(await page.locator(".world[data-walking=true]").count(), 0)
    const after = await saved()
    for (const key of ["heroMap", "clockSeconds", "discoveredCells"])
      assert.deepEqual(after[key], before[key])
    assert.deepEqual(after.campaign.crossing, before.campaign.crossing)
    assert.deepEqual(after.campaign.diary, before.campaign.diary)
  }
  const review = async (before) => {
    await press(before.campaign.crossing.active ? ".road-bar [data-paper]" : "dialog[open] [data-paper]")
    const journal = page.locator("dialog[open] [data-journal]")
    await click(page, journal.locator("summary"))
    const ids = (attr) =>
      journal
        .locator("[" + attr + "]")
        .evaluateAll((els, name) => els.map((el) => Number(el.getAttribute(name))), attr)
    assert.deepEqual(await ids("data-journal-stop"), before.campaign.crossing.visited)
    assert.deepEqual(await ids("data-diary-cell"), before.campaign.diary)
    if (before.campaign.diary.length) await shot("journal")
    await press("[data-crossing=close]")
    await noSpend(before)
  }
  await page.goto(url + "/app/")
  await press("[data-menu=new]:enabled")
  await story(0, true)
  const sameMap = await trackMap(page)
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  assert.equal(await page.locator("main").getAttribute("lang"), locale)
  await layout(polygon(course[0]))
  await shot("grotto")
  await press("[data-crossing=leave]")
  await story(0)
  await page.waitForFunction(
    (k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload).campaign.crossing.inside === false,
    slot,
  )
  const outside = await saved()
  assert.equal(outside.clockSeconds, 0)
  assert.deepEqual(outside.heroMap, { q: 6, r: 0 })
  await checkPlan(page)
  await shot("daylight")
  const fitted = await page.locator(".grid").getAttribute("viewBox")
  await press('[data-field="closer"]:visible')
  assert.notEqual(await page.locator(".grid").getAttribute("viewBox"), fitted)
  await press('[data-field="zoom"]:visible')
  assert.equal(await page.locator(".grid").getAttribute("viewBox"), fitted)
  await checkPlan(page)
  const atBresme = await page.locator(".road-scene").innerText()
  // The ink is visible but the Studio hex isn't. Use the actual projected
  // outline center so no DOM automation can bypass world hit testing.
  const studio = await page.locator('.grid [data-road-stop="6"]').boundingBox()
  await page.mouse.click(studio.x + studio.width / 2, studio.y + studio.height / 2)
  await checkRefusal(page, 0, 3, "shiver")
  assert.equal(await hex([0, 3]).getAttribute("data-sight"), "hidden")
  assert.equal(await hex([0, 3]).isVisible(), false)
  assert.equal(await page.locator(".road-scene").innerText(), atBresme)
  await noSpend(outside)
  await click(page, polygon([5, 1]))
  await checkRefusal(page, 5, 1, "shiver")
  // Only the endpoints are labelled while a nearby hex is blocked.
  assert.deepEqual(await page.locator(".itinerary .road-label").allTextContents(), ["Bresme", "Studio Echo"])
  assert.equal(await page.locator(".road-scene").innerText(), atBresme)
  await noSpend(outside)
  await shot("shiver")
  const north = Number(await hex([0, 2]).getAttribute("data-hex"))
  const walk = page.locator("[data-map-walk]:visible")
  let rest = 0
  for (let i = 1; i < course.length; i++) {
    if (i === 7) rest = (await restAtStudio(page)).clockSeconds - 360
    const [q, r] = course[i],
      target = polygon(course[i])
    const before = await saved()
    await layout(target)
    await click(page, target)
    await walk.waitFor()
    if (i <= 6) assert.equal(await hex(course[i]).getAttribute("data-road-target"), String(road[i]))
    else assert.equal(await hex(course[i]).getAttribute("aria-pressed"), "true")
    await layout(target)
    if (i <= 6) {
      assert.equal(await page.locator("[data-road-refusal]").count(), 0)
      assert.equal(await page.locator("[data-skill=fear].blocked").count(), 0)
      await checkPlan(page)
    }
    await noSpend(before)
    if (i === 5) await shot("cart-track")
    if (i === 1 || i >= 6) await shot("target-" + i)
    console.log("Confirm", i, width)
    await click(page, walk)
    await page.locator(".world[data-walking=true]").waitFor()
    await page.waitForFunction(
      ({ slot, clock }) => JSON.parse(JSON.parse(localStorage.getItem(slot)).payload).clockSeconds >= clock,
      { slot, clock: i * 60 + rest },
    )
    await page.locator(".world[data-walking=true]").waitFor({ state: "detached" })
    await sameMap()
    const state = await saved()
    assert.equal(state.clockSeconds, i * 60 + rest)
    assert.deepEqual(state.heroMap, { q, r })
    assert.deepEqual(state.campaign.crossing.trail, road.slice(0, i + 1))
    if (i >= 6) assert.deepEqual(state.campaign.diary, i === 6 ? [] : [north])
    if (i < 6) await story(road[i])
    if (i === 1 || i === 6 || i === 7) {
      const current = i === 7 ? ".field-diary" : i === 1 ? ".road-scene" : ""
      await press(".here [data-diary]")
      const book = page.locator("dialog.pocket-diary[open]")
      await book.waitFor()
      if (current)
        assert.equal(await book.locator("article p").innerText(), await page.locator(current).innerText())
      assert.equal(await book.locator("footer span").innerText(), i + 1 + " / " + (i + 1))
      assert(await book.locator("[data-diary-next]").isDisabled())
      if (i === 1) assert.match(await book.locator("article").innerText(), /Yabetja/)
      assert(
        await book.locator("article p").evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 17),
      )
      await shot("diary-" + i)
      await press("[data-diary-prev]")
      assert.equal(await book.locator("footer span").innerText(), i + " / " + (i + 1))
      await press("[data-diary-next]")
      await press("[data-close-diary]")
      await noSpend(state)
    }
    if (i === 7) {
      // The first impression belongs to the Hero. Inspecting the actual
      // site is optional and cannot perform the offered action.
      const spot = page.locator("[data-look-closer]")
      const finding = spot.locator("[data-address='46']")
      assert.equal(await spot.count(), 1)
      assert.equal(await finding.isVisible(), false)
      await shot("first-impression")
      await press("[data-look-closer] > summary")
      await finding.waitFor()
      await noSpend(state)
      await press("[data-look-closer] > summary")
      await press("[data-expand][aria-expanded=true]")
    }
    if (i === 1) await review(state)
    if (i === 6) {
      await atStudio(page)
      assert.equal(await page.locator("[data-road-plan]").count(), 0)
      assert.equal(await page.locator(".grid [data-sight=clear]").count(), 7)
      await shot("arrival")
    }
  }
  await page.reload()
  await atStudio(page)
  const returned = await saved()
  assert.deepEqual(returned.campaign.diary, [north])
  assert.deepEqual(returned.heroMap, { q: 0, r: 3 })
  await press("[data-game-menu=open]")
  await press("[data-menu=inventory]")
  await review(returned)
  assert.deepEqual(errors, [])
  console.log("Mouse-only opening, world round trip and diary passed", width, height, locale)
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
    await check(browser, url, 1866, 900, "fr")
    await check(browser, url, 1366, 768, "en")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
