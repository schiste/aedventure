const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Play the live chapter, including the worker, WASM and save. Only the wall
// clock is accelerated. Check the actual stored result of each transition.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({ viewport: { width: 1366, height: 800 }, locale: "en-US" })
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.setDefaultTimeout(7500)
    await page.addInitScript(() => {
      const now = Date.now.bind(Date)
      Date.now = () => now() + Number(sessionStorage.offset || 0)
      window.town = () => {
        const save = JSON.parse(localStorage.getItem("aedventure.chapter1.v1"))
        return save && JSON.parse(save.payload).chapter.town
      }
    })
    const action = (id) => page.locator('[data-action="' + id + '"]').click()
    const away = async () => {
      await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset || 0) + 3600000))
      await page.locator(".report button").click()
    }
    const check = async (label) => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      assert.equal(await page.locator(".expanse").evaluate((el) => el.scrollWidth <= el.clientWidth), true)
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({
          path: path.join(process.env.CHAPTER_SHOTS, "town-" + label + ".jpg"),
          fullPage: true,
        })
    }
    const visit = () => page.locator(".docks [data-place=town]").click()
    const tab = (id) => page.locator('[data-town-tab="' + id + '"]').click()
    const buy = (id) =>
      page
        .locator('[data-town-action="' + id + '"]')
        .first()
        .click()
    const lot = (id) => page.locator('[data-town-site="' + id + '"]')
    const build = async (i, kind) => {
      await lot(i).click()
      await page.locator('[data-town-plan="' + kind + '"]').click()
      await buy("build")
      await page.waitForFunction(([index, b]) => window.town().sites[index].kind === b, [i, kind])
    }
    const hire = async (count, post) => {
      await tab("people")
      await buy("invite")
      await page.waitForFunction((n) => window.town().residents.length === n, count)
      await page
        .locator(".tw-pick select")
        .nth(count - 1)
        .selectOption(String(post))
      await page.waitForFunction(([n, i]) => window.town().residents[n - 1].post === i, [count, post])
      await tab("yard")
      await lot(post).click()
      assert.equal(await page.locator(".tw-pick select").inputValue(), String(count - 1))
    }

    await page.goto(url + "/app/?chapter=1")
    await visit()
    await page.getByText("The Common Yard").waitFor()
    await page.locator(".leave").click()
    await action("play")
    await action("restore")
    await away()
    await away()
    await action("recruit")
    await away()
    await away()
    await page.locator("[data-tab=studio]").click()
    await action("flywheel")
    await action("gather")
    await away()
    await page.locator("[data-tab=story]").click()
    for (const id of ["travel", "cross", "listen", "share", "loft", "stay"]) await action(id)
    await page.waitForFunction(() => window.town().residents.length === 2)
    await visit()
    await lot(5).waitFor()
    assert.equal(await page.locator(".tw-lot").count(), 12)
    assert.equal(await page.locator(".tw-worker").count(), 2)
    assert.equal(await page.locator(".tw-pick select").inputValue(), "0")
    await check("desktop")
    await build(2, "forge")
    await hire(3, 2)
    await buy("help")
    await page.waitForFunction(() => window.town().gears > 2)
    await away()
    await build(4, "loft")
    await build(1, "depot")
    await hire(4, 1)
    await away()
    await page.waitForFunction(() => window.town().supplies > 4)
    await check("depot")
    await tab("votes")
    await page.locator(".tw-petition .tw-action").first().click()
    await page.waitForFunction(() => window.town().votes.length === 1)
    await tab("yard")
    await build(9, "school")
    await hire(5, 9)
    await away()
    await tab("study")
    await page.locator(".tw-cards section").filter({ hasText: "Clockwork" }).getByRole("button").click()
    await page.waitForFunction(() => window.town().tech.includes("clockwork"))
    await tab("yard")
    await lot(9).click()
    await buy("automate")
    await page.waitForFunction(() => window.town().sites[9].automated)
    await page.locator(".tw-pick select").selectOption("-1")
    await page.waitForFunction(() => window.town().residents[4].post === null)
    await page.reload()
    await visit()
    await lot(1).waitFor()
    assert.equal(await page.locator(".tw-worker").count(), 5)
    assert.equal(await page.evaluate(() => window.town().sites[9].automated), true)
    await page.setViewportSize({ width: 350, height: 812 })
    await page.locator(".tools button:first-of-type").click()
    await page.getByText("Familles", { exact: true }).waitFor()
    await lot(2).click()
    await check("phone")
    await tab("people")
    await check("families")
    assert.equal(await page.locator(".tw-pick select").nth(3).inputValue(), "1")
    await tab("study")
    await check("school")
    await tab("votes")
    await check("petitions")
    assert.deepEqual(errors, [])
    console.log("The Common Yard passed on desktop and phone")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
