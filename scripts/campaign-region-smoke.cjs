const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Start without a save. Only move the wall clock, never simulation state.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      locale: "en-US",
      reducedMotion: "reduce",
    })
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.setDefaultTimeout(15000)
    await page.addInitScript(() => {
      const now = Date.now.bind(Date)
      Date.now = () => now() + Number(sessionStorage.offset || 0)
    })
    const click = (selector) => page.locator(selector).click()
    const action = (id) => click(`[data-action="${id}"]`)
    const operation = (name) => click(`.rg [data-operation="${name}"]`)
    const grid = page.locator(".grid")
    const pin = (id) => '.grid [data-site="' + id + '"]'
    const visit = async (id) => {
      // Inspect a real map cell, including cells outside the default camera.
      await grid.press("0")
      await click(pin(id))
      if (id < 2) await click("[data-local=region]")
      await page.locator('[data-region-site="' + id + '"]').waitFor()
    }
    const home = () => grid.press("Home")
    const orders = async () => {
      if (!(await page.locator(".rg-orders[open]").count())) await click(".rg-orders > summary")
    }
    const leave = () => click("[data-close]")
    const saved = () =>
      page.evaluate(
        () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign,
      )
    // The exported save is a separate worker reply after the visible snapshot.
    const committed = (policy) =>
      page.waitForFunction(
        (current) =>
          JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.region
            .policy === current,
        policy,
      )
    const capture = async (name) => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert(await page.locator(".rg").evaluate((e) => e.scrollWidth <= e.clientWidth))
      if (process.env.CAMPAIGN_SHOTS)
        await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, name + ".jpg"), fullPage: true })
    }
    const advanceClock = (ms) =>
      page.evaluate((step) => {
        sessionStorage.offset = String(Number(sessionStorage.offset || 0) + step)
      }, ms)
    const away = async () => {
      await advanceClock(3600000)
      await click(".report [data-return=continue]")
    }
    await quickStart(page, () => page.goto(url + "/app/"), true)
    await walkToStudio(page)
    await page.locator("[data-action=restore]").waitFor()
    await grid.waitFor()
    assert.equal(await page.locator(".grid [data-hex]").count(), 127)
    assert.equal(await page.locator(".grid [data-site]").count(), 10)
    assert.equal(await page.locator(pin(7)).count(), 0, "Tours lies beyond the grid")
    assert.equal(await page.locator(".rg-map, .rg-tabs, .docks, .more-nav, [data-tab=story]").count(), 0)
    await visit(2)
    assert.equal(await page.locator('[data-operation="survey"]').count(), 0)
    await page.locator("[data-region-lock]").waitFor()
    assert.equal(await page.locator(".rg-orders:visible, .rg-dispatches:visible").count(), 0)
    // A site may block supply while still permitting inspection of its field route.
    await click(".rg [data-local=survey]")
    await page.locator(".here[data-mode=survey]").waitFor()
    await leave()
    await page.locator("[data-region-site='2']").waitFor()
    await visit(1)
    await page.locator("[data-region-lock]").waitFor()
    assert.match(await page.locator(".here .caption").innerText(), /Bresme.*6, 0/i)
    assert.match(await page.locator("[data-region-distance]").innerText(), /6 hex.*18 km/)
    const score = () =>
      page.evaluate(() => {
        const pin = (i) =>
          document.querySelector('.grid [data-site="' + i + '"] path').getBoundingClientRect()
        const axis = (i) => [pin(i).x + pin(i).width / 2, pin(i).y + pin(i).height / 2]
        const base = axis(0)
        return { base, cave: axis(1), pitch: Math.abs(base[0] - axis(2)[0]) }
      })
    const overview = await score()
    assert(overview.pitch > 0)
    assert(Math.abs((overview.cave[0] - overview.base[0]) / overview.pitch - 4.5) < 0.01)
    assert(Math.abs((overview.base[1] - overview.cave[1]) / overview.pitch - (3 * Math.sqrt(3)) / 2) < 0.01)
    await capture("region")
    await grid.press("+")
    assert((await score()).pitch > overview.pitch)
    assert.equal(await page.locator('[data-operation="survey"]').count(), 0)
    await home()
    await action("play")
    await away()
    await action("restore")
    for (let n = 0; n < 11; n++) await away()
    await action("recruit")
    await page.locator("[data-action=travel]").waitFor({ timeout: 15000 })
    await away()
    await away()
    await click("[data-local=work]")
    await action("flywheel")
    await action("gather")
    await away()
    await visit(1)
    await page.locator("[data-region-lock]").waitFor()
    await visit(2)
    await operation("survey")
    await page.locator('.grid [data-site="2"].charted').waitFor()
    assert.equal(await page.locator('[data-operation="settle"]').count(), 0)
    const covered = (await saved()).region.sites[2]
    assert.equal(covered.protected, true)
    assert.equal(covered.path.length, 2)
    assert.match(await page.locator(".rg-note").innerText(), /pear trees/)
    assert.equal(await page.locator(".rg-orders:visible").count(), 0)
    await page.locator(".rg-dispatches:visible").waitFor()
    await home()
    for (const id of ["travel", "cross", "listen", "share", "loft", "charter"]) await action(id)
    await page.locator('.grid [data-site="9"][data-holder="ally"]').waitFor()
    await visit(2)
    await operation("settle")
    await page.locator('.grid [data-site="2"][data-holder="relay"]').waitFor()
    await capture("region-relay")
    const mandate = (stage) => page.locator('[data-governor="' + stage + '"]')
    const council = (key) => page.locator('[data-governor-action="' + key + '"]')
    await click('[data-governor="vacant"] > summary')
    await click('[data-governor-candidate="0"]')
    await mandate("supervised").waitFor()
    assert(await council("empower").isDisabled())
    await away()
    await council("empower").click()
    await mandate("free").waitFor()
    await page.setViewportSize({ width: 320, height: 740 })
    await advanceClock(3600000)
    await click("[data-return=history] summary")
    const report = page.locator("[data-return=history]")
    await report.getByText(/accordion/).waitFor()
    await report.getByText(/asks to govern itself/).waitFor()
    assert.equal(await report.getByText(/granted the governor autonomy/).count(),0)
    const received = await saved()
    const [order, policy, last] = received.absence.mandate
    assert.equal(order, "gather")
    assert.equal(policy, "hold")
    const news = received.world.events.filter(e => e.id > last)
    const dance = news.find(e => e.outcome.region?.[0] === "dance")
    const petition = news.find(e => e.outcome.region?.[0] === "petition")
    assert(dance.at < petition.at && dance.id === petition.cause)
    assert.equal(await report.locator("[data-return-event]").count(),news.length)
    assert(await report.evaluate(el => el.scrollWidth <= el.clientWidth))
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({path:path.join(process.env.CAMPAIGN_SHOTS,"region-news.jpg")})
    await click(".report [data-return=continue]")
    await mandate("petition").waitFor()
    assert(await council("away").isDisabled(), "Gather cannot sign an absent vote")
    await page.setViewportSize({ width: 320, height: 740 })
    const motion = page.locator("[data-relay-motion]")
    await motion.waitFor()
    assert(await motion.evaluate(el => el.scrollWidth <= el.clientWidth))
    const reason = (await saved()).region.governor.motion
    assert(reason)
    assert.equal(await council("amend").getAttribute("aria-pressed"), "false")
    await council("vote").click()
    await council("confirm").waitFor()
    await page.locator('[data-relay-grant="no"]').waitFor()
    await capture("region-petition")
    await page.keyboard.press("Escape")
    assert(await council("vote").isVisible())
    await council("amend").click()
    await council("vote").click()
    await page.locator('[data-relay-grant="yes"]').waitFor()
    await council("confirm").click()
    await mandate("vote").waitFor()
    await page.locator('[data-relay-vote="' + reason + '"]').waitFor()
    await away()
    await mandate("vote").waitFor()
    assert.equal((await saved()).region.sites[2].holder, "relay")
    await council("limit").click()
    await mandate("supervised").waitFor()
    assert.equal((await saved()).region.sites[2].statute, undefined)
    await council("recall").click()
    await mandate("vacant").waitFor()
    await click('[data-governor="vacant"] > summary')
    await page.setViewportSize({ width: 1366, height: 768 })
    await orders()
    await click(".rg-plans button:nth-child(2)")
    const settings = page.locator(".rg-settings select")
    await settings.filter({ has: page.locator('option[value=""]') }).selectOption("9")
    await settings.filter({ has: page.locator('option[value="24"]') }).selectOption("4")
    await click(".rg-orders .rg-act")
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
    await page.locator(".rg-orders .rg-warning").waitFor()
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
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.region
          .budget === 3,
    )
    await limit.selectOption("1")
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.region
          .budget === 1,
    )
    await capture("region-orders")
    assert.equal((await saved()).region.policy, "hold")
    const census = page.locator("[data-census]")
    await census.locator("summary").click()
    await census.getByRole("button", { name: /survey the next district/i }).click()
    await census.getByRole("button", { name: /deliver · keep 8/i }).click()
    await census.getByRole("button", { name: /stand down · reserve 8/i }).waitFor()
    await away()
    const quarry = await saved()
    assert(quarry.census.count >= 100)
    assert.equal(quarry.census.shift, 8)
    assert(quarry.town.supplies >= 8)
    assert(quarry.census.stone > 0)
    await census.getByRole("button", { name: /stand down · reserve 8/i }).click()
    await census.getByRole("button", { name: /deliver · keep 8/i }).waitFor()
    await away()
    const paused = (await saved()).census
    assert.equal(paused.shift, 0)
    assert.equal(paused.stone, quarry.census.stone)
    assert(paused.produced > quarry.census.produced)
    if (process.env.CENSUS_FIXTURE) {
      const payload = await page.evaluate(() => JSON.parse(localStorage.getItem("aedventure.game.save")).payload)
      require("node:fs").writeFileSync(process.env.CENSUS_FIXTURE, payload)
    }
    await page.reload()
    await page.locator('.grid [data-site="2"][data-holder="relay"]').waitFor()
    await page.setViewportSize({ width: 350, height: 812 })
    await click("[data-tool=more]")
    await click("[data-tool=language]")
    await visit(9)
    await page.locator('[data-operation="exchange"]').waitFor()
    await capture("region-phone")
    await click(".rg-dispatches > summary")
    assert((await page.locator(".rg-entry").count()) > 0)
    // March is explicit. Gather still freezes war, and the distant trade
    // target prevents the army from recapturing a defecting relay on its own.
    await orders()
    await click(".rg-plans button:last-child")
    const warn = page.locator('.rg-warning[data-away="gather"]')
    assert.match(await warn.innerText(), /reprise au retour/i)
    await click(".rg-orders .rg-act.danger")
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
    await committed("hold")
    assert.equal((await saved()).region.policy, "hold")
    assert.equal((await saved()).region.sites[2].holder, "relay")
    // Try the in-map exit, then resume March without changing the saved cap.
    await click(".rg-plans button:last-child")
    await click(".rg-orders .rg-act.danger")
    await page.locator(".rg-stop").waitFor()
    await click(".rg-orders > summary")
    await page.locator(".rg-recall").press("Enter")
    await page.locator(".rg-recall").waitFor({ state: "hidden" })
    await committed("hold")
    assert.equal((await saved()).region.policy, "hold")
    await orders()
    await click(".rg-plans button:last-child")
    await click(".rg-orders .rg-act.danger")
    await page.locator(".rg-stop").waitFor()
    await away()
    assert.equal((await saved()).region.policy, "march")
    assert.equal((await saved()).region.sites[2].holder, "relay")
    await leave()
    await click("[data-tool=orders]")
    assert(await page.locator("[data-review=march]").isVisible())
    await action("patrol")
    await away()
    await visit(2)
    await page.locator('.grid [data-site="2"][data-holder="rebel"]').waitFor()
    await committed("hold")
    const march = await saved()
    assert.equal(march.ledger.stoodDown, true)
    assert.equal(march.ledger.strikes, 1)
    assert.equal(march.ledger.holdings, -1)
    assert.equal(march.region.policy, "hold")
    await capture("region-rebellion")
    // The embargo can be handled without a new March. Free a named resident,
    // then scout the frontier and hand an escorted crossing back to them.
    await home()
    await click("[data-local=town]")
    await click('[data-town-tab="people"]')
    await page.locator(".tw-pick select").first().selectOption("-1")
    await page.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem("aedventure.game.save"))
      return JSON.parse(save.payload).campaign.town.residents[0].post === null
    })
    await leave()
    await visit(2)
    const network = page.locator("[data-region-network]")
    const networkAction = (key) => network.locator('[data-network-action="' + key + '"]')
    const tactic = (key) => network.locator('[data-region-tactic="' + key + '"]')
    await network.locator("summary").click()
    assert.equal(await networkAction("guard").count(), 0, "A fresh scout report is required")
    await networkAction("scout").click()
    await network.locator('[data-network-job="scout"]').waitFor()
    for (let i = 0; i < 17 && !(await networkAction("guard").count()); i++) {
      await advanceClock(3500)
      await page.waitForTimeout(425)
    }
    await networkAction("guard").click()
    const confirmCrossing = network.locator("[data-network-confirm]")
    await confirmCrossing.waitFor()
    assert.equal(await tactic("take").count(), 0, "Reviewing the risk does not start the encounter")
    await confirmCrossing.click()
    await tactic("take").click()
    await tactic("column").click()
    await tactic("move").click()
    await capture("region-live-escort")
    await tactic("delegate").click()
    await tactic("take").waitFor()
    // Let the ten-second encounter finish onscreen. Jumping the wall clock
    // on a busy runner can trigger an absence and correctly recall this escort.
    await network.locator('[data-network-job="guard"]').waitFor({ state: "hidden" })
    await page.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem("aedventure.game.save"))
      const { region, town } = JSON.parse(save.payload).campaign
      return !region.network.jobs.length && !town.residents[0].escort
    })
    const crossing = (await saved()).region
    assert(crossing.network.places[2].passage > crossing.turn, JSON.stringify(crossing.dispatches[0]))
    assert.equal(crossing.sites[2].holder, "rebel")
    await networkAction("sanction").click()
    await confirmCrossing.waitFor()
    assert.equal(await networkAction("lift").count(), 0, "Reviewing sanctions does not close trade")
    await confirmCrossing.click()
    await networkAction("lift").waitFor()
    await operation("envoy")
    await operation("envoy")
    await page.locator('.grid [data-site="2"][data-holder="ally"]').waitFor()
    assert.equal(await page.locator('[data-operation="exchange"]').count(), 0)
    await networkAction("lift").click()
    await page.locator('[data-operation="exchange"]').waitFor()
    assert.deepEqual(errors, [])
    if (process.env.CENSUS_FIXTURE) {
      await require("./campaign-teacher-pass.cjs")(browser, page.url(), process.env.CENSUS_FIXTURE)
    }
    console.log(
      "Single map, Bubble access, trade, offline reserve, reload, mobile rebellion, convoy custody and tactical handoff passed",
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
