// Synthetic checkpoint prerequisites are deliberately explicit. Every census,
// report, custody decision, and rehearsal runs through the production worker.
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { loadRuntime, atDestination } = require("./campaign-depths-outposts.cjs")
const rooms = require("../packages/add-content/src/content/venue-register.json")
function fixtures(Runtime) {
  const w = new Runtime()
  const send = (action, expected = true) =>
    assert.equal(w.campaignAction(action).accepted, expected, JSON.stringify(action))
  const snap = () => w.snapshot()
  try {
    send({ crossing: "start" })
    send({ crossing: "leave" })
    for (const [from, to] of [
      [0, 1],
      [1, 8],
      [8, 3],
      [3, 9],
      [9, 10],
      [10, 6],
    ])
      send({ crossing: { go: { from, to } } })
    send("play")
    send("restore")
    w.tick(500)
    send("recruit")
    w.tick(300)
    const home = JSON.parse(w.exportSave())
    home.campaign.inventory = [...new Set([...home.campaign.inventory, "item.wire_tag", "item.lindquist_map"])]
    const approach = atDestination(structuredClone(home), 25846)
    approach.campaign.depths.relics.mallet = 1
    approach.campaign.horizon.packs = 5
    w.importSave(JSON.stringify(approach))
    send({ horizon: { start: { at: 25846, work: "investigate" } } })
    w.tick(15)
    const district = snap().horizon.district
    const route = district.paths[37]
    if (district.here !== 37) {
      send({ horizon: { local: { at: 25846, from: district.here, to: 37, limit: route.limit } } })
    }
    send({ horizon: { search: { at: 25846, section: 37 } } })
    assert.equal(snap().horizon.frontier.issue, 0)
    const epoch = snap().horizon.frontier.epoch
    send({ horizon: { frontier: { incident: { at: 25846, epoch, issue: 2, help: true } } } }, false)
    const field = w.exportSave()
    // Continue one normal field timeline from the approach across the bridge.
    const frontier = (frontier) => send({ horizon: { frontier } })
    frontier({ read: { at: 25846, page: 0 } })
    for (const [issue, help] of [
      [0, false],
      [1, true],
      [2, true],
    ])
      frontier({ incident: { at: 25846, issue, epoch, help } })
    const east = snap().horizon.steps.find((step) => step.to === 25847)
    assert.ok(east.allowed)
    send({ horizon: { step: { from: 25846, to: 25847, limit: east.limit } } })
    if (snap().campaign.horizon.encounter != null) send({ horizon: { resolve: { at: 25847, face: true } } })
    for (const work of ["investigate", "explore"]) {
      send({ horizon: { start: { at: 25847, work } } })
      w.tick(15)
    }
    send({ horizon: { answer: { at: 25847, choice: 0 } } })
    send({ depths: { enter: "beauval" } })
    send({ depths: "withdraw" })
    assert.equal(snap().campaign.horizon.frontier.keeperReturn, false)
    send({ depths: { equip: "mallet" } })
    send({ depths: { enter: "beauval" } })
    send({ depths: "auto" })
    w.tick(120)
    send({ depths: "bank" })
    assert.equal(snap().campaign.horizon.frontier.keeperReturn, true)
    // These are things the independent venue and Aiguille replays already earn.
    home.campaign.depths.clears = 3
    home.campaign.depths.aiguille = "lesson"
    home.campaign.inventory = [
      ...new Set([
        ...home.campaign.inventory,
        "item.manifest",
        "item.needle_book",
        "item.needle_gauge",
        "item.field_recorder",
      ]),
    ]
    home.campaign.recorder ??= {}
    home.campaign.depths.replies = { archive: 1 }
    home.campaign.recorder.alpha = 3
    home.campaign.recorder.records = [0, 1, 6].map((episode) => ({
      at: 0,
      episode,
      linger: false,
      covered: episode < 6,
    }))
    home.campaign.recorder.rooms = ["bass", "voice", "keys"].map((part, i) => ({ at: rooms[i][0], part }))
    home.campaign.town.supplies = 10
    w.importSave(JSON.stringify(home))
    assert.ok(snap().horizon.frontier.available & (1 << 8))
    return { field, yard: w.exportSave() }
  } finally {
    w.free()
  }
}
async function run(browser, url, saves, fr) {
  const width = fr ? 320 : 390
  const shot = width + "-" + browser.browserType().name() + ".png"
  const page = await browser.newPage({
    viewport: { width, height: fr ? 568 : 844 },
    isMobile: true,
    hasTouch: true,
    locale: fr ? "fr-FR" : "en-US",
    reducedMotion: "reduce",
  })
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  const tap = (selector) => page.locator("dialog[open] [data-frontier] " + selector).tap()
  const action = (name) =>
    page.locator("dialog[open] [data-frontier]").getByRole("button", { name, exact: true }).tap()
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 16000 })
  const open = async () => {
    await page.locator("[data-bag]").tap()
    await page.locator("dialog[open] [data-frontier] > summary").tap()
  }
  try {
    await page.addInitScript((saves) => {
      const which = location.hash.slice(1)
      const slot = "aedventure.game.save"
      if (saves[which] && !sessionStorage.getItem(which)) {
        localStorage.setItem(slot, JSON.stringify({ at: Date.now(), payload: saves[which] }))
        sessionStorage.setItem(which, "loaded")
      }
      window.save = () => JSON.parse(JSON.parse(localStorage.getItem(slot)).payload)
      // Before the first receipt, saves omit the empty frontier book.
      window.frontier = () => window.save().campaign.horizon?.frontier ?? { pages: 0 }
    }, saves)
    await page.goto(url + "/app/#field")
    await open()
    await tap('[data-account="frontier.tracks"]')
    await wait(() => window.frontier().pages & 1)
    await tap('[data-incident="0"]')
    await wait(() => window.frontier().colony.queued === 6)
    await page.reload()
    await open()
    await tap('[data-incident="1"]')
    await wait(() => window.frontier().colony.queued === 4)
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({
        path: path.join(process.env.CAMPAIGN_SHOTS, "frontier-field-" + shot),
      })
    await page.goto(url + "/app/?fixture=yard#yard")
    await open()
    const sources = [
      ["archive.crank", 5],
      ["archive.witness", 6],
    ]
    if (fr) sources.reverse()
    const programme = fr ? ["archive.callers", 14] : ["archive.mechanics", 13]
    for (const [pageId, bit] of [
      ...sources,
      ["archive.publish", 7],
      programme,
      ["vinyl.sleeve", 8],
      ["vinyl.gift", 9],
      ["vinyl.guardian", 10],
    ]) {
      await tap('[data-account="' + pageId + '"]')
      await wait((bit) => window.frontier().pages & (1 << bit), bit)
      if (bit === 8 || bit === 9)
        assert.equal(
          await page.evaluate(() => window.save().campaign.inventory.includes("item.yard_trial")),
          bit === 8,
        )
    }
    await action(fr ? "Élire le gardien de Manivelle" : "Elect the keeper of The ford")
    await wait((fr) => window.frontier().guardian === fr, fr)
    assert.match(
      await page.locator('dialog[open] [data-drill="copy"]').innerText(),
      fr ? /1 provision/ : /2 supplies/,
    )
    for (let round = 0; round < 5; round++) {
      await tap(round === 0 ? '[data-drill="copy"]' : '[data-drill="play"]')
      await wait((round) => window.frontier().drill === round + 1, round)
    }
    assert.deepEqual(await page.evaluate(() => window.frontier().wear), fr ? [0, 3] : [3, 0])
    await action(fr ? "Restaurer la copie" : "Restore the backup")
    await wait(() => window.frontier().wear.every((v) => v === 3))
    await page.reload()
    await open()
    assert.equal(await page.evaluate(() => window.frontier().disc), false)
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, "frontier-yard-" + shot) })
    assert.equal(await page.locator("dialog[open]").evaluate((d) => d.scrollWidth > d.clientWidth + 1), false)
    assert.deepEqual(errors, [])
  } catch (error) {
    console.error(
      await page.evaluate(() => ({
        book: window.frontier(),
        dialog: document.querySelector("dialog[open] [data-frontier]")?.innerText,
        slots: Object.keys(localStorage).filter((k) => k.startsWith("aedventure.game")),
      })),
    )
    throw error
  } finally {
    await page.close()
  }
}
async function main() {
  const saves = fixtures(await loadRuntime())
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    for (const fr of [false, true]) await run(browser, url, saves, fr)
    console.log(
      "Frontier worker and UI passed: district evidence, queue reload, two guardians, worn disc and restored backup.",
    )
  } finally {
    await browser?.close()
    server.close()
  }
}
module.exports = { fixtures }
if (require.main === module)
  main().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
