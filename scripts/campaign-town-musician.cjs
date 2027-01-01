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
  const beforeLesson = (await campaign()).town
  await notebook.locator("[data-lesson='1']").first().click()
  await page.waitForFunction(() => window.town().band.members[0].rehearsal.methods === 1)
  const taught = (await campaign()).town
  assert.equal(taught.residents[0].practice.teaching, beforeLesson.residents[0].practice.teaching+1)
  assert.equal(taught.notes, beforeLesson.notes-1)
  assert.equal(Math.abs(taught.notebook.custom),1)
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
  await page.locator("[data-tune-exchange]").selectOption("8/1")
  await page.locator("[data-tune-cost]").waitFor()
  await page.waitForFunction(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.tuning.exchange?.[0][0] === 8)
  const reservation = (await saved()).payload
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
  await page.locator("[data-retuning=evacuating] [data-exchange-travel]").waitFor()
  const outboundSave = (await saved()).payload
  await checkpoint("depart")
  await page.reload()
  await page.locator("[data-retuning=silence]").waitFor()
  const bank = (await campaign()).tuning.mastery
  await checkpoint("silence")
  const report = page.locator(".report [data-return=exchange]")
  for (let i=0;i<5 && await page.locator("[data-retuning]").isVisible();i++) {
    await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset || 0) + 3600000))
    const resume = page.locator(".report [data-return=continue]")
    await resume.waitFor()
    if ((await campaign()).tuning.lesson) {
      await report.filter({hasText:/Solène.*Echo roll call/}).waitFor()
      const paid = await campaign()
      assert.equal(paid.absence.mandate[0],"watch")
      const entry = paid.world.events.find(e => e.outcome.exchange === paid.cycle)
      assert(entry.id > paid.absence.mandate[2])
      await page.locator("[data-return=history] summary").click()
      await page.locator('[data-return-event="'+entry.id+'"]').filter({hasText:/game min.*Solène/}).waitFor()
      await checkpoint("report")
    }
    await resume.click()
  }
  await page.locator("[data-retuning]").waitFor({state:"hidden"})
  const paid = (await campaign()).tuning.lesson.absence
  assert(paid != null)
  await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset) + 3600000))
  const next = page.locator(".report [data-return=continue]")
  await next.waitFor()
  assert.notEqual((await campaign()).absence.id, paid)
  assert.equal(await report.count(), 0)
  assert.equal(await page.locator("[data-return=history]").count(), 0)
  await next.click()
  await page.reload()
  await visit()
  await open()
  const contact = notebook.locator("[data-rehearsal=visit]")
  await contact.waitFor()
  const c = await campaign()
  assert.equal(c.tuning.mastery,bank)
  assert.equal(c.tuning.returns,1)
  await notebook.locator('[data-rehearsal=passage]').getByText(/Echo roll call/).waitFor()
  assert.deepEqual(c.tuning.lesson.teacher,[8,1])
  assert.equal(c.tuning.lesson.gear,null)
  assert.equal(c.town.band.members[0].rehearsal.sources[10],"bresme")
  assert.equal(c.town.band.members[0].rehearsal.claim,"hat")
  assert.equal(c.town.notebook.grotto & 1025,1025)
  assert.equal([...c.world.events,...(c.world.archive ?? [])].filter(e => e.outcome.exchange === c.cycle).length,1)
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
  await notebook.locator('[data-rehearsal=passage]').getByText(/Appel en écho/).waitFor()
  // Watch leaves the safe recovery window intact. Advance foreground
  // time in ordinary ticks until this exact musician can teach again.
  assert.equal((await campaign()).orders,"watch")
  await performer.selectOption("1")
  for (let i=0; i<15 && (await campaign()).town.band.members[0].recovery > 0; i++) {
    const before = (await campaign()).town.band.members[0].recovery
    await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset) + 4150))
    await page.waitForFunction(old => window.town().band.members[0].recovery < old, before)
  }
  assert.equal((await campaign()).town.band.members[0].recovery,0)
  const onward = notebook.locator('[data-lesson="1024"]').first()
  await notebook.locator("details").filter({has: page.locator('[data-lesson="1024"]')}).locator("summary").click()
  await onward.click()
  await page.waitForFunction(() => window.town().residents[1].practice.sources[10]?.teacher?.[0] === 8)
  assert.deepEqual((await campaign()).town.residents[1].practice.sources[10].teacher,[8,1])
  await checkpoint("controlled-trial")
  const Game = await require("./campaign-depths-outposts.cjs").loadRuntime()
  const replay = require("./campaign-replay-matrix.cjs")
  replay(Game, outboundSave, ["watch"])
  replay(Game, (await saved()).payload)
  // Two people with only Staggered turns can refine it. The original
  // teacher need not be the author of the edition a pupil performs.
  await performer.selectOption("9")
  const firstLesson = notebook.locator('[data-lesson="1"]').first()
  if (!(await firstLesson.isVisible())) await notebook.locator("details").filter({has:firstLesson}).locator("summary").click()
  await firstLesson.click()
  await page.waitForFunction(() => window.town().band.members[1].rehearsal.methods === 1)
  if (!(await pair.locator("select").isVisible())) await pair.locator("summary").click()
  await pair.locator("select").selectOption("0")
  const priorHabit = (await campaign()).town.notebook.custom
  for (let n=0;n<4 && !(await campaign()).town.editions?.length;n++) {
    const attempt = (await campaign()).town.notebook.attempts
    await pair.locator("[data-rehearsal=play]").click()
    await page.waitForFunction(n => window.town().notebook.attempts > n,attempt)
  }
  const register = notebook.locator("[data-school=archive]")
  await register.locator("summary").click()
  await register.getByText(/version 2/i).first().waitFor()
  const authors = (await campaign()).town.editions[0]
  assert.deepEqual(authors.slice(0,7),[1,1,9,1,0,1,0])
  assert.equal((await campaign()).town.notebook.custom, Math.max(-3,priorHabit-1))
  assert.match(await register.locator('[data-school="holders"]').first().innerText(), /, /)
  await register.scrollIntoViewIfNeeded()
  await check("edition")
  await checkpoint("edition")
  replay(Game, (await saved()).payload)
  // Let the two household teachers demonstrate different trades. The
  // worker owns the birth, then an ordinary foreground tick pays for care.
  await performer.selectOption("0")
  await pair.locator("select").selectOption("1")
  await pair.locator('[data-rehearsal="foster"]').click()
  await page.waitForFunction(() => window.town().notebook.family)
  const family = (await campaign()).town.notebook.family
  assert.deepEqual(family.study, [[0,0],[0,0]])
  const fork = new Game()
  try {
    fork.importSave((await saved()).payload)
    fork.tick(8*24)
    fork.importSave(fork.exportSave())
    const grown = fork.snapshot().campaign.town.notebook.family
    assert.deepEqual(grown.traits,family.traits)
    assert.deepEqual(grown.study,[[1,1],[1024,0]])
    const child = await page.context().browser().newPage({viewport:{width:320,height:680},locale:"fr-FR"})
    try {
      child.setDefaultTimeout(12000)
      await child.addInitScript(payload => {
        if (!localStorage.getItem("aedventure.game.save"))
          localStorage.setItem("aedventure.game.save", JSON.stringify({ at:Date.now(), payload }))
      }, fork.exportSave())
      await child.goto(page.url())
      await child.locator("[data-local=town]").click()
      await child.locator('[data-town-tab="study"]').click()
      await child.locator("[data-rehearsal=notebook] > summary").click()
      await child.locator("[data-rehearsal=pair] > summary").click()
      const notice = child.locator('[data-school="apprentices"]')
      await notice.scrollIntoViewIfNeeded()
      assert.match(await notice.innerText(), /Relève décalée.*version 2/s)
      assert.match(await notice.innerText(), /Appel en écho.*version 1/s)
      assert(await notice.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      if (process.env.CAMPAIGN_SHOTS)
        await child.screenshot({path:path.join(process.env.CAMPAIGN_SHOTS,"apprentices.png")})
    } finally { await child.close() }
  } finally { fork.free() }
  console.log("Distinct childhood lessons and saved editions passed at 320px")
  await require("./campaign-musician-loan.cjs")(page.context().browser(),page.url(),reservation)
}
