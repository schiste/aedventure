const { walkToStudio, beforeMossCleared, trackMap } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only change the wall clock. Let the real worker authorize every choice,
// run the jobs, export the checkpoint and restore it during construction.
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
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
      locale: process.env.CAMPAIGN_LOCALE || "en-US",
    })
    page.setDefaultTimeout(25000)
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    await page.addInitScript(() => {
      sessionStorage.now ||= String(Date.now())
      Date.now = () => Number(sessionStorage.now)
      window.workerSave = () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload)
    })
    const saved = () => page.evaluate(() => window.workerSave())
    const tap = (selector) => page.locator(selector).tap()
    const ui = (id) => page.locator('[data-opening] [data-action="' + id + '"]')
    const story = async () => {
      const prose = page.locator(".encounter .prose")
      assert(await prose.isVisible())
      const line = (await prose.innerText()).trim()
      assert(line.length > 0)
      return line
    }
    let lastGoal
    const goal = async (id) => {
      assert.equal(await page.locator("[data-opening]").getAttribute("data-opening"), id)
      const title = ui(id).locator("strong")
      assert(await title.isVisible(), "Missing action heading for " + id)
      const next = { title: (await title.innerText()).trim(), line: await story() }
      assert(next.title)
      assert.notEqual(next.title, lastGoal?.title, "Stale action for " + id)
      assert.notEqual(next.line, lastGoal?.line, "Stale story for " + id)
      lastGoal = next
    }
    const job = async (id) => {
      // Bass is a change of duty while the invitation remains the goal.
      if (id !== "bass") await goal(id)
      const previous = await page.evaluate(() => JSON.stringify(window.workerSave()))
      await ui(id).tap()
      await page.waitForFunction((prev) => JSON.stringify(window.workerSave()) !== prev, previous)
    }
    const tick = async (seconds = 4.25) => {
      const before = (await saved()).clockSeconds
      await page.evaluate((s) => {
        sessionStorage.now = String(Date.now() + s * 1000)
      }, seconds)
      if (seconds > 15) await tap("[data-return=continue]")
      await page.waitForFunction((clock) => window.workerSave().clockSeconds > clock, before)
    }
    const until = async (id) => {
      for (let n = 0; n < 10 && !(await ui(id).isVisible()); n++) await tick()
      assert(await ui(id).isVisible(), "stalled before " + id)
    }
    const capture = async (name) => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (process.env.CAMPAIGN_SHOTS)
        await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, "studio-" + name + ".png") })
    }
    await page.goto(url + "/app/")
    await tap("[data-menu=new]")
    await page.locator(".world [data-skill=fear]").waitFor()
    const sameMap = await trackMap(page)
    await walkToStudio(page, tap)
    await ui("investigate").waitFor()
    await sameMap()
    const first = await saved()
    assert.deepEqual([first.heroMap.q, first.heroMap.r], [0, 3])
    assert.equal(first.base.studioRestored, false)
    assert.equal(await ui("restore").count(), 0)
    await beforeMossCleared(page, first)
    await capture("arrival")
    await tap("[data-expand]")
    await page.locator("[data-local=town]").waitFor()
    await beforeMossCleared(page, await saved())
    await capture("arrival-expanded")
    await tap("[data-expand]")
    // An unattended visit to the room must not start producing music.
    await tick(20)
    await beforeMossCleared(page, await saved())
    const bag = page.locator("[data-bag]")
    const slot = page.locator("[data-quick-slot]")
    assert.equal(await slot.getAttribute("data-quick-slot"), "item.lindquist_map")
    assert.equal(await bag.count(), 0)
    await job("investigate")
    assert.equal(await bag.count(), 0)
    await beforeMossCleared(page, await saved())
    await until("explore")
    await beforeMossCleared(page, await saved())
    await bag.waitFor()
    await bag.tap()
    const wire = '[data-item="item.wire_tag"] .bag-label'
    await tap(wire)
    await capture("inventory")
    assert.equal(await page.locator("[data-pin]").count(), 0)
    await tap("[data-menu=back]")
    await job("explore")
    await beforeMossCleared(page, await saved())
    await until("clean")
    assert.equal((await saved()).heroSurvival.returnJourneySeconds, 0)
    await beforeMossCleared(page, await saved())
    if (process.env.CAMPAIGN_TENANT) {
      await tap("[data-tenant] summary")
      await page.locator(".den img").evaluate(img=>img.decode())
      await capture("dweller")
      await tap("[data-tenant-command=challenge]")
      await page.locator("[data-tenant=duel]").waitFor()
      await page.reload()
      await page.locator("[data-tenant-command=yield]").waitFor()
      await tick()
      await tap("[data-tenant-command=parry]")
      await tick()
      await page.locator("[data-tenant=peace]").waitFor()
      assert.equal((await saved()).heroSurvival.wounds.woundUnitsTaken,0)
      assert.equal((await saved()).campaign.horizon.notes,1)
      await page.locator("[data-tenant=peace][open]").waitFor()
      await capture("peace")
      await beforeMossCleared(page, await saved())
      await tap("[data-tenant] summary")
    }
    await job("clean")
    await tick()
    const partial = await saved()
    assert.equal(partial.activeConstruction.optionId, "construction.removing_moss")
    await beforeMossCleared(page, partial)
    await page.reload()
    await page.locator("[data-opening=clean] progress").waitFor()
    await beforeMossCleared(page, await saved())
    assert.equal(await page.locator(".opening-duty strong").innerText(), lastGoal.title)
    assert.equal(await story(), lastGoal.line)
    await capture("cleaning")
    assert.equal(
      (await saved()).activeConstruction.remainingWorkSeconds,
      partial.activeConstruction.remainingWorkSeconds,
    )
    await until("gatherStone")
    const awake = await saved()
    assert.equal(awake.crystalCircle.removingMossCompleted, true)
    assert.equal(awake.roster.heroRoleId, "role.crystal_bassline")
    assert(awake.power.basslineGenerationPerSecond > 0)
    assert(await bag.isVisible())
    assert(await slot.isVisible())
    const stocks = page.locator("[data-tool=stocks]")
    assert(await stocks.isVisible())
    assert.match(await stocks.innerText(), /Bassline|Basses/i)
    assert.match(await stocks.innerText(), /Bubble|Bulle/i)
    assert(await page.locator("[data-field=threshold]").isVisible())
    assert(await page.locator(".grid .field-rim").getAttribute("d"), "Missing Bubble outline")
    const drum = page.locator("[data-action=play]")
    assert(await drum.isVisible())
    assert(await drum.isEnabled())
    assert.match(await drum.innerText(), /\+4\s+(?:Bassline|Basses)/i)
    await capture("crystal")
    await drum.tap()
    await page.waitForFunction(() => window.workerSave().campaign.cooldown > 0)
    assert.equal((await saved()).resources.bassline, awake.resources.bassline + 4)
    assert(await drum.isDisabled(), "A second strike should have to wait")
    await tick()
    assert((await saved()).resources.bassline > awake.resources.bassline + 4)
    await job("gatherStone")
    await until("restore")
    const stock = (await saved()).resources.stone
    assert(stock >= 600)
    await job("restore")
    assert.equal((await saved()).resources.stone, stock - 600)
    await until("chorus")
    assert.equal((await saved()).base.studioRestored, true)
    await capture("chorus")
    await job("chorus")
    for (let n = 0; n < 8 && !(await ui("firePit").isVisible()); n++) {
      if (await ui("gatherStone").isVisible()) await job("gatherStone")
      await tick()
    }
    assert((await saved()).resources.chorus >= 1)
    await job("firePit")
    await until("vibes")
    await job("vibes")
    assert(await ui("recruit").isDisabled())
    assert.equal((await saved()).roster.heroRoleId, "role.fire_pit")
    await capture("embers")
    // Five Watch reports each pay 45 seconds. Switch to the Bassline to
    // connect the road and let the unattended fire finish the invitation.
    for (let n = 0; n < 5; n++) await tick(180)
    assert(await ui("recruit").isDisabled())
    const fire = await saved()
    assert(fire.resources.vibes > 25)
    await job("bass")
    for (let n = 0; n < 12 && (await ui("recruit").isDisabled()); n++) await tick(180)
    const ready = await saved()
    assert(await ui("recruit").isEnabled())
    assert(ready.base.freeBunks >= 2)
    assert(ready.resources.vibes >= ready.campaign.opening.invitation)
    assert(ready.bubble.reachFromBase >= 3)
    await capture("call")
    await job("recruit")
    const underway = await saved()
    assert.equal(underway.resources.vibes, ready.resources.vibes - ready.campaign.opening.invitation)
    assert.equal(underway.resources.bassline, ready.resources.bassline - 12)
    assert.equal(underway.roster.totalCrew, 0)
    assert(underway.campaign.crewArrival > 0)
    const coming = await story()
    assert.notEqual(coming, lastGoal.line)
    await tick()
    await tick()
    const final = await saved()
    assert.equal(final.roster.totalCrew, 2)
    assert.equal(final.campaign.scene, "departure")
    assert(!final.campaign.opening)
    assert(final.clockSeconds - first.clockSeconds < 900)
    await page.locator("[data-local=work]").waitFor()
    assert.equal(await page.locator("[data-opening]").count(), 0)
    assert.notEqual(await story(), coming)
    await capture("arrival-of-crew")
    await bag.tap()
    if(process.env.CAMPAIGN_HERO) {
      await tap("[data-menu=hero]")
      await tap('[data-hero-focus=vocalist]')
      await page.waitForFunction(()=>window.workerSave().campaign.career?.changes===1)
      await capture("vocalist")
      await tap('[data-hero-focus=drummer]')
      await page.waitForFunction(()=>window.workerSave().campaign.career?.changes===2)
      assert(await page.locator('[data-hero-focus=synth]').isDisabled())
      await tap("[data-perks] > summary")
      if(await page.locator("[data-perk=steadyHands]").isEnabled()){
        await tap("[data-perk=steadyHands]")
        await page.waitForFunction(()=>window.workerSave().acquiredPerks.includes("perk.steady_hands"))
      }
      await capture("hero")
      await tap("[data-menu=back]")
    }
    await tap(wire)
    await tap('[data-pin="item.wire_tag"]')
    await tap("[data-menu=back]")
    assert.equal(await slot.getAttribute("data-quick-slot"), "item.wire_tag")
    await page.reload()
    await slot.tap()
    await page.locator(".tag-note").waitFor()
    await capture("reassigned")
    await tap('[data-pin="item.lindquist_map"]')
    await tap("[data-menu=back]")
    await slot.tap()
    await page.locator("[data-old-map]").waitFor()
    await tap("[data-crossing=close]")
    assert.deepEqual((await saved()).campaign.inventory, final.campaign.inventory)
    if(process.env.CAMPAIGN_WORKSHOP){
      await tap("[data-local=work]")
      await tap("[data-workshop] > summary")
      await tap("[data-duty=stone]")
      await page.waitForFunction(()=>window.workerSave().roster.heroRoleId==="role.scavenge")
      for(let i=0;i<2;i++)await tick()
      await tap("[data-duty=water]")
      await page.waitForFunction(()=>window.workerSave().roster.heroRoleId==="role.water")
      for(let i=0;i<5 && (await saved()).resources.water<2;i++)await tick()
      assert((await saved()).resources.water>=2)
      await tap("[data-room=build] summary")
      await capture("building")
      const before=(await saved()).resources.stone
      await tap("[data-plan=buildBench]")
      await page.waitForFunction(()=>window.workerSave().activeConstruction?.optionId==="project.build_workshop")
      assert.equal((await saved()).resources.stone,before-260)
      await capture("work-order")
      for (let i=0;i<12 && (await saved()).activeConstruction;i++)await tick()
      assert((await saved()).base.workshopBuilt)
      await tap("[data-room=build] summary")
      await tap("[data-room=bench] > summary")
      await tap("[data-plan=condenser]")
      await page.waitForFunction(()=>window.workerSave().processing.activeJobs["station.workshop"])
      await tap("[data-switch=bench]")
      await page.waitForFunction(()=>!window.workerSave().stations["station.workshop"].requestedEnabled)
      await tick()
      await capture("bench")
      await tap("[data-switch=bench]")
      await page.waitForFunction(()=>window.workerSave().stations["station.workshop"].requestedEnabled)
      for(let i=0;i<4;i++)await tick()
      assert.equal((await saved()).processing.workshopWaterCondensersLevel,1)
      await tap("[data-room=bench] [data-path=extraction]")
      await page.waitForFunction(()=>window.workerSave().resonance.stationSpecializations["station.workshop"]==="extraction")
      assert(await page.locator("[data-workshop]").evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture("extraction")
      await tap("[data-fabricate] > summary")
      await capture("shelves")
      await tap("[data-forge=head]")
      await page.waitForFunction(()=>window.workerSave().campaign.vision.heroRadius===1)
      assert.equal((await saved()).campaign.vision.studioRadius,1)
      assert.equal((await saved()).campaign.equipment.pieces[0].slot,"head")
      await tap("[data-brew=glue]")
      await page.waitForFunction(()=>window.workerSave().campaign.equipment.glue>0)
      await capture("receiver")
    }
    assert.deepEqual(errors, [])
    console.log("Studio, first crew and save recovery passed", {
      creditedSeconds: final.clockSeconds - first.clockSeconds,
      vibes: ready.resources.vibes,
      crew: final.roster.totalCrew,
    })
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
