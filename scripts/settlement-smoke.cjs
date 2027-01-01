// All mutations go through the public runtime. The optional household fixture
// comes from the live regional walkthrough, with no edited campaign state.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { chromium, webkit } = require("playwright")
const pack = require("../packages/add-content/src/content/world/river.pack.json")

async function run() {
  const Runtime = await loadRuntime()
  const g = new Runtime()
  const state = () => g.snapshot()
  const place = () => state().communities?.find((t) => t.id === pack.settlement.id)
  const rows = () => state().storyChoices ?? []
  const row = (id) => rows().find((x) => x.id === id)
  const send = (a, ok = true) => {
    const response = g.campaignAction(a)
    assert.equal(response.accepted, ok, JSON.stringify([a, response.blocker]))
  }
  const pick = (id, ok = true) => {
    const r = row(id)
    assert(r, id + " missing from " + rows().map((v) => v.id))
    assert.equal(r.enabled, ok, id + " " + r.label[0])
    const action = { compose: [r.key, r.revision] }
    send(action, ok)
    return action
  }
  const move = (q, r) => {
    const snap = state(),
      cell = snap.hexes.findIndex((x) => x.q === q && x.r === r)
    const route = snap.footRoutes?.routes[cell]
    assert(
      route,
      "cannot walk from " + JSON.stringify(snap.heroMap) + " to " + cell + " in " + snap.campaign.scene,
    )
    const { exposed, limit, rescue } = route
    assert.equal(route.path.length, 2)
    send({ foot: { move: { from: snap.footRoutes.from, cell, exposed, limit, rescue } } })
    assert.equal(state().heroMap.q, q)
    assert.equal(state().heroMap.r, r)
    return cell
  }
  send("begin")
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    assert(!place())
    send({ crossing: { go: { from, to } } })
    from = to
  }
  send("play")
  send("restore")
  g.tick(500)
  send("recruit")
  g.tick(300)
  assert(!row("river.meet"))
  const studio = g.exportSave()
  const cell = move(...pack.settlement.location)
  assert.equal(place().met, false)

  const first = pick("river.meet")
  send(first, false)
  const town = g.exportSave()
  assert.equal(place().people.length, 4)
  assert(!row("river.court.enter"))
  pick("river.filter", false)
  const trade = row("river.trade")
  const initialStock = place().status[0]
  assert(place().status[5] > 0, "work predates first contact")
  pick("river.trade")
  assert.equal(place().status[0], initialStock - 2)
  send({ compose: [trade.key, trade.revision] }, false)
  g.importSave(town)
  move(0, 3)
  assert(!row("river.trade"))
  assert.equal(place().people.length, 0)
  g.tick(120)
  move(...pack.settlement.location)
  assert(place().status[5] >= 3)
  g.importSave(town)
  g.tick(1200)
  const whole = place()
  assert(whole.people.every((p) => p[1][1] > 0))
  for (const [,person] of whole.people) {
    assert.equal(person[10],person[0]<16 ? 0 : person[0]<65 ? 1 : 2)
    if (person[10] === 0) assert.equal(person[1],2)
    if (person[10] === 2) assert.notEqual(person[1],1)
  }
  assert(whole.people.some((p) => p[1][7] > 0))
  assert(whole.status[8] > 0)
  assert(whole.school[1] > 0 && whole.school[2] > 0 && whole.school[3] <= whole.status[5])
  assert.equal(whole.people[whole.school[2]-1][1][9],whole.school[1])
  assert.equal(whole.status[4], 0)
  assert(whole.habitats.every(([, n, cap]) => n >= 0 && n <= cap))
  g.importSave(town)
  for (let i = 0; i < 20; i++) g.tick(60)
  assert.deepEqual(place(), whole)
  g.importSave(g.exportSave())
  assert.deepEqual(place(), whole)

  g.importSave(town)
  pick("river.mandate")
  const consent = g.exportSave()
  const stages = new Set()
  for (let n = 0; n < 40 && !row("river.strike"); n++) {
    g.tick(60)
    const s = place().status
    stages.add(s[4] === 0 ? s[9] : s[4] + 1)
  }
  assert.deepEqual([...stages], [0, 1, 2, 3])
  assert(!row("river.trade"))
  pick("river.strike", false)
  g.importSave(consent)
  pick("river.recall")
  g.tick(1200)
  assert.equal(place().status[4], 0)
  g.importSave(town)
  const forks = new Set()

  for (let run = 0; run < 5; run++) {
    pick("river.sluice.enter")
    const ids = rows().map((v) => v.id)
    forks.add(ids.join())
    assert.equal(ids.length, 3)
    assert(!row("river.trade"))

    pick("river.sluice.exit")
  }
  assert(forks.size > 1)
  const beforeRisk = g.exportSave()
  let lost = false
  for (let run = 0; run < 16 && !lost; run++) {
    pick("river.sluice.enter")
    for (let turn = 0; turn < 16; turn++) {
      if (row("river.sluice.recover")) {
        assert(!row("river.sluice.claim"))
        pick("river.sluice.recover")
        lost = true
        break
      }
      if (row("river.sluice.claim")) {
        pick("river.sluice.exit")
        break
      }
      const options = rows().filter((x) => x.enabled && !x.id.endsWith(".exit"))
      const ranked =
        options.find((x) => x.id.endsWith(".lip")) ??
        options.find((x) => x.id.endsWith(".grate")) ??
        options[0]
      pick(ranked.id)
    }
  }
  assert(lost, "reckless expeditions should risk exhaustion")
  assert(!row("river.court.enter"))
  g.importSave(beforeRisk)
  const rooms = new Set()
  const visit = (v) => {
    const prefix = v.id + "."
    pick(prefix + "enter")
    let turns = 0
    while (!row(prefix + "claim")) {
      assert(++turns < 32, "blocked vault " + rows().map((v) => v.id))
      const before = rows()
      g.importSave(g.exportSave())
      assert.deepEqual(rows(), before)
      const choices = before.filter(
        (r) => r.id.startsWith(prefix + "left.") || r.id.startsWith(prefix + "right."),
      )
      if (choices.length) {
        assert.equal(choices.length, 2)
        assert.notEqual(choices[0].id.split(".").at(-1), choices[1].id.split(".").at(-1))
        const choice = choices.find((x) => /rats|bailiff/.test(x.id)) ?? choices[0]
        rooms.add(choice.id.split(".").at(-1))
        pick(choice.id)
      } else {
        const moves = before.filter((r) => r.enabled && r.id.startsWith(prefix + "move."))
        assert(moves.length, "no legal move " + before.map((v) => v.id))
        pick((moves.find((x) => /lid|bind/.test(x.id)) ?? moves[0]).id)
      }
    }
    const vault = place().vaults.find((x) => x[1][0])
    assert.equal(vault[1][1], v.depth)
    send(pick(prefix + "claim"), false)
  }
  visit(pack.vaults[0])
  pick("river.trace")
  visit(pack.vaults[1])
  assert(row("river.reserve"))
  pick("river.market")
  assert(!row("river.reserve"))
  assert(rooms.size >= 2)
  console.log(
    "The Fifth Bucket · real route, contacts, peer learning, split time, rights, trade, two vaults and ruling passed",
    [...rooms],
  )
  if (process.env.WORLD_FIXTURE) {
    g.importSave(fs.readFileSync(process.env.WORLD_FIXTURE, "utf8"))
    move(...pack.settlement.location)
    if (process.env.WORLD_DEMO)
      fs.writeFileSync(
        process.env.WORLD_DEMO,
        JSON.stringify({ at: Date.UTC(2025, 0, 1), payload: g.exportSave() }),
      )
    pick("river.meet")
    pick("river.filter")
    const afterFilter = g.exportSave()
    // A fork of the earned visit leaves time for a local school. One
    // observed version comes home, without replacing the original teacher.
    if (!row("river.second_weave")) g.tick(1200)
    const stockBefore = state().campaign.town.supplies
    const receipt = pick("river.second_weave")
    g.importSave(g.exportSave())
    const copy = state().campaign.town.residents.find(p => p.practice.methods & 256).practice
    assert(copy.sources[8].story && copy.versions[0] & 256)
    assert.equal(state().campaign.town.supplies,stockBefore-1)
    assert.equal(state().campaign.town.editions.at(-1)[8],place().school[3])
    send(receipt,false)
    assert(!row("river.second_weave"))
    g.importSave(afterFilter)
    move(0, 3)
    for (const id of ["knock", "stairs", "pump", "mulch"]) pick("seed." + id)
    g.tick(14)
    pick("seed.harvest")
    pick("seed.school")
    send({ town: "festival" })
    const bed = state().campaign.town.residents.find((p) => p.practice.methods & 512)
    assert(
      bed?.practice.sources[9]?.party,
      "the nursery and the weaver's practices should recombine at a feast",
    )
    console.log("The new filter and the old nursery produced a wicking bed at a Studio feast")
    g.importSave(afterFilter)
    pick("river.tutor")
    pick("river.release")
    pick("river.mandate")
    const backup = g.exportSave()
    g.runOfflineCatchup(28800)
    const result = place()
    assert(result.status[5] > 0)
    g.importSave(g.exportSave())
    assert.deepEqual(place(), result)
    const learner = state().campaign.town.residents.find((p) => p.practice.methods & 256)
    assert(learner.practice.sources[8].story)
    assert(!row("river.filter"))
    const elapsed = state().campaign.lastOffline
    g.importSave(backup)
    assert(elapsed < 28800)
    g.tick(28800)
    assert.deepEqual(place(), result)
    console.log("Household transfer with provenance, offline credit and replay passed", elapsed)
  }
  g.free()
  if (process.argv.includes("--worker")) return
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
    if (process.env.WORLD_DEMO && process.env.WORLD_FIXTURE) {
      const test = await browser.newPage({ locale: "en", viewport: { width: 375, height: 740 } })
      await test.goto(url + "/app/")
      await test.locator("[data-menu=slots]").click()
      await test.locator(".portable summary").click()
      await test.locator(".portable input").setInputFiles(process.env.WORLD_DEMO)
      await test.locator("[data-transfer=replace]").click({ timeout: 15000 })
      const overlay = test.locator(".report button").first()
      await overlay.or(test.locator('[data-story="river.meet"]')).first().waitFor({ timeout: 15000 })
      if (await overlay.isVisible()) await overlay.click()
      await test.locator('[data-story="river.meet"]').waitFor({ timeout: 8000 })
      await test.close()
      console.log("The portable checkpoint opened from the title at the spring")
    }
    for (const [width, locale] of [
      [375, "en"],
      [320, "fr"],
    ]) {
      const page = await browser.newPage({ locale, viewport: { width, height: 740 }, hasTouch: true })
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      await page.addInitScript((payload) => {
        Date.now = () => 1900000000000
        const key = "aedventure.game.save"
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ at: Date.now(), payload }))
      }, studio)
      const photo = async (name) => {
        if (process.env.WORLD_SHOTS)
          await page.screenshot({
            path: path.join(process.env.WORLD_SHOTS, name + "-" + locale + ".jpg"),
            quality: 92,
          })
      }
      const choice = (id) => page.locator('[data-story="river.' + id + '"]')
      try {
        await page.goto(url + "/app/")
        const hex = page.locator('[data-hex="' + cell + '"]')
        await hex.locator("[data-community-pin]").waitFor({ state: "attached" })
        await hex.tap()
        assert.equal(await choice("meet").count(), 0)
        await page.locator('[data-field="move"]').tap({ timeout: 8000 })
        await choice("meet").waitFor({ timeout: 9000 })
        await photo("spring")
        await choice("meet").tap()
        await page.locator("[data-culture] summary").first().tap()
        await page.locator("[data-inhabitant] summary").first().tap()
        await photo("people")
        assert.equal(await page.locator("[data-inhabitant]").count(), 4)
        await choice("sluice.enter").tap()
        const fork = page.locator('[data-story^="river.sluice.left."]')
        await fork.waitFor({ timeout: 5000 })
        await fork.scrollIntoViewIfNeeded()
        await photo("fork")
        await fork.tap()
        const move = page.locator('[data-story^="river.sluice.move."]').first()
        await move.waitFor()
        const id = await move.getAttribute("data-story")
        await page.waitForFunction(
          () =>
            JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.authored
              .revision >= 3,
        )
        await page.reload()
        await move.waitFor({ timeout: 7500 })
        assert.equal(await move.getAttribute("data-story"), id)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        assert.deepEqual(errors, [])
        console.log("Real map tap, walk, inhabitants and mid-room reload passed", locale, width)
      } catch (e) {
        await photo("fail")
        console.error(errors.slice(0, 2), (await page.locator("body").innerText()).slice(-500))
        throw e
      } finally {
        await page.close()
      }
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
