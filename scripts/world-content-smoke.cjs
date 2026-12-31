// Exercise data-only stories through the same command path as a real player.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { chromium, webkit } = require("playwright")
async function run() {
  const Runtime = await loadRuntime()
  const g = new Runtime()
  const snapshot = () => g.snapshot()
  const choose = (action, ok = true) => {
    const result = g.campaignAction(action)
    assert.equal(result.accepted, ok, JSON.stringify([action, result.blocker]))
  }
  const row = (id) => snapshot().storyChoices?.find((x) => x.id === id)
  const pick = (id, ok = true) => {
    const offer = row(id)
    assert(offer, "Missing story " + id + " · " + snapshot().storyChoices?.map((r) => r.id))
    assert.equal(offer.enabled, ok, JSON.stringify(offer))
    const cmd = { compose: [offer.key, offer.revision] }
    choose(cmd, ok)
    return cmd
  }
  choose("begin")
  assert(!row("seed.knock"))
  choose({ compose: [0, 0] }, false)
  choose({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    choose({ crossing: { go: { from, to } } })
    from = to
  }
  assert(!row("seed.knock"))
  choose("play")
  choose("restore")
  g.tick(500)
  choose("recruit")
  g.tick(300)
  const starting = g.exportSave()
  const initial = snapshot().resources.bassline
  const paid = pick("seed.knock")
  assert.equal(snapshot().resources.bassline, initial - 4)
  choose(paid, false)
  assert.equal(snapshot().resources.bassline, initial - 4)
  const fork = g.exportSave()
  const rejected = row("seed.pipe")
  pick("seed.stairs")
  pick("seed.retreat")
  choose({ compose: [rejected.key, rejected.revision] }, false)
  pick("seed.stairs")
  pick("seed.pump")
  pick("seed.mulch")
  pick("seed.harvest", false)
  const waiting = g.exportSave()
  g.importSave(waiting)
  g.runOfflineCatchup(3600)
  pick("seed.harvest")
  const good = snapshot().campaign.town.supplies
  assert(good >= 3)
  pick("seed.school", false)
  const stone = snapshot().resources.stone
  pick("seed.trade")
  assert.equal(snapshot().resources.stone, stone + 2)
  assert(!row("seed.school"))
  g.importSave(fork)
  pick("seed.pipe")
  pick("seed.mulch")
  g.tick(13)
  pick("seed.harvest")
  assert.equal(snapshot().campaign.town.supplies, good - 2)
  choose("flywheel")
  pick("seed.trade")
  const beforeOrders = g.exportSave()
  assert(!row("seed.invoice"))
  pick("seed.order")
  assert.equal(snapshot().campaign.orders, "gather")
  pick("seed.invoice")
  assert(!row("seed.invoice"))
  g.importSave(beforeOrders)
  choose("gather")
  assert(row("seed.invoice"))
  pick("seed.invoice")
  g.importSave(g.exportSave())
  assert(!row("seed.invoice"))
  console.log(
    "New campaign · six moves, blocked/stale orders, two nursery routes, timed harvest and native gathering passed",
  )
  if (process.env.WORLD_FIXTURE) {
    const populated = fs.readFileSync(process.env.WORLD_FIXTURE, "utf8")
    g.importSave(populated)
    pick("seed.knock")
    pick("seed.stairs")
    pick("seed.pump")
    pick("seed.mulch")
    g.tick(14)
    pick("seed.harvest")
    pick("seed.school")
    assert(snapshot().campaign.town.residents[0].practice.methods & 16)
    pick("pleats.hear")
    const hearing = g.exportSave()
    pick("pleats.trace")
    pick("pleats.margin", false)
    g.tick(46)
    pick("pleats.margin")
    const before = snapshot().campaign.memory
    pick("pleats.archive")
    assert.equal(snapshot().campaign.memory, before + 1)
    assert(!row("pleats.return"))
    g.importSave(hearing)
    pick("pleats.rattle")
    g.tick(46)
    pick("pleats.echo")
    pick("pleats.return")
    const start = snapshot().campaign.town.supplies
    pick("pleats.lesson")
    g.importSave(g.exportSave())
    const resident = snapshot().campaign.town.residents[0]
    assert.equal(resident.practice.methods & 144, 144)
    assert(resident.practice.sources[4].story && resident.practice.sources[7].story)
    assert.notEqual(resident.practice.sources[4].story, resident.practice.sources[7].story)
    assert.equal(snapshot().campaign.town.supplies, start - 3)
    assert(!row("pleats.lesson"))
    console.log(
      "Independent delegation · both investigations, exclusive votes, persistent household practices and shared supplies passed",
    )
  }
  g.free()
  if (process.argv.includes("--worker")) return
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
    for (const [width, locale] of [
      [375, "en"],
      [320, "fr"],
    ]) {
      const page = await browser.newPage({ locale, viewport: { width, height: 720 }, hasTouch: true })
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      await page.addInitScript((payload) => {
        const key = "aedventure.game.save"
        Date.now = () => 1900000000000
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ at: Date.now(), payload }))
      }, starting)
      await page.goto(url + "/app/")
      const open = async () => {
        const disclosure = page.locator("[data-stories]")
        await disclosure.waitFor()
        if (!(await disclosure.evaluate((el) => el.open))) await disclosure.locator("summary").click()
      }
      await open()
      const choice = (id) => page.locator('[data-story="seed.' + id + '"]')
      await choice("knock").waitFor()
      assert((await choice("knock").textContent()).includes(locale === "fr" ? "Répondre" : "Answer"))
      const map = await page.locator(".world .grid").elementHandle()
      await choice("knock").tap()
      await choice("stairs").waitFor()
      if (process.env.WORLD_SHOTS) {
        await choice("stairs").scrollIntoViewIfNeeded()
        await page.screenshot({ path: path.join(process.env.WORLD_SHOTS, "nursery-" + locale + ".jpg"), quality: 92 })
      }
      await choice("stairs").tap()
      await choice("pump").waitFor()
      assert(await map.evaluate((el) => el.isConnected))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.waitForFunction(
        () =>
          JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.authored
            ?.revision === 2,
      )
      await page.reload()
      await open()
      await choice("pump").waitFor()
      assert.deepEqual(errors, [])
      await page.close()
      console.log("Authored encounter, map continuity and reload passed", locale, width)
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
