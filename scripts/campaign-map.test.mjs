import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import ts from "typescript"

// These are pure browser helpers. Compile them without loading WASM or
// relying on a particular Node version's TypeScript support.
async function terrain(name) {
  const path = new URL(`../apps/add-rpg/src/browser/campaign/terrain/${name}.ts`, import.meta.url)
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
  })
  return import("data:text/javascript," + encodeURIComponent(outputText))
}
const { washEdge } = await terrain("wash")
const { fadeAt, labelPitch, localPitch, wheelZoom, zoomStep } = await terrain("zoom")
const event = (deltaY, timeStamp, deltaMode = 0) => ({ deltaY, timeStamp, deltaMode })

test("a single wheel input cannot jump from the closest opening frame into local selection", () => {
  for (const [delta, mode] of [[-600, 0], [-60, 1], [-1, 2]]) {
    const zoom = wheelZoom()
    const factor = zoom(event(delta, 0, mode))
    assert(factor > 1 && factor <= 1.18)
    assert(190 * factor < localPitch)
    assert.equal(zoom(event(0, 0)), 1)
    assert(Math.abs(factor * zoom(event(-delta, 0, mode)) - 1) < 1e-10)
  }
  assert.equal(wheelZoom()(event(-3, 0, 1)), wheelZoom()(event(-48, 0)))
})

test("a high-frequency trackpad burst has bounded speed and recovers after a pause", () => {
  const zoom = wheelZoom()
  let factor = 1
  for (let t = 0; t <= 120; t++) factor *= zoom(event(-20, t))
  assert(factor > 1.18 && factor <= 1.18 ** 2 + 1e-10)
  assert.equal(zoom(event(-600, 240)), wheelZoom()(event(-600, 0)))
})

test("the 500 m controls remain reachable between broad landmarks and minor signs", () => {
  assert.equal(localPitch, 245)
  assert(190 * zoomStep < localPitch)
  assert(45 * zoomStep ** 8 >= localPitch)
  assert(labelPitch("village", 0) < labelPitch("watermill", 0))
  assert(labelPitch("watermill", 0) < localPitch)
  const hamlets = Array.from({ length: 4 }, (_, i) => labelPitch("hamlet", i))
  assert.equal(new Set(hamlets).size, hamlets.length)
  assert(Math.min(...hamlets) > localPitch)
  assert(Math.max(...hamlets) < labelPitch("wayside_cross", 0))
  assert(labelPitch("wayside_cross", 0) + 35 <= 540)
  assert.deepEqual([200, 245, 270, 295, 540].map((px) => fadeAt(px, localPitch, 50)), [0, 0, 0.5, 1, 1])
})

test("the arriving edge opens before the centre and the far side waits for confirmation", () => {
  // The 144-pixel brush covers three pitches. Allow for the width of
  // the feather and all three waves along its ragged edge.
  const halfSoft = (17 / 2 + 1.65 + 1.1 + 0.42) / 48
  assert(washEdge(0) + halfSoft < -0.5, "no painted edge at departure")
  assert(washEdge(0.25) < -0.5, "leave the destination in mist on the approach")
  assert(washEdge(0.5) > -0.5 && washEdge(0.5) + halfSoft < 0, "show only the arriving side at halfway")
  assert(washEdge(0.65) < 0 && washEdge(0.75) > 0, "open the centre late in the step")
  assert(washEdge(0.8) + halfSoft < 0.5, "keep the far edge obscured")
  assert(washEdge(0.9) > 0.45 && washEdge(0.9) < 0.5, "finish the main stroke before the final frame")
  assert(washEdge(1) > 0.5 && washEdge(1) - halfSoft < 0.5, "let confirmed sight finish the fringe")

  // Variable frame rates and partial frames at the ends of a leg must
  // never pull fog back over the road or overshoot the destination.
  let previous = washEdge(0)
  for (let i = 1; i <= 240; i++) {
    const edge = washEdge(i / 240)
    assert(edge > previous)
    previous = edge
  }
  assert.equal(washEdge(-0.1), washEdge(0))
  assert.equal(washEdge(1.1), washEdge(1))
})
