const test = require("node:test")
const assert = require("node:assert/strict")
const { check } = require("./campaign-design-check.cjs")

const imports = 'import * as UI from "./design/elements"\nimport * as geometry from "./design/geometry"\n'
function violations(code = "", css = "") {
  return check(
    new Map([
      ["design/tokens.css", ":root { --space-2: 8px; --tone-ink:#102427; }"],
      ["design/panel.css", ".page { color:var(--tone-ink); padding:var(--space-2); }" + css],
      ["feature.tsx", imports + code],
    ]),
  )
}

test("shared primitives, classes, geometry and safe areas pass", () => {
  assert.deepEqual(
    violations(
      '<UI.Button class="page" style={geometry.progress(value,total)} />',
      ".page{padding-bottom:max(var(--space-2), env(safe-area-inset-bottom))}",
    ),
    [],
  )
})

for (const [name, code] of Object.entries({
  escapeImport: 'import Hidden from "../outside"',
  dynamicCss: 'import("./rogue.css")',
  alias: 'import {Dynamic as Sneak} from "solid-js/web"',
  bracket: 'el["style"].padding = "7px"',
  native: "<button />",
  vector: "<svg><path/></svg>",
  markup: "node.innerHTML = source",
  creation: 'document.createElement("button")',
  css: 'import "./other.css"',
  style: '<UI.Group style={{padding:"5px"}} />',
  directive: '<UI.Group style:color="blue"/>',
  dynamic: '<Dynamic component="button"/>',
  class: '<UI.Group class="unlisted"/>',
  classList: "<UI.Group classList={{surprise:on}}/>",
  spread: "<UI.Button {...props} />",
  mutation: 'node.style.margin = "1px"',
})) {
  test("reject " + name, () => assert.ok(violations(code).length))
}
for (const rule of [
  "padding:1px",
  "margin-left:-2rem",
  "gap:7%",
  "row-gap:1vw",
  "margin:var(--space-888)",
  "padding:var(--tone-ink)",
  "font-size:13px",
  "border-radius:1px",
  "background:#345",
  "color:red",
  "--space-2:0",
]) {
  test("reject " + rule, () => assert.ok(violations("", ".rogue{" + rule + "}").length))
}
test("a new CSS file is rejected even when it is never imported", () => {
  assert.ok(check(new Map([["pages/ad-hoc.css", ".page{}"]])).length)
})
