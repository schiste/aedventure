const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")

// Run via campaign-town-smoke.cjs --musician. The ordinary road, recruitment,
// council and Gather order are complete. No injected stock, cast or save.
module.exports = async function musician({ page, check, away, visit, tab, lot, build, action }) {
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("aedventure.game.save")))
  const campaign = async () => JSON.parse((await saved()).payload).campaign
  const checkpoint = async (label) => {
    if (!process.env.CAMPAIGN_SHOTS) return
    const base = path.join(process.env.CAMPAIGN_SHOTS, "musician-" + label)
    fs.writeFileSync(base + ".json", JSON.stringify(await saved()))
    await page.screenshot({path:base + ".jpg"})
  }
  const notebook = page.locator("[data-rehearsal=notebook]")
  const open = async () => {
    await tab("study")
    await notebook.locator(":scope > summary").click()
  }
  const performer = notebook.locator("select").first()
  const pair = notebook.locator("[data-rehearsal=pair]")
  const destination = page.locator("[data-tune-person='8']")
  const confirm = page.locator("[data-action=confirm-tune]")
  await build(9, "school")
  await lot(9).click()
  await page.locator(".tw-pick select").selectOption("1")
  await page.waitForFunction(() => window.town().residents[1].post === 9)
  // Six productive shifts suffice for training without inadvertently
  // mastering the elder's trade before the first lesson.
  await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset) + 225000))
  await page.locator(".report [data-return=continue]").click()
  await page.waitForFunction(() => window.town().notes >= 4)
  await tab("people")
  const elder = page.locator(".tw-roster section").first()
  await elder.locator("summary").first().click()
  await elder.locator("[data-town-action=train]").click()
  await page.waitForFunction(() => window.town().residents[0].practice.methods === 1)
  await open()
  await pair.locator("summary").click()
  await pair.locator("select").selectOption("8")
  await pair.locator("[data-rehearsal=echo]").click()
  await page.waitForFunction(() => window.town().band.members[0].rehearsal.heard?.[0] === 0)
  await performer.selectOption("8")
  await pair.locator("select").selectOption("9")
  await pair.locator("[data-rehearsal=echo]").click()
  await page.waitForFunction(() => window.town().band.members[1].rehearsal.heard?.[0] === 8)
  const copy = (await campaign()).town.band.members[1].rehearsal
  assert.deepEqual(copy.origin, [0,1])
  assert.deepEqual(copy.recordings,[0,0,0,0])
  await notebook.locator("details").filter({has: page.locator("[data-lesson]")}).locator("summary").click()
  await notebook.locator("[data-lesson='1']").first().click()
  await page.waitForFunction(() => window.town().band.members[0].rehearsal.methods === 1)
  await checkpoint("lesson")
  await page.locator("[data-close]").click()
  // Gather the actual Stone for a room so the elder can stay home.
  await page.locator("[data-local=work]").click()
  await page.locator("[data-workshop] > summary").click()
  await page.locator("[data-duty=stone]").click()
  await page.locator("[data-duty=band]").waitFor()
  for (let i=0;i<15 && JSON.parse((await saved()).payload).resources.stone < 8;i++) {
    const clock = JSON.parse((await saved()).payload).clockSeconds
    await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset) + 4250))
    await page.waitForFunction(old => {
      const row = JSON.parse(localStorage.getItem("aedventure.game.save"))
      return JSON.parse(row.payload).clockSeconds > old
    },clock)
  }
  assert(JSON.parse((await saved()).payload).resources.stone >= 8)
  await page.locator("[data-duty=band]").click()
  await page.locator("[data-close]").click()
  await action("tune")
  await confirm.waitFor()
  assert(await confirm.isDisabled(), "Six visitors need more than four invitations")
  await page.locator("[data-tune-manifest] summary").click()
  await destination.selectOption("away")
  await page.waitForFunction(() => {
    const save = JSON.parse(localStorage.getItem("aedventure.game.save"))
    return JSON.parse(save.payload).campaign.tuning.placements?.some(([key,away]) => key[0] === 8 && away)
  })
  await page.locator("[data-tune-person='0']").selectOption("local")
  await page.waitForFunction(() => {
    const save = JSON.parse(localStorage.getItem("aedventure.game.save"))
    return JSON.parse(save.payload).campaign.tuning.placements?.some(([key,away]) => key[0] === 0 && !away)
  })
  await checkpoint("reservation")
  await page.keyboard.press("Escape")
  assert.equal((await campaign()).cycle,1)
  await action("tune")
  await page.locator("[data-tune-options] summary").click()
  for (let i=0;i<2 && await confirm.isDisabled();i++) {
    const dig = page.locator("[data-tune=shelter]")
    const key = await dig.isEnabled() ? "rooms" : "places"
    const old = (await campaign()).tuning[key]
    await (key === "rooms" ? dig : page.locator("[data-tune=provisions]")).click()
    await page.waitForFunction(([key,old]) => {
      const save = JSON.parse(localStorage.getItem("aedventure.game.save"))
      return JSON.parse(save.payload).campaign.tuning[key] > old
    },[key,old])
  }
  assert(await confirm.isEnabled(), await page.locator("[data-tune-preview]").innerText())
  await confirm.click()
  await page.locator("[data-retuning=evacuating]").waitFor()
  await checkpoint("depart")
  await page.reload()
  await page.locator("[data-retuning=silence]").waitFor()
  const bank = (await campaign()).tuning.mastery
  await checkpoint("silence")
  for (let i=0;i<5 && await page.locator("[data-retuning]").isVisible();i++) await away()
  await page.locator("[data-retuning]").waitFor({state:"hidden"})
  await away()
  await page.reload()
  await visit()
  await open()
  const contact = notebook.locator("[data-rehearsal=visit]")
  await contact.waitFor()
  const c = await campaign()
  assert.equal(c.tuning.mastery,bank)
  assert.equal(c.tuning.returns,1)
  assert.deepEqual(c.town.notebook.visit.teacher,[8,1])
  assert.deepEqual(c.town.notebook.visit.mentor,[0,1])
  assert.equal(c.town.band.members.filter(m => m.id === 0).length,1)
  await contact.locator("[data-rehearsal=invite]").click()
  await page.waitForFunction(() => window.town().notebook.visit.joined)
  await performer.selectOption("2")
  await page.setViewportSize({width:375,height:812})
  await page.locator("[data-tool=more]").click()
  await page.locator("[data-tool=language]").click()
  await contact.getByText(/Reprise douce/).first().waitFor()
  await check("musician-invited")
  for (const i of [3,1,0]) {
    await notebook.locator("[data-trial='"+i+"']").click()
    await page.waitForFunction(i => window.town().residents[2].practice.recordings[i] > 0,i)
  }
  const pupil = (await campaign()).town.residents[2].practice
  assert.equal(pupil.recordings[3],pupil.recordings[1])
  assert.equal(pupil.recordings[1]-pupil.recordings[0],4)
  assert.equal(pupil.claim,"clasp")
  assert.equal(pupil.methods,11)
  assert.deepEqual(pupil.sources[0].teacher,[8,1])
  await checkpoint("controlled-trial")
}
