const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

async function check(browser, url, width, height, locale) {
  const phone = width < 760
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
    locale,
  })
  page.setDefaultTimeout(45000)
  const errors = []
  page.on("pageerror", (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  const grid = page.locator(".grid")
  const cell = (q, r) => grid.locator(`[data-q="${q}"][data-r="${r}"]`)
  const select = (el) => (phone ? el.tap() : el.click())
  const button = (selector) => select(page.locator(selector))

  const capture = async (label) => {
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, `discovery-${width}-${label}.png`) })
  }
  const saved = () =>
    page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload))
  // Keep the idle clock still. Only an explicit journey can spend game time.
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  await quickStart(page, () => page.goto(url + "/app/"))

  await walkToStudio(page, button)
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  const tap = async (el) => (phone ? el.tap() : el.click())
  const action = async (v) => {
    const el = page.locator('.within [data-discover="' + v + '"]')
    await el.waitFor()
    assert(await el.isEnabled(), v)
    const prior = JSON.stringify((await saved()).campaign.discovery ?? {})
    await tap(el)
    await page.waitForFunction(
      (before) =>
        JSON.stringify(
          JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign
            .discovery ?? {},
        ) !== before,
      prior,
    )
    await el.waitFor({ state: "detached" })
    console.log("Action", v, width)
  }
  const state = () => saved().then((s) => s.campaign.discovery)
  const captureAt = async (n) => {
    await page.waitForTimeout(300)
    await capture(n)
  }
  const studio = cell(0, 3).locator(":scope > path").first()
  const pin = (n) => grid.locator(`[data-sites-for="0"] [data-section="${n}"] .site-hit`)
  const location = async (n, source) => {
    const matches = (await state())?.located?.filter(([address]) => address === n) ?? []
    assert.deepEqual(matches, source ? [[n, source]] : [], "Studio section " + n)
  }
  const unknown = async (n) => {
    await location(n)
    assert.equal(await pin(n).count(), 0)
    assert.equal(await page.locator(`[data-guide="${n}"], [data-lead="${n}"]`).count(), 0)
  }
  for (let i = 0; i < 8 && (await studio.boundingBox()).width < 315; i++) await grid.press("=")
  const stop = async (n, source) => {
    const before = await saved()
    if (source) {
      // A clue is a place to walk to, never a free visit or a claim.
      await location(n, source)
      assert(!before.campaign.discovery.done.some(([address]) => address === n))
      await tap(page.locator('[data-lead="' + n + '"]'))
      await grid.locator(".local-trail .trail-tip").first().waitFor()
      if (n === 8) await captureAt("trail")
      // Re-query the hit surface after the lead has moved the camera.
      await tap(pin(n))
    } else {
      // The unmarked cell immediately west of Studio is still selectable.
      const box = await studio.boundingBox()
      const x = box.x + box.width / 4,
        y = box.y + box.height / 2
      if (phone) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    await page.locator("[data-local-move]").waitFor()
    if (!source) {
      await unknown(n)
      assert.doesNotMatch(await page.locator(".here").innerText(), /Cable cart|Charrette à câbles|Garget/i)
      await captureAt("unmarked")
    }
    assert.equal(await page.locator(".journey").count(), 0)
    assert.equal(await page.locator(`.within [data-address="${n}"]`).count(), 0)
    assert.deepEqual(await saved(), before, "Preview changed the worker save")
    await button("[data-local-move]")
    await page.locator('.within [data-address="' + n + '"]').waitFor()
    await page.waitForFunction(
      (n) =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.field
          .local === n,
      n,
    )
    await location(n, source ?? "walk")
    assert.equal(await pin(n).count(), 1)
  }
  const charted = async (q, r) => {
    assert(await cell(q, r).getAttribute("data-clue"))
    assert.equal(await cell(q, r).getAttribute("data-sight"), "charted")
  }
  for (const [q, r] of [
    [0, 1],
    [3, 3],
    [-1, 1],
    [-3, 2],
    [2, 4],
  ])
    assert.equal(await cell(q, r).getAttribute("data-clue"), null)
  await grid.locator('[data-neighbourhood="0"]').waitFor({ state: "attached" })
  for (const n of [21, 8, 23, 33, 28, 18, 38]) await unknown(n)
  assert.equal(await grid.locator('[data-sites-for="0"] [data-poi]').count(), 0)
  assert.equal(await grid.locator('[data-osm="way/75992513"], [data-survey-source="way/75992513"]').count(), 0)
  const departure = await saved()
  await captureAt("map")
  // A quick start skips the floorboard and earns its bag out in the field.
  assert.equal(await page.locator("[data-bag]").count(), 0)
  await stop(21)
  assert.equal((await saved()).clockSeconds - departure.clockSeconds, 10)
  await unknown(8)
  const unclaimed = await state()
  assert.equal(unclaimed.done.length, 0)
  await page.reload()
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await page.locator('[data-discover="strip"]').waitFor()
  assert.deepEqual(await state(), unclaimed)
  await unknown(8)
  await captureAt("cart")
  await action("strip")
  await page.locator('[data-lead="8"]').waitFor()
  assert.equal((await state()).wire, 2)
  await button("[data-bag]")
  const wire = page.locator('[data-item="item.wire"]')
  await wire.waitFor()
  assert.match(await wire.innerText(), /× 2/)
  await button("[data-menu=back]")
  await unknown(23)
  await stop(8, "wire")
  await location(14, "walk") // The route crossed this 500 m cell between the cart and mill.
  await action("repair")
  assert.equal(await page.locator("[data-reveal]").count(), 2)
  await charted(0, 1) // lamp
  await charted(3, 3) // repair event
  await page.locator("[data-mill]").waitFor()
  assert.equal((await state()).wire, 1)
  await captureAt("mill")
  await unknown(33)
  await stop(23, "lamp")
  await action("listen")
  await charted(-1, 1) // trained ear
  await page.locator('[data-lead="33"]').waitFor()
  assert.equal((await state()).ear, true)
  await unknown(28)
  await stop(33, "ear")
  await location(21, "walk") // Retracing the path cannot duplicate its first source.
  await action("coppice")
  await page.locator('[data-lead="28"]').waitFor()
  await unknown(18)
  await stop(28, "timber")
  await captureAt("traveller")
  await action("share")
  await charted(-3, 2) // key
  await page.locator('[data-lead="18"]').waitFor()
  assert.equal((await state()).key, true)
  await button("[data-bag]")
  for (const id of ["spare_key", "timber", "mill_lamp", "wire", "lindquist_map"])
    await page.locator('[data-item="item.' + id + '"]').waitFor()
  assert.doesNotMatch(await wire.innerText(), /× 2/)
  await captureAt("bag")
  await button("[data-menu=back]")
  await stop(18, "traveller")
  await unknown(38)
  await action("archive")
  await charted(2, 4) // reading three charts
  await page.locator('[data-lead="38"]').waitFor()
  await stop(38, "register")
  const memory = (await saved()).campaign.memory
  await action("enter")
  await page.locator('[data-discover="steps"]').waitFor()
  await captureAt("vault")
  await action((await state()).run.mirrored ? "channel" : "steps")
  await page.locator('[data-discover="trace"]').waitFor()
  await page.reload()
  await page.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await page.locator('[data-discover="trace"]').waitFor()
  assert.equal((await state()).run.room, 1)
  await action("trace")
  await page.locator('[data-discover="bank"]').waitFor()
  await captureAt("reel")
  await action("bank")
  await page.locator('[data-discover="bank"]').waitFor({ state: "detached" })
  await page.waitForFunction(
    (memory) =>
      JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.memory ===
      memory + 1,
    memory,
  )
  assert.equal((await state()).run, null)
  assert.equal((await state()).done.length, 7)
  assert.equal((await saved()).campaign.town.supplies, 6)
  assert.deepEqual(errors, [])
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
