"use strict"

const assert = require("node:assert/strict")
const { measure, partition, packFor } = require("./add-rpg-packs.cjs")
const { size } = require("../performance/add-budgets.json")

function asset(category, bytes, gzip_bytes = bytes) {
  return { path: "fixture", source: "dist", category, bytes, gzip_bytes }
}
const js = asset("javascript", size.browserJsBytes.max, size.browserJsGzipBytes.max)
const wasm = asset("wasm", size.wasmBytes.max, size.wasmGzipBytes.max)
assert.equal(measure("exact", [js, wasm], true).status, "passed")
assert.equal(measure("no engine", [js], true).status, "failed")
assert.equal(measure("art", [], false).status, "failed")
assert.equal(measure("JS overflow", [js, asset("javascript", 1, 0)], false).status, "failed")
assert.equal(measure("WASM overflow", [wasm, asset("wasm", 1)], true).status, "failed")
assert.equal(measure("audio", [asset("audio", size.audioBytes.max + 1)], false).status, "failed")
const art = asset("other", size.totalNonAudioAssetGzipBytes.max)
assert.equal(measure("art", [art], false).status, "passed")
assert.equal(measure("both at startup", [art, wasm], true).status, "failed")
assert.equal(packFor("assets/campaign-policy-SF1bKbg0.js"), "campaign")
assert.equal(packFor("assets/conditions-jUKFsEn-.js"), "campaign")
assert.equal(packFor("assets/hearings-TP0-co7x.js"), "settlement")
assert.equal(packFor("assets/play-C_YFw2-x.wasm"), "play")
assert.equal(packFor("assets/opening-yN7cVm49.wasm"), "opening")
assert.equal(packFor("expedition/districts/123.geo.gz"), "districts")
assert.equal(packFor("assets/vendor-phaser-CTbIuaw5.js"), "renderer")
assert.throws(() => packFor("assets/out-of-band.map"), /exactly one/)
assert.throws(() => partition([{ ...js, source: "generated" }]), /compiled runtime/)
assert(partition([]).every((p) => p.status === "failed"))
console.log("ADD pack and combined startup budget checks: OK")
