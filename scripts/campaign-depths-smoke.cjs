const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Only the wall clock changes. The worker performs every turn and writes
// every save, so this also exercises WASM enum mapping and resume.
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
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, locale: "en-US" })
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.setDefaultTimeout(20000)
    await page.addInitScript(() => {
      sessionStorage.depthsNow ||= String(Date.now())
      Date.now = () => Number(sessionStorage.depthsNow)
      window.advanceTime = (ms) => {
        sessionStorage.depthsNow = String(Date.now() + ms)
      }
      window.campaignSave = () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign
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
    const save = () => page.evaluate(() => window.campaignSave())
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
      if (process.env.CAMPAIGN_SHOTS)
        await page.screenshot({
          path: path.join(process.env.CAMPAIGN_SHOTS, "depths-" + name + ".jpg"),
          fullPage: true,
        })
    }
    await quickStart(page, () => page.goto(url + "/app/"))
    await walkToStudio(page)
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
    await page.waitForFunction(() => window.campaignSave().depths.run)
    assert.equal(await page.locator("[data-cell]").count(), 63)
    const start = (await save()).depths.run
    const next = [start.position - 9, start.position + 1].find((i) => start.board[i] === "floor")
    assert.ok(next !== undefined)
    await page.locator(`[data-cell="${next}"]`).click()
    await page.waitForFunction((pos) => window.campaignSave().depths.run.position === pos, next)
    await button("sound").click()
    await page.waitForFunction(() => window.campaignSave().depths.run.seen.every(Boolean))
    await layout("board")
    for (let i = 0; i < 20; i++) {
      const run = (await save()).depths.run
      if (run.fight) break
      const goal = run.board.indexOf(run.fork ? "gate" : "fork")
      await page.locator(`[data-cell="${goal}"]`).click()
      await page.waitForFunction((pos) => window.campaignSave().depths.run.position !== pos, run.position)
    }
    await button("guard").click()
    await page.waitForFunction(() => window.campaignSave().depths.run.fight?.round === 1)
    await button("auto").click()
    await page.waitForFunction(() => window.campaignSave().depths.run.auto)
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
    const playTo = async (target) => {
      for (let i = 0; i < 25 && !(await button(target).isVisible()); i++) {
        await page.evaluate(() => window.advanceTime(4500))
        await page.waitForFunction(
          () => JSON.parse(localStorage.getItem("aedventure.game.save")).at === Date.now(),
        )
        assert.ok((await save()).depths.run, "Auto lost the first floor")
      }
      await button(target).waitFor()
    }
    const playToGate = () => playTo("bank")
    await playToGate()
    await layout("gate-fr")
    const won = await save()
    assert.ok(won.depths.run.haul >= 3 && !won.depths.run.auto)
    await button("bank").click()
    await page.waitForFunction(() => !window.campaignSave().depths.run)
    const banked = await save()
    assert.equal(banked.memory, won.memory + won.depths.run.haul)
    assert.equal(banked.depths.equipped, "mallet")
    assert.equal(banked.depths.clears, 1)
    assert.ok(await button("bells").isEnabled())
    await layout("relics-fr")
    // A grant, equipping it, and actually applying its effect are separate events.
    const bankRoute = async (id, prize) => {
      await button(id).click()
      await page.waitForFunction((route) => window.campaignSave().depths.run?.route === route, id)
      if (id === "bells") assert.equal((await save()).depths.run.attack, start.attack + 1)
      await button("auto").click()
      await playToGate()
      const current = (await save()).depths.equipped
      await button("bank").click()
      await page.waitForFunction((gear) => window.campaignSave().depths.lastPrize === gear, prize)
      assert.equal((await save()).depths.equipped, current)
      await button("equip").waitFor()
      const box = await button("equip").boundingBox()
      assert.ok(box && box.y >= 0 && box.y + box.height <= page.viewportSize().height, "new relic hidden")
      await layout(prize + "-fr")
      await button("equip").click()
      await page.waitForFunction((gear) => window.campaignSave().depths.equipped === gear, prize)
    }
    await bankRoute("bells", "cloak")
    await page.reload()
    await show()
    assert.equal((await save()).depths.equipped, "cloak")
    await bankRoute("well", "flask")
    await button("drift").click()
    await page.waitForFunction(() => window.campaignSave().depths.run)
    const equipped = (await save()).depths.run
    assert.equal(equipped.tonics, start.tonics + 1)
    assert.equal(equipped.attack, start.attack)
    await button("withdraw").click()
    await button("stay").click()
    assert.deepEqual((await save()).depths.run, equipped)
    await button("withdraw").click()
    await button("confirm-withdraw").click()
    await page.waitForFunction(() => window.campaignSave().depths.result === "withdraw")
    await page.locator(".depths-pocket").click()
    for (const gear of ["cloak", "mallet", "flask"]) {
      const item = page.locator(`[data-gear="${gear}"]`)
      await item.click()
      await page.waitForFunction((id) => window.campaignSave().depths.equipped === id, gear)
      assert.equal(await item.getAttribute("aria-pressed"), "true")
    }
    await page.locator(".depths-pocket").click()
    assert.deepEqual((await save()).depths.relics, {
      mallet: 1,
      cloak: 1,
      flask: 1,
      cork: 0,
      spore: 0,
      needle: 0,
      chalk: 0,
      muffler: 0,
      shell: 0,
      whistle: 0,
      ticket: 0,
    })
    await button("galleries").click()
    await layout("galleries-fr")
    assert.equal(await button("refuge").isDisabled(), true)
    assert.equal(await button("echo").isDisabled(), true)
    // All gallery actions go through the public controller and saved run.
    const inView = async (id) => {
      const target = id.startsWith("[") ? page.locator(id) : button(id)
      const extents = await target.evaluate((node) => {
        const panel = node.closest(".within").getBoundingClientRect()
        const control = node.getBoundingClientRect()
        return [control.top - panel.top, panel.bottom - control.bottom]
      })
      assert.ok(
        extents.every((n) => n >= -1),
        id + " out of view " + extents,
      )
    }
    const recover = async (target) => {
      // Repeated descents consume the return margin. The test clock is
      // frozen, so actually rest between trips using the normal Watch
      // reports. A missing key or an unearned floor must still fail.
      for (let i = 0; i < 6 && (await target.isDisabled()); i++) await away()
      assert(await target.isEnabled(), "Still locked after resting at the Studio")
    }
    const seek = async (route) => {
      await recover(button(route))
      await button(route).click()
      await page.waitForFunction((id) => window.campaignSave().depths.run?.route === id, route)
      assert.equal((await save()).depths.run.find, "hidden")
      assert.equal(await page.locator(".depths-cell.is-find").count(), 1)
      await layout(route + "-fr")
      await inView("seek")
      if (route === "cellar") {
        for (const [width, height] of [
          [320, 568],
          [390, 844],
          [812, 375],
          [350, 812],
        ]) {
          await page.setViewportSize({ width, height })
          await layout(route + "-" + width + "-fr")
          if (height > width) await inView("seek")
        }
      }
      await button("seek").click()
      await page.waitForFunction(() => window.campaignSave().depths.run.seeking)
      await playTo("pack")
      const run = (await save()).depths.run
      assert.equal(run.auto, false)
      assert.equal(run.find, "decide")
      assert.equal(await page.locator("[data-cell]:enabled").count(), 0)
      assert.equal(await button("auto").count(), 0)
      await layout(route + "-choice-fr")
      await inView("pack")
      await inView("use")
      return run
    }
    const bringHome = async (choice) => {
      await button(choice).click()
      await page.waitForFunction(
        (find) => window.campaignSave().depths.run.find === find,
        choice === "pack" ? "packed" : "spent",
      )
      await button("auto").click()
      await page.waitForFunction(() => window.campaignSave().depths.run.auto)
      await playToGate()
      const before = await save()
      await layout(before.depths.run.route + "-gate-fr")
      await button("bank").click()
      await page.waitForFunction(() => !window.campaignSave().depths.run)
      const after = await save()
      assert.equal(after.depths.lastRoute, before.depths.run.route)
      assert.equal(after.memory, before.memory + before.depths.run.haul)
      const gear = before.depths.run.prize
      if (choice === "use") {
        assert.equal(after.depths.lastPrize, null)
        assert.deepEqual(after.depths.relics, before.depths.relics)
      } else {
        assert.equal(after.depths.lastPrize, gear)
        assert.equal(before.depths.relics[gear], 0)
        assert.equal(after.depths.relics[gear], 1)
        await button("equip").click()
        await page.waitForFunction((item) => window.campaignSave().depths.equipped === item, gear)
      }
      return { before, after }
    }
    const choice = await seek("cellar")
    await page.evaluate(() => window.advanceTime(3600000))
    await page.reload()
    await page.locator(".report button").click()
    await show()
    await button("use").waitFor()
    assert.deepEqual((await save()).depths.run, choice)
    await bringHome("pack")
    assert.equal((await seek("garden")).maxHp, start.maxHp + 5)
    await bringHome("pack")
    assert.equal(await button("echo").isDisabled(), true, "Five clears alone cannot open Echo")
    assert.equal((await seek("piaf")).focusBonus, 1)
    const paid = await bringHome("use")
    assert.equal(paid.after.depths.lastSupplies, 7)
    assert.equal(paid.after.town.supplies, paid.before.town.supplies + 7)
    assert.equal(paid.after.depths.relics.needle, 0)
    await layout("voucher-fr")
    await seek("refuge")
    await bringHome("pack")
    assert.equal((await seek("echo")).lightBonus, 1)
    await bringHome("pack")
    await page.locator(".depths-pocket").click()
    await layout("loadout-fr")
    assert.equal(await page.locator("[data-gear=needle]").count(), 0)
    assert.equal(await page.locator("[data-gear=muffler]").getAttribute("aria-pressed"), "true")
    await page.locator("[data-close]").click()
    await recover(page.locator('[data-action="travel"]'))
    await action("travel")
    await page.locator('[data-action="cross"]').waitFor()
    await page.setViewportSize({ width: 320, height: 568 })
    await show()
    const duty = page.locator("[data-duty-start=threshold]")
    await duty.waitFor()
    await inView("[data-duty-start]")
    await inView("[data-duty-back]")
    await layout("threshold-fr")
    await page.locator("[data-duty-maps]").click()
    await button("works").click()
    assert.ok(await button("drift").isEnabled())
    await page.locator("[data-duty-contact=threshold]").click()
    await duty.click()
    await page.locator("[data-trace=watch]").click()
    await page.locator("[data-trace=close]").click()
    await button("auto").click()
    await playToGate()
    await button("bank").click()
    await page.waitForFunction(() => window.campaignSave().depths.replies?.threshold === 1)
    await layout("perrine-fr")
    await page.locator("[data-duty-back]").click()
    await action("cross")
    await page.waitForFunction(() => window.campaignSave().scene === "cistern")
    await show()
    await page.locator("[data-duty-start=cistern]").waitFor()
    await layout("gabin-fr")
    await page.locator("[data-duty-back]").click()
    await page.locator("[data-action=listen]").waitFor()
    assert.deepEqual(errors, [])
    console.log(
      "Depths passed at desktop and mobile widths, including offline combat and choice resume, three classic relics, five Marchand galleries and the 320px local story passage.",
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
