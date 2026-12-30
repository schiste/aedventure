const assert = require("node:assert/strict")

// Uses the earned petitions, gear and Colony letters from the yard and crew
// playthrough. There is no map reveal, inventory injection or direct command.
module.exports = async function branches({ page, check, away }) {
  const letter = (id) => page.locator('[data-courier="' + id + '"]')
  const open = async (id) => {
    const panel = letter(id)
    if (!(await panel.evaluate((el) => el.open))) await panel.locator(":scope > summary").click()
  }
  const visit = async (id) => {
    await open("partners")
    await page.locator('[data-partner="' + id + '"]').click()
    await page.locator('[data-region-site="' + id + '"]').waitFor()
  }
  const capture = async (id, control) => {
    await control.scrollIntoViewIfNeeded()
    await check(id)
    assert(
      await control.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const at = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        return box.height >= 44 && el.contains(at)
      }),
      id + " tap target",
    )
  }
  const state = () =>
    page.evaluate(
      () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter.region,
    )
  const action = (id) => page.locator('[data-operation="' + id + '"]').click()
  const wait = async (site, credit) => {
    await page.waitForFunction(
      ([i, x]) =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter.region
          .sites[i].branch?.credit === x,
      [site, credit],
    )
  }
  await page.locator("[data-close]").click()
  await page.locator("[data-local=region]").click()
  assert.equal((await state()).sites[2].branch.origin.cause, "bell")
  assert.equal((await state()).sites[9].branch.origin.cause, "ballot")
  await visit(2)
  await open("letter")
  await capture("bell", letter("help"))
  await letter("help").click()
  await wait(2, 1)
  await letter("story").waitFor()
  assert.equal((await state()).sites[2].holder, "rebel")
  await open("orders")
  await letter("prepare").click()
  await capture("contract", letter("commit"))
  await page.keyboard.press("Escape")
  assert.equal(await letter("commit").count(), 0)
  assert.equal((await state()).policy, "hold")
  await letter("prepare").click()
  await letter("commit").click()
  await page.locator(".rg-stop").waitFor()
  await page.waitForFunction(
    () =>
      JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter.region
        .delegation?.stop === null,
  )
  assert.equal((await state()).delegation.away, false)
  await away()
  const held = await state()
  assert.equal(held.delegation.sent, 0)
  assert.equal(held.sites[2].holder, "rebel")
  await page.locator(".rg-stop").click()
  await page.locator(".rg-stop").waitFor({ state: "hidden" })
  await open("orders")
  await letter("away").click()
  await letter("prepare").click()
  await capture("consent", letter("commit"))
  await letter("commit").click()
  await page.locator(".rg-stop").waitFor()
  await away()
  await wait(2, 3)
  const done = await state()
  assert.equal(done.policy, "hold")
  assert.equal(done.delegation.offline, 2)
  assert.equal(done.delegation.truce, true)
  assert.equal(done.delegation.stop, "done")
  assert.equal(done.sites[2].holder, "ally")
  assert.deepEqual(done.delegation.limit, done.delegation.paid)
  await open("receipt")
  await capture("received", letter("receipt").locator(":scope > summary"))
  await visit(3)
  for (const id of ["survey", "settle", "fortify"]) await action(id)
  await visit(2)
  await open("letter")
  const sponsor = page.locator('[data-sponsor="3"]')
  await sponsor.click()
  await capture("sponsor", letter("commit"))
  await page.keyboard.press("Escape")
  assert.equal(await letter("commit").count(), 0)
  assert.equal((await state()).sites[3].holder, "relay")
  await sponsor.click()
  await letter("commit").click()
  await wait(3, 1)
  const daughter = (await state()).sites[3].branch
  assert.equal(daughter.origin.cause, "daughter")
  assert.deepEqual(daughter.lineage, [0, 2])
  await visit(3)
  await open("letter")
  await capture("daughter", letter("help"))
  await letter("help").click()
  await wait(3, 2)
  await letter("help").click()
  await wait(3, 3)
  await letter("archive").click()
  await wait(3, 0)
  await page.reload()
  await page.locator("[data-local=region]").click()
  await visit(2)
  await visit(3)
  await open("letter")
  await capture("record", letter("help"))
  const signedBy = page.locator(".rg-witness .tw-portrait").first()
  await signedBy.scrollIntoViewIfNeeded()
  assert.equal(await signedBy.evaluate((node) => getComputedStyle(node).overflow), "hidden")
  await signedBy.locator("img").evaluate((img) => img.decode())
  assert.equal((await state()).sites[3].branch.records, 1)
}
