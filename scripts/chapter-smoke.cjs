const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only shift wall time. Every item, quest, fight and save goes through the
// browser worker, including every simulated absence.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: path.resolve(__dirname, "../apps/add-rpg/dist-app"),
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
    page.setDefaultTimeout(7500)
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
    const tab = (id) => page.locator('[data-tab="' + id + '"]').click()
    const away = async () => {
      await page.evaluate(() => window.advanceTime(3600000))
      await page.locator(".report button").click()
    }
    const fits = async () =>
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    const capture = async (name) => {
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({ path: path.join(process.env.CHAPTER_SHOTS, name + ".jpg"), fullPage: true })
    }
    await page.goto(url + "/app/")
    await page.locator('a[href="?chapter=1"]').click()
    await page.locator("h2").waitFor()
    await fits()
    await capture("start")
    await page.keyboard.press("Tab")
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "A")
    await page.locator(".tools button:last-child").click()
    await click("play")
    await click("restore")
    await away()
    await away()
    await click("recruit")
    await away()
    await away()
    await tab("studio")
    await capture("systems")
    await click("flywheel")
    await click("gather")
    await away()
    await tab("map")
    assert.equal((await page.locator(".grid .stabilized").count()) > 1, true)
    await capture("field")
    await tab("story")
    await click("travel")
    await page.locator('[data-action="cross"]').waitFor()
    await capture("path")
    await click("cross")
    await click("listen")
    await click("share")
    await page.getByText("Chapter complete", { exact: false }).waitFor()
    await click("loft")
    await page.locator('[data-action="charter"]').waitFor()
    await capture("council")
    await click("charter")
    await tab("orders")
    await click("patrol")
    await page.locator(".reserve button:last-child").click()
    await away()
    await tab("story")
    await click("repeat")
    await click("descend")
    for (let room = 0; room < 3; room++) {
      await page.locator('[data-action="strike"], [data-action="listen"]').first().waitFor()
      if (await page.locator('[data-action="strike"]').count()) {
        await click("strike")
        await page.getByText("Round 2", { exact: false }).waitFor()
        await page.waitForFunction(() => {
          const slot = JSON.parse(localStorage.getItem("aedventure.chapter1.v1"))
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
        const heading = await page.locator("h2").innerText()
        await click("listen")
        await page.waitForFunction((old) => document.querySelector("h2")?.textContent !== old, heading)
      }
    }
    await click("keep")
    await page.setViewportSize({ width: 375, height: 812 })
    await fits()
    await page.locator(".tools button:first-of-type").click()
    await page.getByText("Chapitre terminé", { exact: false }).waitFor()
    await capture("end")
    await click("tune")
    await click("confirm-tune")
    await page.getByText("Cycle 02", { exact: false }).waitFor()
    await page.locator('[data-action="restore"]').waitFor()
    await fits()
    assert.deepEqual(errors, [])
    console.log("Chapter I passed")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
