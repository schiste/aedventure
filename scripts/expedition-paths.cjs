#!/usr/bin/env node
// Run after building the add runtime. Exercises the shipped TypeScript and
// true road geometry without launching a server or downloading any maps.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const zlib = require("node:zlib")
const { createHash } = require("node:crypto")
const { execFileSync } = require("node:child_process")

const root = path.resolve(__dirname, "..")
const read = (file) => fs.readFileSync(path.join(root, file))
const atlas = JSON.parse(zlib.gunzipSync(read("apps/add-rpg/public/expedition/atlas.geo.gz")))
const grid = read("packages/add-content/src/content/expedition-grid.bin")
assert.deepEqual(grid, Buffer.from(atlas.grid, "base64"))
const sites = JSON.parse(read("packages/add-content/src/content/horizon-sites.json"))
const ecology = zlib.gunzipSync(read("apps/add-rpg/public/expedition/ecology.geo.gz"))
assert.equal(ecology.subarray(0, 8).toString(), "AECO001\n")
const references = JSON.parse(ecology.subarray(8 + 242 * 140 * 34))
const music = references.filter((row) => row[4] === "music_venue").map(([i]) => i)
assert.equal(music.length, 83)
const register = JSON.parse(read("packages/add-content/src/content/venue-register.json"))
assert.deepEqual(
  references.filter((row) => row[4] === "music_venue").map(([i, , , name]) => [i, name]),
  register.map(([i, name]) => [i, name]),
)
const count = grid.length / 4
const out = fs.mkdtempSync(path.join(root, "node_modules/.expedition-"))
try {
  execFileSync(
    process.execPath,
    [
      require.resolve("typescript/bin/tsc"),
      "--target",
      "ES2022",
      "--module",
      "CommonJS",
      "--moduleResolution",
      "node",
      "--strict",
      "--skipLibCheck",
      "--outDir",
      out,
      "apps/add-rpg/src/browser/campaign/terrain/atlas-routing.ts",
      "apps/add-rpg/src/browser/campaign/terrain/atlas-vectors.ts",
    ],
    { cwd: root, stdio: "inherit" },
  )
  const geometry = require(path.join(out, "terrain/atlas-grid"))
  const routing = require(path.join(out, "terrain/atlas-routing"))
  const { restoreVectors } = require(path.join(out, "terrain/atlas-vectors"))
  // The byte digest of the original unsorted, metre-coordinate snapshot.
  // Compare before routing to catch even a single missing vertex or name.
  const original = "e43b44f2a960f671f130ac03de13a7338f1f67bb44b36883e8360839ed28931b"
  const digest = () => createHash("sha256").update(JSON.stringify(atlas)).digest("hex")
  restoreVectors(atlas)
  assert.equal(digest(), original)
  restoreVectors(atlas)
  assert.equal(digest(), original)
  assert.throws(() => restoreVectors({ lineDeltaMetres: 50 }), /units/)
  assert.throws(() => restoreVectors({ lineDeltaMetres: 25, roads: [[0, 0, 1]] }), /line/)
  assert.throws(() => restoreVectors({ lineDeltaMetres: 25, roads: [[0, 0, 1, 0.5]] }), /coordinate/)
  check(geometry, routing)
} finally {
  fs.rmSync(out, { recursive: true, force: true })
}

function check({ xy, nearest, adjacent, indexOf, axial, range }, { itinerary, itineraryCost, roadTrace }) {
  const origin = indexOf(0, 0)
  const disk = new Set()
  for (let i = 0; i < count; i++) if (range(origin, i) <= 6) disk.add(i)
  assert.equal(disk.size, 127)
  // All six vertices have an outer fringe. No visible screen position
  // may wrap from a virtual neighbour onto an unrelated district.
  for (let i = 0; i < count; i++) {
    assert.equal(indexOf(...axial(i)), i)
    const [x, y] = xy(i)
    assert.equal(nearest(x, y), i)
    if (i < 240 || i >= count - 240 || i % 240 === 0 || i % 240 === 239) {
      for (let d = 0; d < 6; d++) {
        const theta = (Math.PI * d) / 3
        assert.equal(nearest(x + 0.499 * Math.cos(theta), y + 0.499 * Math.sin(theta)), i)
        const next = adjacent(i, d)
        assert.equal(nearest(x + 0.501 * Math.cos(theta), y + 0.501 * Math.sin(theta)), next)
        const corner = theta + Math.PI / 6
        assert.equal(nearest(x + 0.577 * Math.cos(corner), y + 0.577 * Math.sin(corner)), i)
      }
    }
  }
  for (const n of [NaN, Infinity, -Infinity, 1e99, -1e99, Number.MAX_VALUE]) {
    assert.equal(nearest(n, 0), -1)
    assert.equal(nearest(0, n), -1)
    assert.equal(indexOf(n, 0), -1)
    assert.equal(indexOf(0, n), -1)
  }
  assert.equal(indexOf(0, 0.5), -1)
  assert.equal(indexOf(0.5, 0), -1)
  const trace = roadTrace(grid, atlas.roads)
  const road = (a, d) => Number(!!(grid[a * 4 + 1] & (1 << d)))
  const stats = (p) => {
    let affinity = 0,
      painted = 0
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i]
      let d = 0
      while (d < 6 && adjacent(a, d) !== b) d++
      assert.ok(d < 6 && grid[b * 4] && !disk.has(b))
      affinity += road(a, d)
      if (trace(a, b).length) painted++
    }
    return { hours: p.length - 1, affinity, painted }
  }

  // Independent reference. The first-come BFS ignores roads. Score the
  // best predecessor in a second pass after the full distance field exists.
  const baseline = (start) => {
    const queue = [start],
      cost = new Map([[start, 0]]),
      prior = new Map(),
      best = new Map([[start, 0]])
    for (const i of queue)
      for (let d = 0; d < 6; d++) {
        const j = adjacent(i, d)
        if (j < 0 || !grid[4 * j] || disk.has(j) || cost.has(j)) continue
        queue.push(j)
        cost.set(j, cost.get(i) + 1)
        prior.set(j, i)
      }
    for (const i of queue.slice(1)) {
      let hi = -1
      for (let d = 0; d < 6; d++) {
        const j = adjacent(i, d)
        if (cost.get(j) === cost.get(i) - 1) hi = Math.max(hi, best.get(j) + road(i, d))
      }
      assert.ok(hi >= 0)
      best.set(i, hi)
    }
    return {
      cost,
      best,
      path(to) {
        if (!cost.has(to)) return []
        const p = [to]
        while (to !== start) p.push((to = prior.get(to)))
        return p.reverse()
      },
    }
  }

  const tours = 24390,
    brest = 14180
  const proofs = []
  for (const start of [tours, brest]) {
    const ref = baseline(start)
    console.log("Reachable from", start, ref.cost.size, "outside the home disk")
    assert.equal(ref.cost.size, 26689)
    assert.equal(references.filter(([i]) => ref.cost.has(i)).length, 2083)
    for (const to of new Set([...sites.map(([i]) => i), ...music, 25846, 5274, 37064])) {
      const route = itinerary(grid, start, to, disk)
      assert.deepEqual(route, itinerary(grid, start, to, disk))
      assert.equal(route[0], start)
      assert.equal(route.at(-1), to)
      const actual = stats(route)
      assert.equal(itineraryCost(grid, route), ref.cost.get(to))
      assert.equal(actual.affinity, ref.best.get(to))
      const plain = stats(ref.path(to))
      assert.ok(actual.affinity >= plain.affinity)
      if ([5274, 9312, 14180, 19140, 26014].includes(to) && to !== start) {
        proofs.push({ start, to, ...actual, plain: plain.affinity })
      }
    }
    const island = Array.from({ length: count }, (_, i) => i).find(
      (i) => grid[i * 4] && !disk.has(i) && !ref.cost.has(i),
    )
    assert.ok(island != null)
    assert.deepEqual(itinerary(grid, start, island, disk), [])
    assert.deepEqual(itinerary(grid, start, origin, disk), [])
    assert.deepEqual(itinerary(grid, start, -1, disk), [])
    assert.deepEqual(itinerary(grid, start, count, disk), [])
    assert.deepEqual(itinerary(grid, start, NaN, disk), [])
    assert.deepEqual(itinerary(grid, start, start, disk), [start])
    assert.equal(itineraryCost(grid, []), Infinity)
  }
  console.table(proofs)
  const detour = itinerary(grid, 25846, 25847, disk, 25847)
  assert.ok(detour.length > 2)
  assert.equal(detour[0], 25846)
  assert.equal(detour.at(-1), 25847)
  assert.notEqual(detour[1], 25847)
  assert.equal(itineraryCost(grid, detour), detour.length - 1)
  const edge = indexOf(2, 4)
  assert.deepEqual(itinerary(grid, 24388, edge, disk), [24388, edge])
  assert.deepEqual(itinerary(grid, edge, 24388, disk), [edge, 24388])
  assert.deepEqual(itinerary(grid, edge, indexOf(3, 3), disk), [])
  const empty = new Uint8Array(grid.length)
  empty[239 * 4] = 1
  empty[240 * 4] = 1
  assert.deepEqual(itinerary(empty, 239, 240, new Set()), [])

  let crossed = 0,
    painted = 0
  for (let i = 0; i < count; i++)
    for (let d = 0; d < 3; d++) {
      const j = adjacent(i, d)
      if (j < 0 || !road(i, d)) continue
      crossed++
      const path = trace(i, j)
      if (!path.length) continue
      painted++
      assert.deepEqual(path[0], xy(i))
      assert.deepEqual(path.at(-1), xy(j))
      assert.deepEqual(trace(j, i), path.slice().reverse())
      for (const [x, y] of path) {
        const cell = nearest(x, y)
        assert.ok(cell === i || cell === j)
      }
    }
  console.log("Road crossings", crossed, "with a continuous useful trace", painted)
  assert.ok(painted > 0 && painted < crossed)
}
