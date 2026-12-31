const assert = require("node:assert/strict")
const { samples, loadRuntime, solve } = require("./campaign-depths-outposts.cjs")

// Only the distant approach is a fixture. The public WASM action boundary
// owns every page, clue roll, supply debit and exam result.
async function main() {
  const Runtime = await loadRuntime()
  for (const site of samples) {
    const w = solve(Runtime, site)
    const campaign = () => w.snapshot().campaign
    const book = () => campaign().depths
    const track = () => book().run.trace
    const move = (depths) => w.campaignAction({ depths })
    const tryIt = (trace) => move({ trace })
    move({ enter: site.route })
    if (site.route !== "quay") {
      for (let i = 0; i < 20 && !track().encounter; i++) {
        move("withdraw")
        move({ enter: site.route })
      }
      assert.ok(track().encounter)
    }
    const subject = track().subject
    const at = track().at
    assert.equal(book().run.position, at)
    tryIt("commit")
    assert.equal(track().phase, "clue")
    tryIt("open")
    const inspect = w.exportSave()
    move("auto")
    assert.equal(track().phase, "inspect")
    assert.equal(book().run.auto, false)
    tryIt("watch")
    assert.equal(book().archive[subject], undefined)
    assert.equal(book().run.haul, 1)
    tryIt("watch")
    assert.equal(book().run.haul, 1)
    tryIt("close")
    move("auto")
    w.tick(120)
    assert.equal(book().run.note, "clear")
    const startingNotes = campaign().horizon.notes
    move("bank")
    assert.equal(book().archive[subject], 1)
    assert.equal(campaign().horizon.notes, startingNotes + 1)
    assert.equal(book().lastNotes, 1)
    const notes = campaign().horizon.notes
    assert.ok(notes >= 2)
    move({ annotate: subject })
    assert.equal(book().archive[subject], 2)
    assert.equal(campaign().horizon.notes, notes - 2)
    const report = w.exportSave()
    w.importSave(report)
    assert.equal(book().archive[subject], 2)

    w.importSave(inspect)
    assert.equal(subject, track().subject)
    assert.equal(track().phase, "inspect")
    const original = book().run.tonics
    tryIt("commit")
    if (track().encounter) {
      assert.equal(track().phase, "contest")
      assert.equal(track().encounter.turn, 0)
      tryIt("slip")
      assert.equal(track().encounter.slips, 0)
      assert.equal(track().encounter.received, "dodge")
      const turn = track().encounter.turn
      tryIt("slip")
      assert.equal(track().encounter.turn, turn)
      move("auto")
      const before = track()
      const current = w.exportSave()
      w.importSave(current)
      w.runOfflineCatchup(3600)
      assert.deepEqual(track(), before)
      move("manual")
      tryIt("cut")
      assert.equal(track().phase, "closed")
      assert.equal(book().run.haul, 0)
    } else {
      assert.equal(track().phase, "report")
      assert.equal(book().run.tonics, original - 1)
      assert.equal(track().pages, 2)
      assert.equal(book().run.haul, 4)
      tryIt("close")
    }
    move("withdraw")
    assert.equal(w.snapshot().horizon.at, site.cell)
    assert.equal(book().archive[subject], undefined)
    console.log("Field investigation passed", site.route, subject)
    w.free()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
