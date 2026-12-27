const assert = require("node:assert/strict")

// Existing campaign checks begin with the established short Studio opening.
// The dedicated prologue, menu and Studio suites exercise a first-time player.
async function quickStart(page, entry, atlas = false) {
  await page.addInitScript(() => localStorage.setItem("aedventure.chapter1.grotto.skipRecap", "true"))
  await entry()
  const ready = page.locator("[data-menu=new], .world").first()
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
  await page.locator('.road[data-at="0"][data-inside=true]').waitFor()
}

// Canonical stop IDs, in order from Bresme to the Studio. The grotto exit
// is a separate choice on Bresme, never a seventh 3 km journey.
const road = [0, 1, 8, 3, 9, 10, 6]
async function walkToStudio(page, activate = (selector) => page.locator(selector).click()) {
  await activate('.road[data-at="0"][data-inside=true] [data-crossing=leave]')
  for (let i = 1; i < road.length; i++) {
    // Scope to the departure. A double command at a previous stop must
    // never count as a decision at the next one.
    await activate('.road[data-at="' + road[i - 1] + '"][data-inside=false] [data-go="' + road[i] + '"]')
  }
  await atStudio(page)
}

// The grid and painting now exist before arrival.
// Wait for the Studio UI and the worker's durable commit independently.
async function atStudio(page) {
  await page.locator(".world .grid").waitFor()
  await page.locator(".road[data-at]").waitFor({ state: "detached" })
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("aedventure.chapter1.grotto")
    return raw && JSON.parse(JSON.parse(raw).payload).chapter.crossing.active === false
  })
}

// In the full Prologue even the walk home and time spent cleaning should
// leave the Crystal dormant. Check the exported worker state separately
// from the map, including the labels read aloud for individual hexes.
async function beforeMossCleared(page, saved) {
  const { resources, power, heroProgress, bubble, crystalCircle } = saved
  assert.equal(crystalCircle.removingMossCompleted, false)
  assert.equal(resources.bassline, 0)
  assert.equal(resources.chorus, 0)
  assert.equal(resources.harmonics, 0)
  assert.equal(power.basslineGenerationPerSecond, 0)
  assert.equal(heroProgress.drummerXp, 0)
  assert.equal(bubble.fieldBudget, 0)
  assert.equal(bubble.reachFromBase, 0)
  const world = page.locator(".world")
  assert.equal(await world.locator(".field-rim, .field-shield").count(), 0, "Early Bubble outline")
  const early = world.locator(
    "[data-action=play], [data-tool=stocks], [data-field=threshold], [data-tool=orders], [data-tool=journal]",
  )
  assert.equal(await early.count(), 0, "A music or management control appeared before clearing the Crystal")
  const disclosure = /\b(?:Bassline|Basses|Bubble|Bulle|Chorus|Chœur|Harmonics|Harmoniques|Vibes|Ondes)\b/iu
  assert.doesNotMatch(await world.innerText(), disclosure)
  assert.doesNotMatch(await world.ariaSnapshot(), disclosure)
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

module.exports = { quickStart, road, walkToStudio, atStudio, beforeMossCleared, trackMap }
