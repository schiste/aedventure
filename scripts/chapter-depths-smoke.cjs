const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only the wall clock changes. The worker performs every turn and writes
// every save, so this also exercises WASM enum mapping and resume.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, locale: "en-US" })
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.setDefaultTimeout(10000)
    await page.addInitScript(() => {
      sessionStorage.depthsNow ||= String(Date.now())
      Date.now = () => Number(sessionStorage.depthsNow)
      window.advanceTime = (ms) => {
        sessionStorage.depthsNow = String(Date.now() + ms)
      }
      window.chapterSave = () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).payload).chapter
    })
    const show = () => page.locator('.docks [data-place="depths"]').click()
    const action = (id) => page.locator(`[data-action="${id}"]`).click()
    const button = (id) => page.locator(`[data-depths="${id}"]`)
    const away = async () => {
      await page.evaluate(() => window.advanceTime(3600000))
      await page.locator(".report button").click()
    }
    const save = () => page.evaluate(() => window.chapterSave())
    const layout = async (name) => {
      const info = await page.evaluate(() => {
        const panel = document.querySelector(".expanse")
        return {
          screen: innerWidth,
          outer: document.documentElement.scrollWidth,
          panel: panel.clientWidth,
          inner: panel.scrollWidth,
        }
      })
      assert.ok(
        info.outer <= info.screen && info.inner <= info.panel + 1,
        `${name} overflow ${JSON.stringify(info)}`,
      )
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({
          path: path.join(process.env.CHAPTER_SHOTS, "depths-" + name + ".jpg"),
          fullPage: true,
        })
    }
    await page.goto(url + "/app/?chapter=1")
    await show()
    assert.ok(await button("drift").isDisabled())
    await page.keyboard.press("Escape")
    await action("play")
    await action("restore")
    await away()
    await away()
    await action("recruit")
    await away()
    await away()
    await show()
    await layout("entrance")
    assert.ok(await button("bells").isDisabled())
    await button("drift").click()
    await page.locator(".depths-board").waitFor()
    await page.waitForFunction(() => window.chapterSave().depths.run)
    assert.equal(await page.locator("[data-cell]").count(), 63)
    const start = (await save()).depths.run
    const next = [start.position - 9, start.position + 1].find((i) => start.board[i] === "floor")
    assert.ok(next !== undefined)
    await page.locator(`[data-cell="${next}"]`).click()
    await page.waitForFunction((pos) => window.chapterSave().depths.run.position === pos, next)
    await button("sound").click()
    await page.waitForFunction(() => window.chapterSave().depths.run.seen.every(Boolean))
    await layout("board")
    for (let i = 0; i < 20; i++) {
      const run = (await save()).depths.run
      if (run.fight) break
      const goal = run.board.indexOf(run.fork ? "gate" : "fork")
      await page.locator(`[data-cell="${goal}"]`).click()
      await page.waitForFunction((pos) => window.chapterSave().depths.run.position !== pos, run.position)
    }
    await button("guard").click()
    await page.waitForFunction(() => window.chapterSave().depths.run.fight?.round === 1)
    await button("auto").click()
    await page.waitForFunction(() => window.chapterSave().depths.run.auto)
    const before = (await save()).depths.run
    await page.evaluate(() => window.advanceTime(3600000))
    await page.reload()
    await page.locator(".report button").click()
    await show()
    await page.locator(".depths-enemy").waitFor()
    assert.deepEqual((await save()).depths.run, before)
    await page.setViewportSize({ width: 350, height: 812 })
    await page.locator(".tools button:first-of-type").click()
    await page.getByText("Manuel", { exact: true }).waitFor()
    await layout("combat-fr")
    for (let i = 0; i < 25 && !(await button("bank").isVisible()); i++) {
      await page.evaluate(() => window.advanceTime(4500))
      await page.waitForFunction(
        () => JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).at === Date.now(),
      )
      assert.ok((await save()).depths.run, "Auto lost the first floor")
    }
    await button("bank").waitFor()
    await layout("gate-fr")
    const won = await save()
    assert.ok(won.depths.run.haul >= 3 && !won.depths.run.auto)
    await button("bank").click()
    await page.waitForFunction(() => !window.chapterSave().depths.run)
    const banked = await save()
    assert.equal(banked.memory, won.memory + won.depths.run.haul)
    assert.equal(banked.depths.equipped, "mallet")
    assert.equal(banked.depths.clears, 1)
    assert.ok(await button("bells").isEnabled())
    await layout("relics-fr")
    await page.locator(".passage .leave").click()
    await action("travel")
    await page.locator('[data-action="cross"]').waitFor()
    assert.deepEqual(errors, [])
    console.log("Depths passed at desktop and mobile widths, including offline combat resume.")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
