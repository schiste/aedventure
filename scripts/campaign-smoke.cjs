const { quickStart, useTestPace, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only shift wall time. Every item, quest, fight and save goes through the
// browser worker, including every simulated absence.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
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
    page.setDefaultTimeout(12000)
    await useTestPace(page)
    await page.addInitScript(() => {
      const now = Date.now.bind(Date)
      window.advanceTime = (ms) => {
        const offset = Number(sessionStorage.offset || 0) + ms
        sessionStorage.offset = String(offset)
      }
      Date.now = () => now() + Number(sessionStorage.offset || 0)
    })
    const click = async (id) => {
      console.log("Action", id)
      await page.locator('[data-action="' + id + '"]').click()
    }
    const away = async () => {
      await page.evaluate(() => window.advanceTime(3600000))
      await page.locator(".report button").click()
    }
    const fits = async () =>
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    const capture = async (name) => {
      if (process.env.CAMPAIGN_SHOTS)
        await page.screenshot({ path: path.join(process.env.CAMPAIGN_SHOTS, name + ".jpg"), fullPage: true })
    }
    await page.goto(url + "/app/?classic=1")
    await quickStart(page, () => page.locator('a[href="?"]').click({ timeout: 30000 }))
    await walkToStudio(page)
    await page.locator("[data-action=restore]").waitFor()
    await fits()
    await capture("start")
    await page.keyboard.press("Tab")
    assert.equal(await page.evaluate(() => document.activeElement.matches("button,.grid")), true)
    await page.locator("[data-tool=more]").click()
    await page.locator("[data-tool=sound]").click()
    await click("play")
    await click("restore")
    for (let turn = 0; turn < 11; turn++) await away()
    await click("recruit")
    await page.locator("[data-action=travel]").waitFor({ timeout: 15000 })
    await away()
    await away()
    await page.locator("[data-local=work]").click()
    await capture("systems")
    await click("flywheel")
    await click("gather")
    await away()
    const grid = page.locator(".grid")
    if ((await grid.getAttribute("data-inspect")) !== "true") await grid.press("i")
    await grid.press("ArrowLeft")
    await page.locator("[data-local=survey]").click()
    assert.equal((await page.locator(".grid .stabilized").count()) > 1, true)
    await capture("field")
    await page.locator('[data-field="relay"]').click()
    await page.waitForFunction(() => {
      const slot = JSON.parse(localStorage.getItem("aedventure.game.save"))
      return JSON.parse(slot.payload).campaign.field.powered.length === 1
    })
    await page.locator('[data-field="walk"]').click()
    await page.locator('[data-field="recall"]').waitFor()
    await away()
    await page.waitForFunction(() => {
      const slot = JSON.parse(localStorage.getItem("aedventure.game.save"))
      return JSON.parse(slot.payload).campaign.field.last?.cargo === 1
    })
    await page.locator("[data-tool=journal]").click()
    await page.locator('[data-take="1"]').waitFor()
    await capture("reels")
    await page.locator('[data-take="1"]').click()
    await page.locator('[data-reel="1"].heard').waitFor()
    await page.setViewportSize({ width: 375, height: 812 })
    await fits()
    await capture("reels-mobile")
    await page.locator(".portable summary").click()
    const download = page.waitForEvent("download")
    await page.locator("[data-transfer=download]").click()
    const file = await (await download).path()
    await page
      .locator(".portable input")
      .setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from("{}") })
    await page.getByText("Your current game is safe.", { exact: false }).waitFor()
    await page.locator(".portable summary").click()
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.keyboard.press("Escape")
    await page.locator(".grid").press("Home")
    await click("travel")
    await page.locator('[data-action="cross"]').waitFor()
    await capture("path")
    await click("cross")
    await click("listen")
    await click("share")
    await page.getByText("Campaign complete", { exact: false }).waitFor()
    await page.locator("[data-tool=journal]").click()
    await page.locator('[data-reel="2"].ready').waitFor()
    await page.locator("[data-close]").click()
    await click("loft")
    await page.locator('[data-action="charter"]').waitFor()
    await capture("council")
    await click("charter")
    await page.locator("[data-tool=orders]").click()
    await click("patrol")
    await page.locator(".reserve button:last-child").click()
    await away()
    await page.locator(".grid").press("Home")
    await click("repeat")
    await click("descend")
    for (let room = 0; room < 3; room++) {
      await page.locator('[data-action="strike"], [data-action="listen"]').first().waitFor()
      if (await page.locator('[data-action="strike"]').count()) {
        await click("strike")
        await page.getByText("Round 2", { exact: false }).waitFor()
        await page.waitForFunction(() => {
          const slot = JSON.parse(localStorage.getItem("aedventure.game.save"))
          return JSON.parse(slot.payload).activeCombat?.round === 1
        })
        await page.reload()
        await page.getByText("Round 2", { exact: false }).waitFor()
        await away()
        await capture("combat")
        await click("echo")
        await click("auto")
        await page.locator(".fight").waitFor({ state: "hidden", timeout: 20000 })
      } else {
        const heading = await page.locator(".caption strong").innerText()
        await click("listen")
        await page.waitForFunction(
          (old) => document.querySelector(".caption strong")?.textContent !== old,
          heading,
        )
      }
    }
    await click("keep")
    await page.setViewportSize({ width: 375, height: 812 })
    await fits()
    await page.locator("[data-tool=more]").click()
    await page.locator("[data-tool=language]").click()
    await page.getByText("Chapitre terminé", { exact: false }).waitFor()
    await capture("end")
    await click("tune")
    await page.locator("[data-tune-preview]").waitFor()
    await capture("tuning")
    await page.locator("[data-tune-options] summary").click()
    await page.locator("[data-tune=priority]").click()
    await page.locator("[data-tune-options] summary").click()
    await fits()
    await page.keyboard.press("Escape")
    await page.locator("dialog[open]").waitFor({ state: "detached" })
    await click("tune")
    const safe = page.locator("dialog[open] [autofocus]")
    assert(await safe.evaluate((el) => el === document.activeElement), "Tuning dialog must start on Cancel")
    await page.keyboard.press("Escape")
    await page.locator("dialog[open]").waitFor({ state: "detached" })
    await click("tune")
    await click("confirm-tune")
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.cycle ===
        2,
    )
    await page.locator("[data-retuning=evacuating]").waitFor()
    await page.reload()
    await page.locator("[data-retuning]").waitFor()
    await page.locator("[data-retuning=silence]").waitFor()
    await capture("silence")
    const saved = () => page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload))
    await page.waitForFunction(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.tuning.recovery?.phase === "silence")
    const phase = await saved()
    assert.equal(phase.campaign.orders, "watch")
    assert.equal(phase.roster.totalCrew, 2)
    assert.equal(phase.resources.bassline, 0)
    assert(phase.campaign.tuning.gain > 1)
    for (let i = 0; i < 4 && await page.locator("[data-retuning]").count(); i++) await away()
    await page.locator("[data-action=tune]").waitFor()
    await page.waitForFunction(() => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.tuning.returns === 1)
    const recovered = await saved()
    assert.equal(recovered.campaign.tuning.returns, 1)
    assert.equal(recovered.roster.totalCrew, phase.roster.totalCrew)
    assert.equal(recovered.campaign.tuning.gain, phase.campaign.tuning.gain)
    assert.deepEqual(recovered.campaign.inventory, phase.campaign.inventory)
    assert(recovered.bubble.reachFromBase >= 3)
    await fits()
    assert.deepEqual(errors, [])
    await page.locator("[data-tool=journal]").click()
    await page.locator(".portable summary").click()
    await page.locator(".portable input").setInputFiles(file)
    await page.locator("[data-transfer=replace]").click()
    await page.waitForFunction(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign.cycle ===
        1,
    )
    await page.locator(".report button").click()
    await page.locator("[data-action=travel]").waitFor()
    const [active, previous] = await page.evaluate(() =>
      ["aedventure.game.save", "aedventure.game.save.previous"].map(
        (slot) => JSON.parse(JSON.parse(localStorage.getItem(slot)).payload).campaign,
      ),
    )
    assert.equal(active.cycle, 1)
    assert.equal(previous.cycle, 2)
    assert.equal(active.chronicle.takes[0].side, 1)
    assert.deepEqual(errors, [])
    console.log("Campaign, field survey, reels and portable saves passed")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
