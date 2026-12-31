const { checkPlan, checkRefusal } = require("./campaign-crossing-smoke.cjs")
const { road, atStudio, restAtStudio, beforeMossCleared, trackMap } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const slot = "aedventure.game.save"
async function check(browser, url, width, height, locale) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    locale,
    reducedMotion: width === 320 ? "reduce" : "no-preference",
  })
  p.setDefaultTimeout(18000)
  const errors = []
  p.on("pageerror", (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await p.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready.then(() => undefined))
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.CAMPAIGN_SHOTS)
      await p.screenshot({
        path: path.join(process.env.CAMPAIGN_SHOTS, "intro-" + width + "-" + name + ".png"),
      })
  }
  const saved = () => p.evaluate((key) => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), slot)
  // Snapshot delivery ends the animation. Export is a separate worker
  // request, so wait for the corresponding durable state before reloading.
  const recorded = (clock) =>
    p.waitForFunction(
      ({ key, clock }) => JSON.parse(JSON.parse(localStorage.getItem(key)).payload).clockSeconds === clock,
      { key: slot, clock },
    )
  const tap = (sel) => p.locator(sel).tap()
  await p.goto(url + "/app/")
  await tap("[data-menu=new]")
  const at = (q, r) => p.locator('.grid [data-q="' + q + '"][data-r="' + r + '"]')
  const sight = (q, r) => at(q, r).getAttribute("data-sight")
  const grotto = p.locator('.world .road[data-at="0"][data-inside=true]')
  const outside = p.locator('.world .road[data-at="0"][data-inside=false]')
  const fear = p.locator("[data-skill=fear]")
  const walking = p.locator(".world[data-walking=true]")
  await grotto.waitFor()
  await fear.waitFor()
  assert.equal(await p.locator(".grid [data-hex]").count(), 127)
  assert.equal(await p.locator(".grid [data-sight=clear]").count(), 1)
  assert.equal(await p.locator(".grid [data-sight=near]").count(), 0)
  assert.equal(await sight(6, 0), "clear")
  assert.equal(await sight(5, 0), "hidden")
  assert.equal(await sight(0, 3), "hidden")
  await snap("grotto")
  await p.waitForFunction((k) => localStorage.getItem(k) !== null, slot)
  const initial = await saved()
  await beforeMossCleared(p, initial)
  assert.equal(initial.campaign.crossing.inside, true)
  assert.equal(initial.campaign.crossing.scaredOfEverything, true)
  const origin = await grotto.locator(".road-scene").innerText()
  assert(origin.length > 0)
  await p.reload()
  await grotto.waitFor()
  const sameMap = await trackMap(p)
  await tap("[data-paper]:visible")
  const paper = p.locator("dialog[open] [data-old-map]")
  await paper.waitFor()
  assert.equal(await paper.locator("[data-mark]").count(), 6)
  assert.equal(await p.locator("dialog[open] [data-stage]").count(), 6)
  await snap("map")
  await p.keyboard.press("ArrowLeft")
  await tap("[data-crossing=close]")
  await paper.waitFor({ state: "detached" })
  assert.deepEqual((await saved()).campaign.crossing, initial.campaign.crossing)
  assert.equal(await fear.evaluate((el) => el.classList.contains("blocked")), false)
  await tap("[data-crossing=leave]")
  await outside.waitFor()
  await p.waitForFunction(
    (k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload).campaign.crossing.inside === false,
    slot,
  )
  await sameMap()
  const daylight = await saved()
  await beforeMossCleared(p, daylight)
  assert.equal(daylight.clockSeconds, 0)
  assert.deepEqual(daylight.heroMap, initial.heroMap)
  assert.equal(daylight.heroSurvival.viralLoadRatio, initial.heroSurvival.viralLoadRatio)
  assert.notEqual(await outside.locator(".road-scene").innerText(), origin)
  assert.equal(await sight(5, 0), "near")
  assert.equal(await sight(5, 1), "near")
  await p.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await checkPlan(p)
  await snap("road")
  await tap(".road [data-diary]")
  const diary = p.locator("dialog.pocket-diary[open]")
  await diary.waitFor()
  assert.equal(await diary.locator("footer span").innerText(), "1 / 1")
  assert.equal(await diary.locator("article p").count(), 2)
  assert.equal(await diary.locator("article p").first().innerText(), origin)
  await p.keyboard.press("ArrowLeft")
  await snap("diary")
  assert(await diary.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await tap(".pocket-diary nav button:first-child")
  assert.match(await diary.locator("section").innerText(), /Julien/)
  await tap("[data-close-diary]")
  await diary.waitFor({ state: "detached" })
  assert.deepEqual((await saved()).campaign.crossing, daylight.campaign.crossing)
  assert.equal(await fear.evaluate((el) => el.classList.contains("blocked")), false)

  // The Hero must object to a side route, a wrong bearing and a step
  // backwards. Each refusal voices a different thought without a turn.
  const objections = new Set()
  const southWest = async () => {
    await p.keyboard.down("ArrowDown")
    await p.keyboard.down("ArrowLeft")
    await p.keyboard.up("ArrowLeft")
    await p.keyboard.up("ArrowDown")
  }
  const refuse = async (action, q, r) => {
    const before = await saved()
    const scene = await p.locator(".road-scene").innerText()
    const projected = () =>
      at(q, r).evaluate((el) => {
        const { e, f } = el.getScreenCTM()
        return [e, f]
      })
    // A longer entry at a new stop changes the sheet height. Measure
    // both positions after the same frame and visibility checks.
    await checkPlan(p)
    const [x, y] = await projected()
    await action()
    await checkRefusal(p, q, r, width === 320 ? "still" : "shiver")
    const [a, b] = await projected()
    assert(Math.hypot(a - x, b - y) < 1, "The refusal shifted the map under the tapped hex")
    assert.equal(await p.locator(".road-scene").innerText(), scene)
    const reply = p.locator("[data-skill=fear].blocked em")
    await reply.waitFor()
    const line = (await reply.innerText()).trim()
    assert(line.length > 0 && !objections.has(line), "Fear reaction did not change")
    objections.add(line)
    assert.equal(await walking.count(), 0)
    const after = await saved()
    for (const key of ["heroMap", "clockSeconds", "discoveredCells"])
      assert.deepEqual(after[key], before[key])
    assert.deepEqual(after.campaign.crossing, before.campaign.crossing)
    assert.deepEqual(after.campaign.diary, before.campaign.diary)
  }
  await refuse(() => at(5, 1).tap(), 5, 1)
  await snap("shiver")
  // Clear the first reaction with a legal *selection* so that the second
  // check cannot pass by reading the first refusal's marker.
  await at(5, 0).tap()
  await p.locator('.grid [data-road-target="1"]').waitFor()
  assert.equal(await p.locator("[data-road-refusal]").count(), 0)
  assert.equal(await fear.evaluate((el) => el.classList.contains("blocked")), false)
  assert.equal((await saved()).clockSeconds, 0)
  await refuse(southWest, 5, 1)
  await snap("fear")

  // Follow the three west and three south-west bearings. An extra
  // command while already moving cannot queue the next step.
  for (const [step, to] of road.slice(1).entries()) {
    const from = (await saved()).campaign.crossing
    assert.deepEqual(from.paths[from.at], [to])
    if (step % 2 === 0) await p.keyboard.press("ArrowLeft")
    else await southWest()
    await walking.waitFor()
    assert.equal(await p.locator("[data-road-refusal]").count(), 0)
    await checkPlan(p)
    assert.equal(await sight(0, 3), to === 6 ? "near" : "hidden")
    assert.equal(await p.locator(".grid [data-sight=clear]").count(), 1)
    assert.equal((await saved()).campaign.crossing.at, road[step])
    if (step === 0) await p.keyboard.press("ArrowDown")
    await recorded((step + 1) * 60)
    if (to === 6) break
    await p.locator('.road[data-at="' + to + '"]').waitFor()
    await fear.waitFor()
    const stop = await saved()
    assert.equal(stop.campaign.crossing.scaredOfEverything, true)
    await beforeMossCleared(p, stop)
    assert.equal(await sight(6, 0), "memory")
    if (to === 1) await refuse(() => p.keyboard.press("ArrowRight"), 6, 0)
    if (to === 3) await refuse(() => at(2, 1).tap(), 2, 1) // The old mill detour
    if (to === 10) await snap("gate")
  }
  await atStudio(p)
  assert.equal(await p.locator("[data-road-plan]").count(), 0)
  await p.locator("canvas[data-terrain-art][data-ready=true]").waitFor()
  await p.locator("[data-opening=investigate]").waitFor()
  await sameMap()
  assert.equal(await fear.count(), 0)
  const first = await saved()
  await beforeMossCleared(p, first)
  assert.equal(first.clockSeconds, 360)
  assert.deepEqual(first.campaign.crossing.trail, road)
  assert.equal(first.campaign.crossing.scaredOfEverything, false)
  const studioSight = async () => {
    assert.equal(await p.locator(".grid [data-sight=clear]").count(), 7)
    for (const [q, r] of [
      [0, 3],
      [0, 2],
      [1, 2],
      [1, 3],
      [0, 4],
      [-1, 4],
      [-1, 3],
    ])
      assert.equal(await sight(q, r), "clear")
    assert.equal(await sight(6, 0), "memory")
  }
  await studioSight()
  assert.equal(await at(3, 2).getAttribute("data-clue"), null)
  assert.equal(await sight(-3, 2), "hidden")
  assert.equal(await at(-3, 2).isVisible(), false)
  assert(await p.locator(".terrain-window").evaluate((e) => getComputedStyle(e).clipPath.startsWith("path(")))
  await snap("studio")
  // The six-hour crossing can leave less than one exposed hour.
  // Wait in cover for this round trip. The Crystal must remain dormant
  // through that wait as well as both footsteps.
  const rested = await restAtStudio(p)
  await beforeMossCleared(p, rested)
  await p.keyboard.press("ArrowDown")
  if (width !== 320) await p.locator(".journey").waitFor()
  await p.locator(".journey").waitFor({ state: "detached" })
  await recorded(rested.clockSeconds + 60)
  await sameMap()
  const moved = await saved()
  await beforeMossCleared(p, moved)
  assert.equal(moved.clockSeconds, rested.clockSeconds + 60)
  assert.equal(await sight(moved.heroMap.q, moved.heroMap.r), "clear")
  await studioSight()
  await snap("step")
  await p.keyboard.press("ArrowUp")
  await p.locator("[data-opening]").waitFor()
  await recorded(rested.clockSeconds + 120)
  await p.reload()
  await p.locator("[data-opening=investigate]").waitFor()
  await beforeMossCleared(p, await saved())
  await studioSight()
  assert.deepEqual(errors, [])
  console.log(
    width,
    locale,
    "Grotto, refusals, six moves, Studio reveal and return with dormant Crystal passed",
  )
  await p.close()
}
async function main() {
  const app = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, app.url, 375, 667, "en")
    await check(browser, app.url, 320, 568, "fr")
  } finally {
    await browser?.close()
    app.server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
