// The game has one rendering boundary. Check the source, not a snapshot of a
// few states. Run from Vite in both serve/build and in the repository gate.
const fs = require("node:fs")
const path = require("node:path")
const ts = require("typescript")
const postcss = require("postcss")

const root = path.resolve(__dirname, "../apps/add-rpg/src/browser/campaign")
const relative = (name, specifier) =>
  path.posix.normalize(path.posix.join(path.posix.dirname(name), specifier))
const spacing = /^(?:(?:row-|column-)?gap|(?:scroll-)?(?:padding|margin)(?:-.+)?)$/
const alternateSheet = /\.(?:scss|sass|less|styl|pcss|css)(?:$|[?#])/i

function check(files) {
  const issues = []
  // Semantic state selectors used by the map renderer and browser tests.
  // Some intentionally have no visual treatment until a later interaction.
  const classes = new Set([
    "chosen",
    "target",
    "charted",
    "reachable",
    "shadow",
    "inactive",
    "local-trail",
    "crossing",
    "is-auto",
    "depths-block",
    "rg-orders",
    "rg-locked",
    "tw-worker",
  ])
  const tokens = new Set()
  const sheets = new Map()
  for (const [file, source] of files) {
    if (!alternateSheet.test(file)) continue
    if (!/^design\/[\w-]+\.css$/.test(file)) {
      issues.push(file + ": styles belong in campaign/design")
      continue
    }
    const sheet = postcss.parse(source, { from: file })
    sheets.set(file, sheet)
    sheet.walkRules((rule) => {
      for (const match of rule.selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)) classes.add(match[1])
    })
    if (file === "design/tokens.css") sheet.walkDecls((d) => tokens.add(d.prop))
  }
  for (const [file, sheet] of sheets) {
    const fail = (node, why) => issues.push(file + ":" + node.source.start.line + " " + why)
    sheet.walkAtRules("import", (rule) => {
      if (
        !/^["']\.\/[\w-]+\.css["']$/.test(rule.params) ||
        !sheets.has(relative(file, rule.params.slice(1, -1)))
      )
        fail(rule, "only shared style imports")
    })
    sheet.walkDecls((d) => {
      if (file === "design/tokens.css") {
        if (!d.prop.startsWith("--")) fail(d, "only token definitions")
        return
      }
      const value = d.value
      if (
        /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab|hwb|color)\(|(?<![-\w])(?:red|blue|white|black|green|gray|orange|purple|yellow|pink)\b/i.test(
          value,
        )
      )
        fail(d, "use the shared palette")
      if (/^(?:--tone-|--type-|--space-|--target$)/.test(d.prop)) fail(d, "token override outside tokens.css")
      for (const [, token] of value.matchAll(/var\((--(?:tone-|type-|space-|corner)[\w-]*)/g))
        if (!tokens.has(token)) fail(d, "unknown token " + token)
      // Allow a fluid interpolation between two approved endpoints, plus
      // native device safe-area insets. A standalone one-off length fails.
      const fixed = value.replace(
        /clamp\((var\([^)]+\)),\s*[\d.]+(?:vw|vh|dvh|cqw),\s*(var\([^)]+\))\)/g,
        "$1 $2",
      )
      if (spacing.test(d.prop) || d.prop === "--gutter") {
        if (/\d(?:[a-z]+|%)/i.test(fixed.replace(/var\(--[\w-]+\)/g, "")))
          fail(d, "use spacing tokens for " + d.prop)
        for (const [, token] of value.matchAll(/var\((--[\w-]+)/g)) {
          if (
            !(
              tokens.has(token) &&
              /^--(?:menu-inset|paper-inset|depths-inset|map-|cover-clearance|space-|half|target|edge|tight|inset|hair|gutter-ui)/.test(
                token,
              )
            ) &&
            token !== "--gutter"
          )
            fail(d, "unregistered spacing " + token)
        }
      }
      if (/^(?:font(?:-size)?|border-radius)$/.test(d.prop) && /\d(?:px|rem|em|pt)\b/.test(fixed))
        fail(d, "use shared type and corner tokens")
    })
  }
  for (const [file, source] of files) {
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
    const primitives = file === "design/elements.tsx"
    const geometry = file === "design/geometry.ts"
    const fail = (node, why) =>
      issues.push(file + ":" + (ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1) + " " + why)
    const nameOf = (key) => (ts.isIdentifier(key) || ts.isStringLiteral(key) ? key.text : "")
    const useClass = (node, value) => {
      for (const cls of value.split(/\s+/))
        if (cls && !classes.has(cls)) fail(node, "unknown design class " + cls)
    }
    const modules = new Set()
    // A view imported from a sibling application would otherwise escape review.
    function checkImport(node, name) {
      const local = relative(file, name)
      if (alternateSheet.test(name) && !sheets.has(local))
        fail(node, "only shared design styles may be imported")
      if (name.startsWith(".")) {
        if (local.startsWith("../") && local !== "../settings/settings-state")
          fail(node, "external view outside the shared design boundary")
      } else if (!["solid-js", "solid-js/web", "@aedventure/add-runtime-client"].includes(name))
        fail(node, "unregistered module in the campaign")
    }
    function visit(node) {
      if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === "require"))
      ) {
        const spec = node.arguments[0]
        if (!spec || !ts.isStringLiteral(spec)) fail(node, "use a literal module path")
        else checkImport(node, spec.text)
      }
      if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier))
        checkImport(node, node.moduleSpecifier.text)
      if (ts.isImportDeclaration(node)) {
        const name = node.moduleSpecifier.text
        const local = relative(file, name)
        checkImport(node, name)
        const ns = node.importClause?.namedBindings
        if (ns && ts.isNamedImports(ns)) {
          if (local === "design/elements") fail(node, "use the UI namespace import")
          if (
            ns.elements.some((el) =>
              ["Dynamic", "insert", "template", "spread", "setAttribute", "createElement"].includes(
                (el.propertyName ?? el.name).text,
              ),
            )
          )
            fail(node, "use a shared component for rendering")
        }
        if (ns && ts.isNamespaceImport(ns)) {
          const id = ns.name.text
          if (
            (id === "UI" && local === "design/elements") ||
            (id === "geometry" && local === "design/geometry")
          )
            modules.add(id)
        }
      }
      if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
        const tag = node.tagName.getText(ast)
        if (!primitives && /^[a-z]/.test(tag))
          fail(node, "use a shared UI component instead of <" + tag + ">")
        if (tag.startsWith("UI.") && !modules.has("UI")) fail(node, "import UI from design/elements")
        if (tag === "Dynamic" || tag.endsWith(".Dynamic"))
          fail(node, "dynamic element creation is not supported")
        for (const a of node.attributes.properties) {
          if (ts.isJsxSpreadAttribute(a)) {
            if (!primitives && tag.startsWith("UI.")) fail(a, "do not spread unknown props onto a primitive")
            continue
          }
          const key = a.name.getText(ast)
          const value = a.initializer
          const expr = value && ts.isJsxExpression(value) ? value.expression : undefined
          if (key === "class") {
            if (!value || !ts.isStringLiteral(value)) fail(a, "use a registered class or classList")
            else useClass(a, value.text)
          }
          if (key === "classList") {
            if (!expr || !ts.isObjectLiteralExpression(expr)) fail(a, "use a literal classList")
            else
              for (const entry of expr.properties) {
                const k = entry.name && nameOf(entry.name)
                if (!k) fail(entry, "computed classes are not allowed")
                else useClass(entry, k)
              }
          }
          if (
            key === "style" &&
            !(
              expr &&
              ts.isCallExpression(expr) &&
              /^geometry\.\w+$/.test(expr.expression.getText(ast)) &&
              modules.has("geometry")
            )
          )
            fail(a, "use shared geometry bindings instead of inline styles")
          if (/^(?:style:|class:|attr:style|className|innerHTML)/.test(key))
            fail(a, "unsupported styling escape")
        }
      }
      if (
        !geometry &&
        ts.isPropertyAccessExpression(node) &&
        /^(?:createElement|createElementNS|style|className|classList|innerHTML|outerHTML|insertAdjacentHTML|insertRule|setAttribute|setAttributeNS|adoptedStyleSheets)$/.test(
          node.name.text,
        )
      )
        fail(node, "DOM styling and creation belong in the design library")
      if (
        !geometry &&
        ts.isElementAccessExpression(node) &&
        ts.isStringLiteral(node.argumentExpression) &&
        [
          "innerHTML",
          "outerHTML",
          "style",
          "className",
          "classList",
          "createElement",
          "insertAdjacentHTML",
          "setAttribute",
        ].includes(node.argumentExpression.text)
      )
        fail(node, "DOM changes belong in the design library")
      if (ts.isTaggedTemplateExpression(node) && /^(?:html|css|styled)\b/.test(node.tag.getText(ast)))
        fail(node, "use the component library")
      ts.forEachChild(node, visit)
    }
    visit(ast)
  }
  return issues
}
function validate() {
  const files = new Map()
  for (const file of fs.readdirSync(root, { recursive: true })) {
    if (/\.[cm]?[jt]sx?$/.test(file) || alternateSheet.test(file))
      files.set(file.split(path.sep).join("/"), fs.readFileSync(path.join(root, file), "utf8"))
  }
  const issues = check(files)
  if (issues.length) throw Error("Campaign design check failed\n" + issues.join("\n"))
  return files.size
}

function designSystem() {
  return {
    name: "campaign-design-system",
    enforce: "pre",
    buildStart() {
      validate()
    },
    handleHotUpdate(ctx) {
      if (ctx.file.startsWith(root + path.sep)) validate()
    },
  }
}
module.exports = { check, validate, designSystem }
if (require.main === module) console.log("Campaign design checked across", validate(), "source files")
