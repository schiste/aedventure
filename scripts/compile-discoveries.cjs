#!/usr/bin/env node

// node scripts/compile-discoveries.cjs [--check]
// Uses the shipped ODbL atlas only. © OpenStreetMap contributors.
// A source identifies the place where a fictional event happens, never
// evidence of that event. Blank sources are placements based on land cover.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const { gunzipSync } = require("node:zlib")

const root = path.resolve(__dirname, "..")
const input = path.join(root, "apps/add-rpg/src/browser/campaign/terrain/touraine.geo.gz")
const output = path.join(root, "packages/add-content/src/content/discovery-sites.json")
const { pitch, local, terrain, landmarks } = JSON.parse(gunzipSync(fs.readFileSync(input)))
const WORLD = 46
const area = (pitch) => (Math.sqrt(3) * pitch * pitch) / 2
const sites = []
const sources = new Set()

// region::ANCHORS in campaign order, omitting Tours outside the disk.
const anchors = new Set(["0,3", "6,0", "-1,3", "-2,6", "0,6", "2,4", "3,3", "-1,6", "2,3", "5,1"])
function detailed(q, r, survey) {
  // Same fords and WATERSIDE rules as roam::submerged and compile-touraine.py.
  return (
    anchors.has(q + "," + r) ||
    (r === 1 && q >= -1 && q <= 2) ||
    survey.area[0] >= area(pitch) * 0.03 ||
    survey.sections.some((s) => s[3] * 2 >= s[2])
  )
}

const kindFor = {
  castle: "manor",
  place_of_worship: "chapel",
  church: "chapel",
  monastery: "chapel",
  watermill: "mill",
  windmill: "mill",
  spring: "spring",
  cave_entrance: "vault",
  ruins: "vault",
  hamlet: "cottage",
  village: "cottage",
  town: "cottage",
}

function distance(a, b) {
  const x = a.q - b.q,
    y = a.r - b.r
  return Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y))
}

// Stable ties by section index or OSM source, independent of atlas traversal.
function best(items, score) {
  return items.reduce((a, b) => (!a || score(b) > score(a) ? b : a), null)
}

function compile(key) {
  const [q, r] = key.split(",").map(Number)
  const survey = terrain[key]
  assert.equal(survey.sections.length, WORLD)
  const parts = survey.sections.map(([col, row, size, water, wood, town, vines, fields], i) => ({
    i,
    q: col - Math.floor((row + 1) / 2) + 1,
    r: row,
    x: (col + (row % 2 ? 0 : 0.5)) * local,
    y: (row * Math.sqrt(3) * local) / 2,
    dry: 2 * water < size,
    full: size / area(local),
    water: water / size,
    wood: wood / size,
    town: town / size,
    crops: (vines + fields) / size,
    marks: [],
  }))
  // The local survey assigns boundary points to the first nearest centre.
  for (const id of survey.marks) {
    const [u, v, , tag, source] = landmarks[id]
    const x = u - (q + r / 2) * pitch,
      y = v - (r * Math.sqrt(3) * pitch) / 2
    const part = best(parts, (p) => -((x - p.x) ** 2 + (y - p.y) ** 2))
    part.marks.push({ source, kind: kindFor[tag] || "encounter" })
  }
  for (const p of parts) p.marks.sort((a, b) => (a.source < b.source ? -1 : a.source > b.source ? 1 : 0))

  if (!detailed(q, r, survey)) {
    const marks = parts.flatMap((p) => p.marks)
    const priority = { mill: 6, vault: 6, spring: 5, chapel: 4, manor: 3, encounter: 2, cottage: 1 }
    const mark = best(marks, (m) => priority[m.kind])
    const [, wood, town, vines, fields] = survey.area
    const fallback = wood > fields + vines ? "wood" : "salvage"
    const kind = mark?.kind === "cottage" && town < area(pitch) * 0.02 ? "encounter" : mark?.kind
    sites.push([q, r, WORLD, kind || fallback, mark?.source || ""])
    return false
  }

  // Reproduce roam::local_routes, including west-first entry and islands.
  const dry = parts.filter((p) => p.dry)
  const entry = best(dry, (p) => -((2 * p.q + p.r - 1) ** 2 + 3 * p.r ** 2))
  assert(entry, "No dry entry in " + key)
  const reachable = new Set([entry])
  for (const at of reachable) {
    for (const p of dry) if (distance(at, p) === 1) reachable.add(p)
  }

  const chosen = new Map()
  function place(p, kind, source = "") {
    assert(reachable.has(p) && p !== entry && p.i !== 22 && !chosen.has(p), key + " " + kind)
    assert(!source || p.marks.some((m) => m.source === source), key + " " + source)
    chosen.set(p, kind)
    sites.push([q, r, p.i, kind, source])
  }
  if (key === "0,3") {
    place(parts[21], "salvage") // The cart west of Studio Echo
    place(parts[23], "chapel", "way/75992718") // Église Saint-Denis
    place(parts[8], "mill", "way/75990683") // Moulin de Garget
    place(parts[18], "manor", "way/75992513") // Château de la Ronde
    place(parts[28], "encounter", "node/3143746751") // Garande
    place(parts[10], "cottage", "node/903737113") // La Moisandière
    place(parts[33], "wood") // The southern wood
    place(parts[38], "vault") // Buried under the fields south-east of the Studio
    place(parts[42], "spring")
  }

  // Reserve scarce named features first. Spread the rest between the forest
  // edge, cultivated land, water and settlement. A vault rewards a longer walk.
  const affinity = {
    cottage: (p) => 4 * p.town + p.crops,
    encounter: (p) => p.crops + 2 * p.town,
    wood: (p) => 12 * p.wood,
    salvage: (p) => 3 * p.town + 2 * p.crops,
    // Prefer a wooded bank near open water rather than a half-submerged cell.
    spring: (p) => 6 * Math.sqrt(Math.min(0.1, p.water)) + p.wood,
    // A forest edge or a cut in farmland makes a good concealed entrance.
    vault: (p) => Math.min(3, distance(entry, p)) + 6 * p.wood * p.crops - p.town,
  }
  for (const kind of [
    "mill",
    "chapel",
    "manor",
    "spring",
    "cottage",
    "encounter",
    "wood",
    "salvage",
    "vault",
  ]) {
    if ([...chosen.values()].includes(kind)) continue
    const mark = (p) =>
      p.marks.find((m) => m.kind === kind) ||
      (kind === "encounter" && p.marks.find((m) => m.kind === "cottage"))
    const candidates = parts.filter(
      (p) =>
        reachable.has(p) &&
        p !== entry &&
        p.i !== 22 &&
        !chosen.has(p) &&
        p.full > 0.45 &&
        (affinity[kind] || mark(p)),
    )
    const pick = best(candidates, (p) => {
      const space = Math.min(3, ...[...chosen.keys()].map((a) => distance(p, a)))
      return (
        (mark(p) ? 13 : 0) + 5 * p.full + (space < 2 ? -5 : space) + (affinity[kind]?.(p) || 0) - 4 * p.water
      )
    })
    if (pick) place(pick, kind, mark(pick)?.source)
  }
  const kinds = new Set(chosen.values())
  assert(chosen.size >= 6 && chosen.size <= 10 && chosen.size === kinds.size, key)
  for (const kind of ["wood", "salvage", "encounter", "cottage", "vault"]) assert(kinds.has(kind), key)
  return true
}

assert.equal(pitch, 3000)
assert.equal(local, 500)
const keys = Object.keys(terrain).sort()
assert.equal(keys.length, 127)
assert.equal(keys.filter(compile).length, 25)
for (const [, , , , source] of sites) {
  if (!source) continue
  assert(!sources.has(source), "Duplicate " + source)
  sources.add(source)
}
sites.sort(([q, r, i], [u, v, j]) => q - u || r - v || i - j)
const text = JSON.stringify(sites) + "\n"
if (process.argv.includes("--check")) {
  if (fs.readFileSync(output, "utf8") !== text)
    throw Error("Run node scripts/compile-discoveries.cjs to refresh sites")
} else {
  fs.writeFileSync(output, text)
}
console.log(sites.length, "sites,", sources.size, "named OSM sources,", Buffer.byteLength(text), "bytes")
