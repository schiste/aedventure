#!/usr/bin/env node
// Node 24+. Test the actual browser geometry against the shipped atlas.
// A source can describe a church, mill or hamlet, never a fictional event.
const assert = require("node:assert/strict")
const path = require("node:path")
const fs = require("node:fs")
const zlib = require("node:zlib")
const {
  focusSurvey,
  pointAt,
  sectionOffset,
  signWidth,
  sitePin,
  surveyPoints,
} = require("../apps/add-rpg/src/browser/campaign/terrain/geography.ts")
const sites = require("../packages/add-content/src/content/discovery-sites.json")
const atlas = JSON.parse(
  zlib.gunzipSync(
    fs.readFileSync(path.join(__dirname, "../apps/add-rpg/src/browser/campaign/terrain/touraine.geo.gz")),
  ),
)
const { pitch, local } = atlas
assert.equal(pitch, 3000)
assert.equal(local, 500)

// Keep whole rings and their holes, preserve stroke ends, fall back on
// unknown syntax, and verify exact command identity in the full frame.
global.Path2D = class {
  constructor(commands = "") {
    this.commands = commands
  }
}
const world = focusSurvey(atlas, { left: -10, top: -10, right: 10, bottom: 10 })
for (const [layer, commands] of Object.entries(atlas.paths)) assert.equal(world.ink[layer].commands, commands)
const box = "M-500,-500 500,-500 500,500 -500,500Z"
const hole = "M-200,-200 200,-200 200,200 -200,200Z"
const seam = "M-150,10 -140,20"
const curved = new Path2D("M1,1Q2,2 3,3")
const cut = focusSurvey(
  {
    pitch,
    paths: {
      woods: box + hole + "M230,230 340,340 460,230Z",
      roads: seam + "M-160,0 -170,1",
      water: curved.commands,
    },
    ink: { water: curved },
  },
  { left: -0.01, top: -0.01, right: 0.01, bottom: 0.01 },
)
assert.equal(cut.ink.woods.commands, box + hole)
assert.equal(cut.ink.roads.commands, seam)
assert.equal(cut.ink.water, curved)
delete global.Path2D
const axis = (x, y) => Math.max(Math.abs(x), (Math.abs(x) + Math.abs(y) * Math.sqrt(3)) / 2)
const distance = ([x, y], [u, v]) => Math.hypot(u - x, v - y)
const marks = new Set()
const authored = new Map()
const charts = new Map()
const approaches = new Set()
let collisions = 0,
  measured = 0,
  detailed = 0,
  active = 0,
  nearby = 0,
  checks = 0
for (const [key, survey] of Object.entries(atlas.terrain)) {
  const [q, r] = key.split(",").map(Number)
  const points = surveyPoints(atlas, q, r)
  assert.equal(points.length, survey.marks.length)
  assert.equal(points, surveyPoints(atlas, q, r))
  const at = (k) => sectionOffset(survey.sections[k], local)
  for (const p of points) {
    assert(!marks.has(p.source))
    marks.add(p.source)
    const [x, y] = at(p.index)
    assert(axis(p.x, p.y) <= pitch / 2 + 0.001)
    assert(axis(p.x - x, p.y - y) <= local / 2 + 0.001)
    const source = atlas.landmarks.find((row) => row[4] === p.source)
    assert.equal(p.x + pitch * (q + r / 2), source[0])
    assert(Math.abs(p.y + (pitch * r * Math.sqrt(3)) / 2 - source[1]) < 0.001)
  }
  const stories = sites.filter(([a, b]) => q === a && r === b)
  assert(stories.length)
  if (stories[0][2] === 46) {
    assert.equal(stories.length, 1)
    if (stories[0][4]) assert(points.some((m) => m.source === stories[0][4]))
    continue
  }
  detailed++
  const dry = new Set(survey.sections.flatMap((s, i) => (s[3] * 2 < s[2] ? [i] : [])))
  const entry = [...dry].sort((a, b) => distance(at(a), [0, 0]) - distance(at(b), [0, 0]))[0]
  const reachable = new Set([entry])
  for (const k of reachable)
    for (const j of dry) if (Math.abs(distance(at(j), at(k)) - local) < 0.001) reachable.add(j)
  const open = (m) => reachable.has(m.index)
  const available = points.filter(open)
  active += points.length
  nearby += available.length
  const chartable = available.filter((m) => !stories.some((s) => s[2] === m.index))
  for (const m of chartable) {
    const id = key + "," + m.index
    if (!charts.has(id)) charts.set(id, m.source)
  }
  if (!chartable.length) {
    assert(!stories.some((s) => s[2] === entry))
    approaches.add(key + "," + entry)
  }

  for (const site of stories) {
    const [, , k, , source] = site
    const id = key + "," + k
    assert(!authored.has(id))
    authored.set(id, source)
    assert(reachable.has(k), id)
    if (source) {
      measured++
      const subject = pointAt(atlas, q, r, k, source)
      assert.equal(subject.source, source)
      assert.equal(subject.index, k)
      if (pointAt(atlas, q, r, k).source !== source) collisions++
    }
    for (const step of [local, 20 / 6]) {
      const offset = (i) => sectionOffset(survey.sections[i], step)
      const [x, y] = offset(k)
      const [u, v] = sitePin(site, atlas, offset, step)
      const half = (signWidth(x / step, y / step) * step) / 2
      for (const i of [-half, half])
        for (const j of [-half, half]) {
          assert(axis(u + i, v + j) <= 3 * step + 0.001, "Hit target crossed parent " + id)
          assert(axis(u + i - x, v + j - y) <= 0.5 * step + 0.001, "Hit target crossed section " + id)
          checks++
        }
    }
  }
}
assert.deepEqual(
  [marks.size, detailed, active, nearby, measured, authored.size, collisions, charts.size, approaches.size],
  [825, 25, 271, 267, 58, 169, 10, 131, 7],
)
assert.equal(authored.get("0,3,23"), "way/75992718")
assert.equal(pointAt(atlas, 0, 3, 22).label, "Pernay")
console.log(
  marks.size,
  "points,",
  authored.size,
  "local sites,",
  checks,
  "hit corners,",
  collisions,
  "captions corrected",
)
const { SURVEY_NOTES } = require("../packages/add-content/src/content/expedition-notes.ts")
assert.deepEqual(new Set(Object.keys(SURVEY_NOTES)), new Set([...charts.values(), ...approaches]))
assert.equal(
  new Set([...charts.keys(), ...approaches].map((id) => id.split(",").slice(0, 2).join(","))).size,
  detailed,
)
for (const lang of [0, 1]) {
  const lines = Object.values(SURVEY_NOTES).map((pair) => pair[lang])
  assert.equal(new Set(lines).size, 138)
  assert(lines.every((line) => line && line.length < 120))
}
console.log(
  charts.size,
  "named diary entries,",
  approaches.size,
  "anonymous approaches,",
  detailed,
  "districts",
)
