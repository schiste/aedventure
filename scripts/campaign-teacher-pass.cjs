// Branch from a private copy of the earned regional save. Fund study and
// retirement there only. Every transfer uses a real command and current seal.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")

module.exports = async function pass(browser, url, file) {
  const Game = await loadRuntime()
  const g = new Game()
  const page = await browser.newPage({ locale: "fr-FR", viewport: { width: 320, height: 640 }, reducedMotion: "reduce" })
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  page.setDefaultTimeout(15000)
  try {
    const source = JSON.parse(fs.readFileSync(file, "utf8"))
    source.campaign.town.notes = 60
    g.importSave(JSON.stringify(source))
    const send = action => assert(g.campaignAction(action).accepted, JSON.stringify(action))
    const state = () => g.snapshot().campaign
    const branch = () => state().region.sites[9].branch
    send({town:{study:"apprenticeship"}})
    for (let i=0; i<5 && state().town.residents[0].skill<75; i++) send({town:{train:0}})
    send({town:{succeed:0}})
    for (let i=0; i<3; i++) send({region:{branch:{help:branch().letter.seal}}})
    send({region:{branch:{archive:branch().letter.seal}}})
    const elder = branch().letter.applicant
    assert.deepEqual(elder, [0,1])
    const old = branch().letter.seal
    const stock = state().town.supplies
    const at = 1900000000000
    await page.addInitScript(({at,payload}) => {
      Date.now = () => at
      const key = "aedventure.game.save"
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({at,payload}))
    }, {at, payload:g.exportSave()})
    const visit = async () => {
      await page.locator(".grid").press("0")
      await page.locator('.grid [data-site="9"]').click()
      await page.locator("[data-region-site='9'] [data-courier=letter] > summary").click()
    }
    await page.goto(url)
    await visit()
    await page.locator("[data-teacher=review]").click()
    const commit = page.locator("[data-courier=commit]")
    await commit.waitFor()
    await page.locator("[data-courier=cancel]").click()
    await page.locator("[data-teacher=review]").click()
    await commit.scrollIntoViewIfNeeded()
    assert.match(await commit.innerText(), /départ définitif · 1 colis/i)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({path:path.join(process.env.CAMPAIGN_SHOTS,"teacher-pass.jpg")})
    await commit.click()
    await page.locator("[data-teacher=settled]").waitFor()
    await page.waitForFunction(() => {
      const row = JSON.parse(localStorage.getItem("aedventure.game.save"))
      return !!JSON.parse(row.payload).campaign.region.sites[9].branch.teacher
    })
    await page.reload()
    await visit()
    await page.locator("[data-teacher=settled]").waitFor()
    g.importSave(await page.evaluate(() => JSON.parse(localStorage.getItem("aedventure.game.save")).payload))
    assert.equal(state().town.supplies,stock-1)
    assert.equal(state().town.notebook.elders[0],0)
    assert.deepEqual(branch().teacher.key,elder)
    assert(!g.campaignAction({region:{branch:{resettle:[old,elder]}}}).accepted)
    g.tick(60)
    send({region:{exchange:9}})
    assert(branch().teacher.pupil)
    assert.deepEqual(errors,[])
    console.log("Permanent teaching move, French review, reload and return edition passed")
  } finally {
    await page.close()
    g.free()
  }
}
