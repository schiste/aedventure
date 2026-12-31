const assert = require("node:assert/strict")

// In the Yard campaign Solène and Anouk have worked at the Crystal and
// shared at least one full expedition by the time the book is reopened.
module.exports = async function duet({ page, check }) {
  const part = (name) => page.locator("[data-duet=" + name + "]")
  const band = (name) => page.locator("[data-band=" + name + "]")
  const open = async (el) => {
    if (!(await el.evaluate((d) => d.open))) await el.locator(":scope > summary").click()
  }
  const stories = () =>
    page.evaluate(() =>
      window
        .town()
        .band.members.filter((p) => p.story)
        .map((p) => p.story),
    )
  await open(band("book"))
  await open(part("stage"))
  assert.match(await part("stage").textContent(), /Admit one|Une entrée/)
  assert.match(await part("stage").textContent(), /Kaylee Jo/)
  await part("plan").selectOption("lesson")
  assert.match(await part("stage").textContent(), /25%.*XP/)
  assert.deepEqual(await stories(), [])
  await part("plan").selectOption("meal")
  assert.match(await part("stage").textContent(), /20% → \+30%/)
  await part("stage").scrollIntoViewIfNeeded()
  await check("duet")
  for (const name of ["plan", "respond"]) {
    const bounds = await part(name).evaluate((el) => {
      const r = el.getBoundingClientRect()
      return [r.height, el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))]
    })
    assert(bounds[0] >= 44 && bounds[1], name + " is a tap target")
  }
  await part("respond").click()
  await part("reply").waitFor()
  await page.waitForFunction(() => window.town().band.members[2].bond === 30)
  const memory = await stories()
  assert.deepEqual(
    memory,
    ["Anouk Lindquist", "Solène Lindquist"].map((partner) => ({
      story: "wristband",
      ending: "meal",
      partner,
    })),
  )
  await page.reload()
  await page.locator(".grid").press("Home")
  await page.locator("[data-local=work]").click()
  await open(band("book"))
  assert.equal(await part("stage").count(), 0)
  await open(band("story"))
  assert.match(await part("memory").textContent(), /Anouk Lindquist/)
  await band("person").selectOption("2")
  assert.match(await part("memory").textContent(), /Solène Lindquist/)
  await part("memory").scrollIntoViewIfNeeded()
  await check("duet-memory")
  assert.deepEqual(await stories(), memory)
}
