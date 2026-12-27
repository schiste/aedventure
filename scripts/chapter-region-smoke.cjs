const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Start without a save. Only move the wall clock, never simulation state.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.setDefaultTimeout(7500)
    await page.addInitScript(() => {
      const now = Date.now.bind(Date)
      Date.now = () => now() + Number(sessionStorage.offset || 0)
    })
    const click = (selector) => page.locator(selector).click()
    const action = (id) => click(`[data-action="${id}"]`)
    const operation = (name) => click(`.rg [data-operation="${name}"]`)
    const visit = async () => {
      if (await page.locator(".more-nav").isVisible()) {
        await click(".more-nav")
        await click('.mobile-menu [data-place="region"]')
      } else await click('.docks [data-place="region"]')
      await page.locator(".rg").waitFor()
    }
    const leave = () => click(".passage .leave")
    const saved = () =>
      page.evaluate(
        () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).payload).chapter,
      )
    const capture = async (name) => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert(await page.locator(".rg").evaluate((e) => e.scrollWidth <= e.clientWidth))
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, name + ".jpg"), fullPage: true })
    }
    const advanceClock = (ms) =>
      page.evaluate((step) => {
        sessionStorage.offset = String(Number(sessionStorage.offset || 0) + step)
      }, ms)
    const away = async () => {
      await advanceClock(3600000)
      await click(".report [data-return=continue]")
    }
    await page.goto(url + "/app/?chapter=1")
    await page.locator("[data-crossing=direct]").click()
    await visit()
    assert.equal(await page.locator(".rg-hex").count(), 127)
    assert.equal(await page.locator(".rg-pin").count(), 10)
    assert.equal(await page.locator(".rg-pin[data-site='7']").count(), 0, "Tours lies beyond the grid")
    assert.equal(await page.locator('[data-operation="survey"]').count(), 0)
    await click('.rg-pin[data-site="1"]')
    await page.locator("[data-region-lock]").waitFor()
    assert.match(await page.locator("[data-region-distance]").innerText(), /\(6, 0\).*6 hex.*18 km/)
    const score = () =>
      page.evaluate(() => {
        const ui = document.querySelector(".rg-geography").getBoundingClientRect()
        const pin = (i) => document.querySelector('.rg-pin[data-site="' + i + '"]').getBoundingClientRect()
        const pitch = pin(0).width
        const axis = (i) => [
          (pin(i).x + pitch / 2 - ui.x) / pitch,
          (pin(i).y + pin(i).height / 2 - ui.y) / pitch,
        ]
        return { base: axis(0), cave: axis(1), pitch }
      })
    const overview = await score()
    assert(Math.abs(overview.cave[0] - overview.base[0] - 4.5) < 0.01)
    assert(Math.abs(overview.base[1] - overview.cave[1] - (3 * Math.sqrt(3)) / 2) < 0.01)
    await capture("region")
    await click(".rg-zoom")
    assert((await score()).pitch > 2 * overview.pitch)
    assert.equal(await page.locator('[data-operation="survey"]').count(), 0)
    await click(".rg-zoom")
    await leave()
    await action("play")
    await away()
    await action("restore")
    for (let n = 0; n < 11; n++) await away()
    await action("recruit")
    await page.locator("[data-action=travel]").waitFor({ timeout: 15000 })
    await away()
    await away()
    await click('[data-tab="studio"]')
    await action("flywheel")
    await action("gather")
    await away()
    await visit()
    await click('.rg-pin[data-site="1"]')
    await page.locator("[data-region-lock]").waitFor()
    await click('.rg-pin[data-site="2"]')
    await operation("survey")
    await page.locator('.rg-pin.charted[data-site="2"]').waitFor()
    assert.equal(await page.locator('[data-operation="settle"]').count(), 0)
    const covered = (await saved()).region.sites[2]
    assert.equal(covered.protected, true)
    assert.equal(covered.path.length, 2)
    await leave()
    await click('[data-tab="story"]')
    for (const id of ["travel", "cross", "listen", "share", "loft", "charter"]) await action(id)
    await visit()
    await page.locator('.rg-pin[data-site="9"][data-holder="ally"]').waitFor()
    await click('.rg-pin[data-site="2"]')
    await operation("settle")
    await page.locator('.rg-pin[data-site="2"][data-holder="relay"]').waitFor()
    await capture("region-relay")
    await click(".rg-tabs button:nth-child(2)")
    await click(".rg-plans button:nth-child(2)")
    const settings = page.locator(".rg-settings select")
    await settings.filter({ has: page.locator('option[value=""]') }).selectOption("9")
    await settings.filter({ has: page.locator('option[value="24"]') }).selectOption("4")
    await click(".rg-act")
    await page.locator(".rg-stop").waitFor()
    const before = await saved()
    await away()
    const after = await saved()
    assert.equal(after.region.policy, "trade")
    assert.equal(after.region.target, 9)
    assert.equal(after.region.sites[9].rank, 3)
    assert(after.town.supplies >= 4)
    assert(after.memory > before.memory)
    await click(".rg-plans button:last-child")
    await page.locator(".rg-warning").waitFor()
    assert.equal((await saved()).region.policy, "trade")
    const limit = page.locator(".rg-budget select")
    // A March preview cannot divert the running trade convoy or spend its reserve.
    assert.equal(await page.locator(".rg select:disabled").count(), 3)
    const preview = await saved()
    assert.equal(preview.region.target, 9)
    assert.equal(preview.region.reserve, 4)
    assert.equal(preview.region.budget, 1)
    await click(".rg-stop")
    await page.locator(".rg-stop").waitFor({ state: "hidden" })
    await click(".rg-plans button:last-child")
    assert.equal(await page.locator(".rg select:disabled").count(), 0)
    await limit.selectOption("3")
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).payload).chapter.region
          .budget === 3,
    )
    await limit.selectOption("1")
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).payload).chapter.region
          .budget === 1,
    )
    await capture("region-orders")
    assert.equal((await saved()).region.policy, "hold")
    await page.reload()
    await visit()
    await page.locator('.rg-pin[data-site="2"][data-holder="relay"]').waitFor()
    await page.setViewportSize({ width: 350, height: 812 })
    await click(".tools button:first-of-type")
    await click('.rg-pin[data-site="9"]')
    await page.locator('[data-operation="exchange"]').waitFor()
    await capture("region-phone")
    await click(".rg-tabs button:last-child")
    assert((await page.locator(".rg-entry").count()) > 0)
    // March is explicit. Gather still freezes war, and the distant trade
    // target prevents the army from recapturing a defecting relay on its own.
    await click(".rg-tabs button:nth-child(2)")
    await click(".rg-plans button:last-child")
    const warn = page.locator('.rg-warning[data-away="gather"]')
    assert.match(await warn.innerText(), /reprise au retour/i)
    await click(".rg-act.danger")
    await page.locator(".rg-stop").waitFor()
    assert.equal(await page.locator(".rg select:disabled").count(), 3)
    assert.equal(await limit.inputValue(), "1")
    // Hold while reviewing a return must protect us even after a full turn.
    await advanceClock(3600000)
    await page.locator(".report [data-return=warning]").waitFor()
    await page.keyboard.press("Escape")
    assert(await page.locator(".report [data-return=warning]").isVisible())
    const timer = await warn.innerText()
    const reading = await saved()
    for (let i = 0; i < 16; i++) {
      await advanceClock(3750)
      await page.waitForTimeout(500)
    }
    assert.equal(await warn.innerText(), timer)
    assert.equal((await saved()).region.turn, reading.region.turn)
    await click(".report [data-return=hold]")
    await page.locator(".rg-stop").waitFor({ state: "hidden" })
    assert.equal((await saved()).region.policy, "hold")
    assert.equal((await saved()).region.sites[2].holder, "relay")
    // Try the in-map exit, then resume March without changing the saved cap.
    await click(".rg-plans button:last-child")
    await click(".rg-act.danger")
    await page.locator(".rg-stop").waitFor()
    await click(".rg-tabs button:first-child")
    await page.locator(".rg-recall").press("Enter")
    await page.locator(".rg-recall").waitFor({ state: "hidden" })
    assert.equal((await saved()).region.policy, "hold")
    await click(".rg-tabs button:nth-child(2)")
    await click(".rg-plans button:last-child")
    await click(".rg-act.danger")
    await page.locator(".rg-stop").waitFor()
    await away()
    assert.equal((await saved()).region.policy, "march")
    assert.equal((await saved()).region.sites[2].holder, "relay")
    await leave()
    await click(".more-nav")
    await click('[data-menu="orders"]')
    assert(await page.locator("[data-review=march]").isVisible())
    await action("patrol")
    await away()
    await visit()
    await click('.rg-pin[data-site="2"][data-holder="rebel"]')
    const march = await saved()
    assert.equal(march.ledger.stoodDown, true)
    assert.equal(march.ledger.strikes, 1)
    assert.equal(march.ledger.holdings, -1)
    assert.equal(march.region.policy, "hold")
    await capture("region-rebellion")
    await operation("envoy")
    await operation("envoy")
    await page.locator('.rg-pin[data-site="2"][data-holder="ally"]').waitFor()
    assert.deepEqual(errors, [])
    console.log(
      "Touraine 127-hex grid, Bubble access, trade, offline reserve, reload, mobile layout, rebellion and diplomacy passed",
    )
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
