// Fork the save made by the unassisted walkthrough. Buy the real workshop,
// craft and stow a belt, and lend it through the narrow French review.
const assert = require("node:assert/strict")
const path = require("node:path")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")

module.exports = async function loan(browser, url, payload) {
  const Game = await loadRuntime()
  const g = new Game()
  const send = action => assert(g.campaignAction(action).accepted, JSON.stringify(action))
  const page = await browser.newPage({ locale: "fr-FR", viewport: { width: 320, height: 640 } })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  try {
    g.importSave(payload)
    const bare = g.snapshot().tuning.plan
    assert(bare.extraStrain > 0)
    // A prior encounter can drop metal, but the fair guarantees it.
    // Wait for the farm equipment stall and redeem its repair choice.
    g.tick(600)
    for (let ticket = 0; ticket <= 4; ticket++) {
      const fair = g.snapshot().campaign.fair
      send({fair: {ticket, second: false, packed: fair.packed[0]}})
    }
    send({ workshop: { make: "buildBench" } })
    g.tick(10)
    send({ kit: { forge: "belt" } })
    const i = g.snapshot().equipment.gear.findIndex(p => p.slot === "belt")
    send({ kit: { stow: i } })
    const belt = g.snapshot().equipment.gear[i]
    send({ mastering: "shelter" })
    const at = 1900000000000
    await page.addInitScript(({ at, payload }) => {
      Date.now = () => at
      const key = "aedventure.game.save"
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ at, payload }))
    }, { at, payload: g.exportSave() })
    await page.goto(url)
    await page.locator("[data-action=tune]").click()
    await page.locator("[data-tune-manifest] summary").click()
    const loan = page.locator("[data-tune-loan]")
    await loan.selectOption(String(belt.serial))
    await page.locator("[data-tune-cost]").filter({hasText:/usure/}).waitFor()
    assert.equal(await loan.inputValue(), String(belt.serial))
    await loan.evaluate(el => el.scrollIntoView({block:"center"}))
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll(".tuning-review select")].every(s => s.getBoundingClientRect().right <= innerWidth)))
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({path:path.join(process.env.CAMPAIGN_SHOTS,"musician-loan.jpg")})
    await page.locator("[data-action=confirm-tune]").click()
    await page.locator("[data-exchange-travel]").waitFor()
    await page.waitForFunction(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.tuning.recovery)
    await page.reload()
    await page.locator("[data-exchange-travel]").waitFor()
    g.importSave(await page.evaluate(() => JSON.parse(localStorage.getItem("aedventure.game.save")).payload))
    const holder = () => g.snapshot().campaign.world.links.find(e => e.subject.gear === belt.serial && e.role === "custodian").target
    assert.deepEqual(holder(), { worker: [0,1] })
    assert(!g.campaignAction({kit:{wear:i}}).accepted)
    g.tick(g.snapshot().tuning.plan.travel)
    g.importSave(g.exportSave())
    const atHost = g.snapshot()
    assert.equal(atHost.tuning.plan.phase,"silence")
    assert(atHost.campaign.world.links.some(e => e.subject.worker?.[0] === 0 && e.role === "assignedTo" && e.target.cell != null))
    g.tick(atHost.tuning.plan.duration)
    g.importSave(g.exportSave())
    assert.equal(holder(),"bag")
    const home = g.snapshot()
    assert.equal(home.tuning.plan.lesson.gear,belt.serial)
    assert.equal(home.tuning.plan.lesson.strain,bare.strain)
    assert.equal(home.equipment.gear[i].wear,belt.wear + 1)
    assert.equal(home.equipment.gear[i].serial,belt.serial)
    assert.equal(home.equipment.gear[i].worn,false)
    assert.equal(home.campaign.town.band.members[0].rehearsal.sources[10],"bresme")
    assert.deepEqual(errors,[])
    console.log("Bresme exchange passed with a workshop belt, reloads, reduced exposure and one wear")
  } finally {
    g.free()
    await page.close()
  }
}
