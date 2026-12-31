const assert = require("node:assert")
const { mkdirSync, writeFileSync } = require("node:fs")
const { join } = require("node:path")
const { tmpdir } = require("node:os")
const { chromium } = require("playwright")
const { PNG } = require("pngjs")
const {
  captureNonBlankImage,
  dismissOpeningCinematic,
  dismissStartScreen,
} = require("./app-qa-contracts.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const { assertAddRendererPhase5Contract } = require("./add-rpg-phase5.cjs")

const ARTIFACT_DIR =
  process.env.RENDERER_QA_ARTIFACT_DIR ?? join(tmpdir(), `aedventure-renderer-qa-${process.pid}`)
const ADD_APP_DIST_DIR = join(__dirname, "../apps/add-rpg/dist-app")
const ADD_TOPOLOGY_QA_FIXTURE_FILES = {
  hex: "add-rpg-hex-renderer-fixture-canvas.png",
  square: "add-rpg-square-renderer-fixture-canvas.png",
}

async function main() {
  mkdirSync(ARTIFACT_DIR, { recursive: true })
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  const report = { topologyChecks: [], addPlayerFacing: [] }
  try {
    await verifyAddRendererTopologyFixtures(browser, report)
    writeFileSync(join(ARTIFACT_DIR, "renderer-qa.json"), JSON.stringify(report, null, 2))
    console.log("Game renderer fixtures passed", ARTIFACT_DIR)
  } finally {
    await browser.close()
  }
}

async function verifyAddRendererTopologyFixtures(browser, report) {
  const { server, url } = await startStaticAppServer({
    directory: ADD_APP_DIST_DIR,
    basePath: "/app",
  })
  const page = await newQaPage(browser, { width: 1180, height: 760 })

  try {
    await page.goto(`${url}/app/?classic=1`, { waitUntil: "domcontentloaded" })
    // Two modals stand between a fresh load and the map: the title screen and
    // then the opening. Both have to go, in that order, or every click below
    // lands on a dialog.
    await dismissStartScreen(page, { timeoutMs: Math.round(20000 * QA_TIMEOUT_SCALE) })
    await dismissOpeningCinematic(page, { timeoutMs: Math.round(20000 * QA_TIMEOUT_SCALE) })
    const hexState = await waitForTextState(
      page,
      (state) =>
        state.app === "add-rpg" &&
        state.runtime?.ready === true &&
        state.runtime?.snapshotReceived === true &&
        state.mapMode?.active === "overworld_hex" &&
        state.mapMode?.topology === "hex" &&
        state.map?.hostedBy === "phaser" &&
        state.map?.ready === true &&
        state.map?.validationValid === true &&
        state.map?.topology?.kind === "hex" &&
        state.map?.cells?.total === state.snapshot?.hexCount &&
        state.map?.knownFacts?.hiddenCells > 0 &&
        state.map?.knownFacts?.dynamicRiskKnownCells > 0 &&
        state.map?.visibility?.hiddenCells === state.map.knownFacts.hiddenCells &&
        state.map?.visibility?.visibleCells > 0 &&
        state.map?.visibility?.discoveredCells >= 0 &&
        state.map?.visibility?.hiddenCellRendering ===
          "invisible_until_known_or_travel_revealed" &&
        state.map?.visibility?.fogRendering === "phaser_visual_overlay" &&
        state.map?.visibility?.affectsAuthority === false &&
        state.map?.visibility?.travelRevealPreviewActive === false &&
        state.map?.presentation?.visibilityPolish?.fogEdge ===
          "soft_feathered_visibility_boundary" &&
        state.map?.presentation?.visibilityPolish?.revealEffect === "expanding_ripple" &&
        state.map?.presentation?.visibilityPolish?.caveMouthSilhouettes === true &&
        state.map?.presentation?.visibilityPolish?.travelReveal ===
          "progressive_in_travel_radius" &&
        state.map?.presentation?.visibilityPolish?.authority === "visual_only" &&
        state.map?.interaction?.visibilitySamples?.hidden?.label === "Unknown region" &&
        state.map.interaction.visibilitySamples.hidden.dungeonLinks.length === 0 &&
        state.map.interaction.visibilitySamples.hidden.dungeonActionsVisible === false &&
        (state.map.interaction.visibilitySamples.discovered === null ||
          state.map.interaction.visibilitySamples.discovered.knownInfoLevel === "known_static") &&
        state.map.interaction.visibilitySamples.visible.knownInfoLevel === "full_current",
      16000,
    )
    report.addPlayerFacing.push(
      assertAddRendererPhase5Contract(hexState, "ADD hex player-facing renderer"),
    )
    assert.equal(
      await page.locator('[data-qa="map-stage"]').count(),
      1,
      "ADD renderer QA requires the stable map-stage selector.",
    )
    assert.equal(
      await page.locator('[data-qa="map-controls"]').count(),
      1,
      "ADD renderer QA requires the stable map-controls selector.",
    )
    // The optional tracker is intentionally hidden by default. Enable it
    // through Player Settings for this fixture before exercising its control.
    await page.locator("#open-shell-menu").click()
    await page.locator("#open-settings").click()
    const objectiveToggle = page.locator("#settings-toggle-objective")
    await objectiveToggle.waitFor({ state: "visible" })
    assert.equal(await objectiveToggle.getAttribute("aria-pressed"), "false")
    await objectiveToggle.click()
    await page.locator("#first-playable-panel").waitFor({ state: "visible" })
    await page.locator("#close-settings").click()
    await page.locator("#settings-view.open").waitFor({ state: "hidden" })
    await page.locator("#toggle-first-playable-panel").click({ timeout: 2500 })
    await page.waitForTimeout(180)
    report.topologyChecks.push(
      await captureAddTopologyCanvas(page, hexState, "hex", "overworld_hex"),
    )

    await page.waitForSelector("#map-mode-dungeon_square")
    await page.evaluate(() => {
      const dungeonButton = document.getElementById("map-mode-dungeon_square")
      if (!(dungeonButton instanceof HTMLButtonElement)) {
        throw new Error("Missing dungeon square map mode button.")
      }
      dungeonButton.click()
    })
    const squareState = await waitForTextState(
      page,
      (state) =>
        state.app === "add-rpg" &&
        state.mapMode?.active === "dungeon_square" &&
        state.mapMode?.topology === "square" &&
        state.map?.hostedBy === "phaser" &&
        state.map?.ready === true &&
        state.map?.validationValid === true &&
        state.map?.topology?.kind === "square" &&
        state.map?.topology?.fixture === false &&
        ["add.rpg.dungeon.studio", "add.rpg.dungeon.survivor-cave"].includes(
          state.map?.mapId,
        ) &&
        state.map?.cells?.total > 100 &&
        state.map?.cells?.blocked > 0 &&
        state.map?.landmarks?.renderedCount > 0,
      12000,
    )
    report.addPlayerFacing.push(
      assertAddRendererPhase5Contract(squareState, "ADD square player-facing renderer"),
    )
    report.topologyChecks.push(
      await captureAddTopologyCanvas(
        page,
        squareState,
        "square",
        "dungeon_square",
      ),
    )

    const coveredTopologies = new Set(
      report.topologyChecks.map((check) => check.topology),
    )
    assert.ok(
      coveredTopologies.has("hex"),
      "Renderer QA must include a nonblank hex topology render.",
    )
    assert.ok(
      coveredTopologies.has("square"),
      "Renderer QA must include a nonblank square topology render.",
    )
  } finally {
    assertNoConsoleErrors(page, "ADD renderer topology fixtures")
    await page.close()
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
}

async function captureAddTopologyCanvas(page, state, topology, mode) {
  const path = join(ARTIFACT_DIR, ADD_TOPOLOGY_QA_FIXTURE_FILES[topology])
  const { buffer, stats } = await captureNonBlankImage(
    page.locator("#add-world canvas"),
    path,
    `ADD RPG ${topology} renderer fixture canvas`,
    {
      minWidth: 300,
      minHeight: 220,
      minOpaqueSamples: 500,
      minUniqueColors: 8,
      minLuminanceRange: 20,
    },
  )
  const fogPalette =
    topology === "hex" ? assertAddFogPalette(buffer, "ADD RPG hex fog canvas") : null

  return {
    app: state.app,
    renderer: state.map.hostedBy,
    mode,
    topology,
    mapId: state.map.mapId,
    fixture: state.map.topology.fixture,
    cells: state.map.cells,
    visibility: state.map.visibility,
    visibilityPolish: state.map.presentation.visibilityPolish,
    interactionSamples: state.map.interaction.visibilitySamples,
    fogPalette,
    landmarks: state.map.landmarks,
    authority: state.map.authority,
    screenshot: {
      label: `add-rpg-${topology}-renderer-fixture-canvas`,
      path,
      stats,
    },
  }
}

function assertAddFogPalette(buffer, label) {
  const image = PNG.sync.read(buffer)
  let opaquePixels = 0
  let darkFogPixels = 0
  let mutedKnownPixels = 0
  let brightVisiblePixels = 0

  for (let y = 0; y < image.height; y += 2) {
    for (let x = 0; x < image.width; x += 2) {
      const offset = (image.width * y + x) << 2
      const red = image.data[offset]
      const green = image.data[offset + 1]
      const blue = image.data[offset + 2]
      const alpha = image.data[offset + 3]
      if (alpha < 90) continue
      opaquePixels += 1

      const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
      const maxChannel = Math.max(red, green, blue)
      const minChannel = Math.min(red, green, blue)
      const channelSpread = maxChannel - minChannel

      if (luminance < 54) {
        darkFogPixels += 1
      } else if (luminance >= 54 && luminance < 128 && channelSpread < 72) {
        mutedKnownPixels += 1
      } else if (luminance >= 150 && red >= 120 && green >= 120) {
        brightVisiblePixels += 1
      }
    }
  }

  assert.ok(opaquePixels > 500, `${label}: expected enough opaque canvas pixels.`)
  assert.ok(darkFogPixels > 120, `${label}: expected dark hidden fog pixels.`)
  assert.ok(mutedKnownPixels > 80, `${label}: expected muted discovered/stale terrain pixels.`)
  assert.ok(brightVisiblePixels > 80, `${label}: expected bright visible terrain pixels.`)

  return {
    opaquePixels,
    darkFogPixels,
    mutedKnownPixels,
    brightVisiblePixels,
  }
}

async function newQaPage(browser, viewport) {
  const page = await browser.newPage({ viewport })
  const consoleErrors = []

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text())
    }
  })
  page.on("pageerror", (error) => {
    consoleErrors.push(error.stack || error.message)
  })
  page.rendererQaConsoleErrors = consoleErrors

  return page
}

function assertNoConsoleErrors(page, label) {
  assert.equal(
    page.rendererQaConsoleErrors.length,
    0,
    `${label}: browser console errors\n${JSON.stringify(
      page.rendererQaConsoleErrors,
      null,
      2,
    )}`,
  )
}

const QA_TIMEOUT_SCALE = (() => {
  const parsed = Number.parseFloat(process.env.ADD_QA_TIMEOUT_SCALE ?? "1")
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
})()

const MIN_STATE_POLLS = 8

/**
 * Give the predicate a minimum number of looks however loaded the machine is.
 *
 * Each attempt serializes the whole renderer state, so the cost of one poll is
 * unbounded. Against a seven second wall-clock deadline that meant a busy
 * machine could spend the entire budget on a handful of serializations and then
 * report a timeout for a condition it had barely examined. The clock
 * is now checked after a fresh look rather than before it.
 */
async function waitForTextState(page, predicate, timeoutMs = 7000) {
  const budgetMs = Math.round(timeoutMs * QA_TIMEOUT_SCALE)
  const startedAt = Date.now()
  let latest
  let lastError
  let attempts = 0

  for (;;) {
    attempts += 1
    try {
      latest = await renderGameToText(page)
      if (predicate(latest)) return latest
    } catch (error) {
      lastError = error
    }
    if (page.isClosed()) break
    if (Date.now() - startedAt >= budgetMs && attempts >= MIN_STATE_POLLS) break
    await page.waitForTimeout(100)
  }

  assert.fail(
    `Timed out waiting for renderer QA state matching ${predicatePreview(
      predicate,
    )} after ${attempts} attempt(s) in ${Date.now() - startedAt}ms (budget ${budgetMs}ms).${
      lastError ? ` Last error: ${lastError.message}.` : ""
    } Latest state:\n${JSON.stringify(
      latest,
      null,
      2,
    )}`,
  )
}

function predicatePreview(predicate) {
  return predicate
    .toString()
    .replace(/\s+/g, " ")
    .slice(0, 260)
}

async function renderGameToText(page) {
  return page.evaluate(() => {
    if (typeof window.render_game_to_text !== "function") {
      throw new Error("Missing window.render_game_to_text.")
    }

    return JSON.parse(window.render_game_to_text())
  })
}

function roundTo(value, places) {
  const multiplier = 10 ** places
  return Math.round(value * multiplier) / multiplier
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
