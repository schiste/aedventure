const { quickStart } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only the wall clock changes. The worker performs every turn and writes
// every save, so this also exercises WASM enum mapping and resume.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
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
    const show = async () => {
      await page.locator(".grid").press("End")
      await page.locator("[data-local=depths], [data-local=resume]").click()
      await page.locator(".depths").waitFor()
    }
    const action = (id) => page.locator(`[data-action="${id}"]`).click()
    const button = (id) => page.locator(`[data-depths="${id}"]`)
    const away = async () => {
      await page.evaluate(() => window.advanceTime(3600000))
      await page.locator(".report button").click()
    }
    const save = () => page.evaluate(() => window.chapterSave())
    const layout = async (name) => {
      const info = await page.evaluate(() => {
        const panel = document.querySelector(".within")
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
    await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
    await page.locator("[data-crossing=direct]").click()
    await show()
    assert.ok(await button("drift").isDisabled())
    await page.keyboard.press("Escape")
    await page.locator(".grid").press("Home")
    await action("play")
    await action("restore")
    for (let turn = 0; turn < 11; turn++) await away()
    await action("recruit")
    // This test freezes Date.now. Advance the six-second crew walk.
    await away()
    await page.locator("[data-action=travel]").waitFor()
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
    await page.locator("[data-tool=more]").click()
    await page.locator("[data-tool=language]").click()
    await page.getByText("Manuel", { exact: true }).waitFor()
    await layout("combat-fr")
    const playToGate = async () => {
      for (let i = 0; i < 25 && !(await button("bank").isVisible()); i++) {
        await page.evaluate(() => window.advanceTime(4500))
        await page.waitForFunction(
          () => JSON.parse(localStorage.getItem("aedventure.chapter1.v1")).at === Date.now(),
        )
        assert.ok((await save()).depths.run, "Auto lost the first floor")
      }
      await button("bank").waitFor()
    }
    await playToGate()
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
    // A grant, equipping it, and actually applying its effect are separate events.
    const bankRoute = async (id, prize) => {
      await button(id).click()
      await page.waitForFunction((route) => window.chapterSave().depths.run?.route === route, id)
      if (id === "bells") assert.equal((await save()).depths.run.attack, start.attack + 1)
      await button("auto").click()
      await playToGate()
      const current = (await save()).depths.equipped
      await button("bank").click()
      await page.waitForFunction((gear) => window.chapterSave().depths.lastPrize === gear, prize)
      assert.equal((await save()).depths.equipped, current)
      await button("equip").waitFor()
      const box = await button("equip").boundingBox()
      assert.ok(box && box.y >= 0 && box.y + box.height <= page.viewportSize().height, "new relic hidden")
      await layout(prize + "-fr")
      await button("equip").click()
      await page.waitForFunction((gear) => window.chapterSave().depths.equipped === gear, prize)
    }
    await bankRoute("bells", "cloak")
    await page.reload()
    await show()
    assert.equal((await save()).depths.equipped, "cloak")
    await bankRoute("well", "flask")
    await button("drift").click()
    await page.waitForFunction(() => window.chapterSave().depths.run)
    const equipped = (await save()).depths.run
    assert.equal(equipped.tonics, start.tonics + 1)
    assert.equal(equipped.attack, start.attack)
    await button("withdraw").click()
    await button("stay").click()
    assert.deepEqual((await save()).depths.run, equipped)
    await button("withdraw").click()
    await button("confirm-withdraw").click()
    await page.waitForFunction(() => window.chapterSave().depths.result === "withdraw")
    await page.locator(".depths-pocket").click()
    for (const gear of ["cloak", "mallet", "flask"]) {
      const item = page.locator(`[data-gear="${gear}"]`)
      await item.click()
      await page.waitForFunction((id) => window.chapterSave().depths.equipped === id, gear)
      assert.equal(await item.getAttribute("aria-pressed"), "true")
    }
    await page.locator(".depths-pocket").click()
    assert.deepEqual((await save()).depths.relics, { mallet: 1, cloak: 1, flask: 1 })
    await page.locator("[data-close]").click()
    await action("travel")
    await page.locator('[data-action="cross"]').waitFor()
    assert.deepEqual(errors, [])
    console.log(
      "Depths passed at desktop and mobile widths, including offline combat resume and all three relics.",
    )
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
