// Check the visible page before Playwright has a chance to scroll a control into view.
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { road, atStudio, trackMap } = require("./chapter-open.cjs")
const { checkPlan } = require("./chapter-crossing-smoke.cjs")

async function measure(page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    for (let i = 0; i < 5; i++) await new Promise((r) => requestAnimationFrame(r))
    const el = (s) => document.querySelector(s)
    const rect = (s) => el(s).getBoundingClientRect()
    const header = rect(".skyline"),
      paper = rect(".here"),
      lens = rect(".field-lens"),
      ruler = rect(".field-scale rect"),
      holder = rect(".field-ruler")
    const problems = []
    const overlaps = (a, b) =>
      a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
    const gap = Math.min(innerWidth - holder.right, innerHeight - holder.bottom)
    if (gap < 3 || innerWidth - holder.right > 18) problems.push("ruler right inset")
    if (Math.abs(ruler.left - holder.left) > 1.5 || Math.abs(ruler.top - holder.top) > 1.5)
      problems.push("ruler detached")
    if (Math.min(Math.abs(paper.top - holder.bottom), Math.abs(innerHeight - holder.bottom)) > 18)
      problems.push("ruler bottom inset")
    if (overlaps(lens, ruler)) problems.push("tools cover scale")
    const actor = rect(".grid .hiker")
    for (const [name, b] of Object.entries({ header, paper, lens, ruler, actor })) {
      if (
        b.top < -1 ||
        b.left < -1 ||
        b.bottom > innerHeight + 1 ||
        b.right > innerWidth + 1 ||
        !b.width ||
        !b.height
      )
        problems.push(name + " off screen")
      if ((name !== "header" && overlaps(b, header)) || (name !== "paper" && overlaps(b, paper)))
        problems.push(name + " overlaps page or header")
      if (name === "actor" && (overlaps(b, lens) || overlaps(b, ruler))) problems.push("hero under tools")
    }
    for (const stop of document.querySelectorAll("path[data-road-stop]")) {
      const b = stop.getBoundingClientRect()
      if (overlaps(b, lens) || overlaps(b, ruler)) problems.push("route covered at " + stop.dataset.roadStop)
    }
    for (const button of document.querySelectorAll(
      ".field-lens button,.skyline button,.road-exits button,.here .lip button,[data-opening] .action,[data-action=play]",
    )) {
      const r = button.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const label = button.title || button.getAttribute("aria-label") || button.innerText.trim()
      if (r.width < 43.9 || r.height < 43.9) problems.push("small target " + label)
      if (
        r.right > innerWidth ||
        r.left < 0 ||
        r.top < 0 ||
        r.bottom > innerHeight ||
        button.scrollWidth > button.clientWidth + 1
      )
        problems.push("clipped " + label)
      for (const y of [r.top + 3, r.bottom - 3]) {
        if (!button.contains(document.elementFromPoint(r.x + r.width / 2, y)))
          problems.push("covered " + label)
      }
    }
    for (const s of [".skyline", ".here", ".within", ".field-title"]) {
      const node = el(s)
      if (node && node.scrollWidth > node.clientWidth + 1) problems.push("overflow " + s)
    }
    return {
      problems,
      bounds: [header, paper, lens, holder, actor].map((b) => [b.x, b.y, b.width, b.height].map(Math.round)),
    }
  })
}
async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({
      viewport: { width: 375, height: 667 },
      hasTouch: true,
      locale: "fr",
      reducedMotion: "reduce",
    })
    const issues = []
    page.on("pageerror", (err) => issues.push(err.message))
    await page.addInitScript(() => {
      sessionStorage.time ||= String(Date.now())
      Date.now = () => +sessionStorage.time
    })
    await page.goto(url + "/app/?chapter=1")
    const tap = (s) => page.locator(s).tap()
    await tap("[data-menu=new]")
    await tap("[data-crossing=leave]")
    await page.locator("[data-road-plan]").waitFor()
    const same = await trackMap(page)
    const check = async (phase) => {
      for (const [width, height] of [
        [320, 568],
        [568, 320],
        [1366, 768],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height })
        const result = await measure(page)
        console.log(phase, width, JSON.stringify(result))
        if (process.env.CHAPTER_SHOTS)
          await page.screenshot({
            path: path.join(process.env.CHAPTER_SHOTS, "layout-" + phase + "-" + width + ".png"),
          })
        if (phase === "road") await checkPlan(page)
        if (result.problems.length) issues.push([phase, width, ...result.problems])
        await same()
      }
    }
    await check("road")
    for (const id of road.slice(1)) await tap("[data-go='" + id + "']:enabled")
    await atStudio(page)
    await check("arrival")
    for (const [id, next] of [
      ["investigate", "explore"],
      ["explore", "clean"],
      ["clean", "gatherStone"],
    ]) {
      await tap("[data-opening] [data-action=" + id + "]")
      await page.locator("[data-opening] progress").waitFor()
      const target = page.locator("[data-opening] [data-action=" + next + "]")
      for (let i = 0; i < 10 && !(await target.isVisible()); i++) {
        const before = await page.evaluate(
          () =>
            JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).clockSeconds,
        )
        await page.evaluate(() => (sessionStorage.time = String(Date.now() + 4250)))
        await page.waitForFunction(
          (t) =>
            JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).clockSeconds >
            t,
          before,
        )
      }
      await target.waitFor()
    }
    await check("awake")
    assert.deepEqual(issues, [])
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
