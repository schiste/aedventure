"use strict"

// Keep the game's real URLs. Each pack is a list of independently cacheable
// files, never a preload list. A new asset must have an explicit owner.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const { buildReport, checkSize } = require("./add-rpg-size-report.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const root = path.resolve(__dirname, "..")
const directory = path.resolve(process.env.CAMPAIGN_BUILD || path.join(root, "apps/add-rpg/dist-app"))
const contract = require("../performance/add-budgets.json")

const rules = {
  opening: /^(index\.html|apple-touch-icon\.png|resonance\.svg|assets\/(opening\.wasm|(index|add-runtime\.worker|vendor-solid|settings-state|map-scale)\.js))$/,
  classic: /^assets\/((boot|music-director|tuning-dashboard|main)\.js|main\.css|menu-background\.webp)$/,
  music: /^audio\//,
  renderer: /^assets\/(vendor-phaser|phaser-add-map)\.js$/,
  campaign: /^assets\/(hero\.avif|(view|world-hex|campaign-policy|conditions|elements|geometry|region|atlas-grid|town-keepsakes|depths-relics|horizon-treasures|remnants)\.(js|css))$/,
  play: /^assets\/play\.wasm$/,
  road: /^assets\/(bresme\.avif|bresme-road\.webp|touraine\.geo\.gz)$/,
  landscape: /^assets\/((escarpment|fields|limestone|meadows|reflections|sanctuaries)\.webp|landscape\.worker\.js)$/,
  studio: /^(fonts\/|assets\/((loft|studio)\.avif|dweller\.webp|(tuning|workshop|reels|hero-sheet|equipment)\.(css|js))$)/,
  settlement: /^assets\/((guild|census|person-name|town|town-art|town-crew|hearings)\.(js|css)|town\.avif|voices-\d+\.avif)$/,
  depths: /^assets\/(depths\.(avif|js|css)|remnants\.webp)$/,
  field: /^assets\/((investigations|fair|venues)\.(js|css)|(fair-\d+|field-guides)\.webp)$/,
  atlas: /^(expedition\/(atlas\.geo\.gz|ecology\.geo\.gz|sources\.txt)|assets\/expedition(-paint)?\.js)$/,
  districts: /^(expedition\/(sites\.geo\.gz|districts\/\d+\.geo\.gz)|assets\/expedition-(local|panel|notes)\.js)$/,
}

function packFor(file) {
  const name = file.replace(/-[\w-]{8}(?=\.[^.]+$)/, "")
  const owners = Object.keys(rules).filter((key) => rules[key].test(name))
  assert.equal(owners.length, 1, "Expected exactly one pack for " + file)
  return owners[0]
}

function measure(id, files, requireWasm, budgets = contract) {
  const { metrics, checks } = checkSize(files, budgets, requireWasm)
  return {
    id,
    status: checks.every((check) => check.status === "passed") ? "passed" : "failed",
    metrics,
    checks,
    files: files.map((item) => item.path),
  }
}

function partition(files) {
  const groups = new Map(Object.keys(rules).map((id) => [id, []]))
  for (const f of files) {
    assert.equal(f.source, "dist", "A release must contain its own compiled runtime")
    groups.get(packFor(f.path)).push(f)
  }
  return [...groups].map(([id, members]) => measure(id, members, id === "opening" || id === "play"))
}

async function startup(browser, url, campaign, files) {
  const context = await browser.newContext({
    viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true,
  })
  const label = campaign ? "campaign" : "classic"
  const page = await context.newPage()
  const requested = new Set()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  context.on("request", (request) => {
    const target = new URL(request.url())
    if (["blob:", "data:"].includes(target.protocol)) return
    if (target.origin !== url || !target.pathname.startsWith("/app/")) errors.push(target.href)
    else requested.add(target.pathname.slice(5) || "index.html")
  })
  context.on("response", (response) => {
    if (!response.ok()) errors.push(response.status() + " " + response.url())
  })
  context.on("requestfailed", (request) => errors.push(request.url()))
  try {
    await page.goto(url + "/app/" + (campaign ? "" : "?classic=1"))
    await page.locator(campaign ? "[data-menu=new]:enabled" : "#start-new-game:enabled").waitFor()
    await page.waitForLoadState("networkidle")
    assert.deepEqual(errors, [], label + " startup errors: " + errors.join(", "))
    const allowed = campaign ? ["opening", "campaign"] : ["opening", "classic", "music"]
    const observed = files.filter((f) => requested.has(f.path))
    assert.equal(observed.length, requested.size, "Unmeasured startup request")
    assert(requested.has("index.html") && observed.some((f) => packFor(f.path) === label))
    for (const f of observed) assert(allowed.includes(packFor(f.path)), label + " loaded " + f.path + " early")
    return measure(label + " startup", observed, true)
  } finally {
    await context.close()
  }
}

function markdown(report) {
  const lines = [
    "# ADD delivery sizes", "",
    "Revision `" + report.commit + "` · " + report.budgets_id + " · **" + report.status + "**", "",
    "Both cold starts and each pack are checked separately. Startup files are already in the packs.",
    "The final row counts each file once. Encoded audio has its own limit.", "",
    "| Scope | JS | JS gzip | CSS | CSS gzip | WASM | WASM gzip | Non-audio | Non-audio gzip | Audio | Result |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|",
  ]
  const ids = Object.keys(contract.size)
  lines.push("| Limit | " + ids.map((key) => contract.size[key].max).join(" | ") + " | |")
  for (const row of [...report.startup, ...report.packs, { id: "Combined", metrics: report.metrics, status: "reported" }]) {
    lines.push("| " + row.id + " | " + ids.map((key) => row.metrics[key]).join(" | ") + " | " + row.status + " |")
  }
  lines.push("", "All files including audio total " + report.totalBytes + " bytes, or " +
    report.encodedBytes + " bytes using gzip for non-audio assets.", "")
  return lines.join("\n")
}

async function main() {
  const full = buildReport({ distDir: directory, generatedWasm: directory, budgets: contract, strict: true })
  const files = full.files.map((file) => ({
    ...file, path: path.relative(directory, path.resolve(root, file.path)).split(path.sep).join("/"),
  }))
  const packs = partition(files)
  const { chromium, webkit } = require("playwright")
  const { server, url } = await startStaticAppServer({ directory, basePath: "/app" })
  const starts = []
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    for (const campaign of [true, false]) starts.push(await startup(browser, url, campaign, files))
  } finally {
    await browser?.close()
    server.close()
  }
  const status = [...packs, ...starts].every((scope) => scope.status === "passed") ? "passed" : "failed"
  const report = {
    ...full, report: "add-delivery-size-report-v1", status, files, startup: starts, packs,
    combined: { status: full.status, checks: full.checks }, metrics: full.metrics,
    totalBytes: full.metrics.totalNonAudioAssetBytes + full.metrics.audioBytes,
    encodedBytes: full.metrics.totalNonAudioAssetGzipBytes + full.metrics.audioBytes,
  }
  report.checks = [...packs, ...starts].flatMap((scope) => scope.checks.map((c) => ({ ...c, scope: scope.id })))
  report.failure_hints = report.checks.filter((c) => c.status !== "passed").map((c) => c.scope + " " + c.id + " " + (c.breach || c.status))
  const output = process.env.AGENT_ARTIFACT_DIR
    ? path.join(process.env.AGENT_ARTIFACT_DIR, "performance")
    : path.join(root, "tmp")
  fs.mkdirSync(output, { recursive: true })
  const base = path.join(output, "add-rpg-size-report")
  fs.writeFileSync(base + ".json", JSON.stringify(report, null, 2) + "\n")
  fs.writeFileSync(base + ".md", markdown(report))
  console.log(markdown(report))
  if (status !== "passed") throw new Error(report.failure_hints.join("\n"))
  // Optional staging for a static host. Overlay packs at /app/ without
  // changing URLs or cache keys. Only write into a fresh output directory.
  if (process.argv.includes("--stage")) {
    const stage = fs.mkdtempSync(path.join(output, "delivery-"))
    for (const pack of packs) for (const file of pack.files) {
      const dest = path.join(stage, pack.id, "app", file)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(path.join(directory, file), dest)
    }
    console.log("Staged packs in " + stage)
  }
}

if (require.main === module) main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

module.exports = { packFor, measure, partition }
