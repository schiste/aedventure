const assert = require("node:assert/strict")

// Existing campaign checks begin with the established short Studio opening.
// The dedicated prologue, menu and Studio suites exercise a first-time player.
async function quickStart(page, entry, atlas = false) {
  await page.addInitScript(() => localStorage.setItem("aedventure.chapter1.v1.skipRecap", "true"))
  await entry()
  const ready = page.locator("[data-menu=new], [data-crossing=direct], .world").first()
  await ready.waitFor()
  if (!(await page.locator("[data-menu=new]").isVisible())) return
  const menu = (name) => page.locator("[data-menu=" + name + "]").click()
  if (atlas) {
    await menu("settings")
    await menu("admin")
    await menu("reveal")
    await menu("back")
    await menu("back")
  }
  await menu("new")
  await page.locator(".road[data-at]").waitFor()
}
// The grid and painting now exist before arrival, even during auto-walk.
// Wait for the Studio UI and the worker's durable commit independently.
async function atStudio(page) {
  await page.locator(".world .grid").waitFor()
  await page.locator(".road[data-at]").waitFor({ state: "detached" })
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("aedventure.chapter1.v1")
    return raw && JSON.parse(JSON.parse(raw).payload).chapter.crossing.active === false
  })
}

// Check actual DOM identity. Replacing either node with a fresh map on the
// last step would lose the camera and re-paint the whole region.
async function trackMap(page) {
  const selectors = [".world .grid", ".world canvas[data-terrain-art]"]
  const nodes = await Promise.all(selectors.map((s) => page.locator(s).elementHandle()))
  return async () => {
    for (const [i, node] of nodes.entries()) {
      assert(
        await node.evaluate((el, s) => el.isConnected && document.querySelector(s) === el, selectors[i]),
        selectors[i] + " was replaced",
      )
    }
  }
}

module.exports = { quickStart, atStudio, trackMap }
