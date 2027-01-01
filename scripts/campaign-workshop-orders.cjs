// Use the earned regional campaign and real survey, lesson and collection
// transactions from the benchmark. Each locale gets a private copy.
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { chromium, webkit } = require("playwright")
const assert = require("node:assert/strict")
const path = require("node:path")

module.exports = async function orders(payload) {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    for (const locale of ["en-US", "fr-FR"]) {
      const page = await browser.newPage({ locale, viewport: { width: 320, height: 740 }, reducedMotion: "reduce" })
      page.setDefaultTimeout(15000)
      const errors = []
      page.on("pageerror", e => errors.push(e.message))
      await page.addInitScript(payload => {
        const at = 1900000000000
        Date.now = () => at + Number(sessionStorage.offset || 0)
        const key = "aedventure.game.save"
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ at, payload }))
        window.censusRecord = () => JSON.parse(JSON.parse(localStorage.getItem(key)).payload).campaign.census
      }, payload)
      await page.goto(url + "/app/")
      const census = page.locator("[data-census]")
      const plan = census.locator("[data-quarry-plan]")
      const open = async () => {
        await page.locator(".grid").press("0")
        await page.locator('.grid [data-site="2"]').click()
        await census.locator(":scope > summary").click()
      }
      await open()
      await plan.locator("summary").click()
      const fields = plan.locator("select")
      assert.equal(await fields.count(), 4)
      assert.equal(await fields.nth(3).inputValue(), "0")
      assert.equal(await plan.locator("[data-workshop-custom]").count(), 0)
      await fields.nth(0).selectOption("2")
      await plan.locator("[data-workshop-custom]").filter({hasText: /16/}).waitFor()
      await fields.nth(1).selectOption("12")
      await fields.nth(2).selectOption("4")
      await fields.nth(3).selectOption("1")
      const button = plan.getByRole("button", { name: locale === "fr-FR" ? /lancer l’atelier/i : /start workshop/i })
      await button.scrollIntoViewIfNeeded()
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll("[data-quarry-plan] select")].every(s => s.getBoundingClientRect().right <= innerWidth && s.getBoundingClientRect().height >= 44)))
      if (process.env.CAMPAIGN_SHOTS)
        await page.screenshot({path: path.join(process.env.CAMPAIGN_SHOTS, "quarry-" + locale + ".jpg")})
      await button.click()
      await census.locator("[data-quarry-active]").waitFor()
      await page.waitForFunction(() => window.censusRecord().shift === 12)
      assert.deepEqual(await page.evaluate(() => window.censusRecord().plan), [4,2,true])
      await page.evaluate(() => { sessionStorage.offset = "3600000" })
      await page.locator(".report [data-return=continue]").click()
      await page.waitForFunction(() => window.censusRecord().shift === 0 &&
        !JSON.parse(localStorage.getItem("aedventure.game.save")).receipt)
      await page.reload()
      await open()
      await census.locator("[data-quarry-trip]").filter({hasText: locale === "fr-FR" ? /a formé/ : /taught/}).waitFor()
      const after = await page.evaluate(() => window.censusRecord())
      assert.equal(after.stone, 4)
      assert.equal(after.lastTrip[1], 1)
      assert.equal(after.lastTrip[2], 3)
      assert.deepEqual(errors, [])
      await page.close()
    }
    console.log("Workshop orders passed in EN and FR at 320px with offline teaching and reload")
  } finally {
    await browser?.close()
    server.close()
  }
}
