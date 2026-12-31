import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"

import { defineConfig } from "vite"
import solid from "vite-plugin-solid"
import { createRequire } from "node:module"

import { compactTouraine } from "./dev/compact-touraine.mjs"
import { traceSink } from "./dev/trace-sink.mjs"

const design = createRequire(import.meta.url)("../../scripts/campaign-design-check.cjs")
const root = fileURLToPath(new URL("../..", import.meta.url))
const packageSource = (packagePath) =>
  fileURLToPath(new URL(`../../packages/${packagePath}/src`, import.meta.url))

// Resolved once at config load (dev-server start / build) for the trace session header.
let gitSha = "unknown"
try {
  gitSha = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root }).toString().trim()
} catch {
  // not a git checkout, or git unavailable — leave "unknown"
}

export default defineConfig({
  base: "/app/",
  // `solid()` compiles JSX to Solid's direct-DOM output. It only touches .jsx
  // and .tsx, so the existing `solid-js/html` templates are unaffected and the
  // two can coexist while components move across one at a time.
  plugins: [design.designSystem(), compactTouraine(), solid({ include: /\.[jt]sx$/ }), traceSink()],
  define: {
    __ADD_GIT_SHA__: JSON.stringify(gitSha),
  },
  resolve: {
    alias: {
      "@aedventure/add-runtime-client": packageSource("add-runtime-client"),
      "@aedventure/add-protocol": packageSource("add-protocol"),
      "@aedventure/add-content": packageSource("add-content"),
      "@aedventure/add-presentation": packageSource("add-presentation"),
      "@aedventure/add-ui": packageSource("add-ui"),
      "@aedventure/game-animation": packageSource("game-animation"),
      "@aedventure/game-content": packageSource("game-content"),
      "@aedventure/game-assets": packageSource("game-assets"),
      "@aedventure/game-dungeon": packageSource("game-dungeon"),
      "@aedventure/game-renderer-phaser": packageSource("game-renderer-phaser"),
      "@aedventure/game-topology": packageSource("game-topology"),
      "@aedventure/game-visibility": packageSource("game-visibility"),
      "@aedventure/game-world": packageSource("game-world"),
    },
  },
  worker: {plugins: () => [compactTouraine()]},
  build: {
    outDir: "dist-app",
    emptyOutDir: true,
    // WebKit can reuse a failed modulepreload through a reload. Let import()
    // fetch a campaign destination once its styles are ready, so a save and
    // reload actually retries the failed request. Keep CSS. Even a failed
    // nested dependency (such as town-art) can poison the next document.
    modulePreload: {
      resolveDependencies(filename, deps) {
        if (!/^assets\/(town|region|depths|reels)-[\w-]+\.js$/.test(filename)) return deps
        return deps.filter((file) => !file.endsWith(".js"))
      },
    },
    rollupOptions: {
      // These three public entry points only export values and types. Follow
      // the actual imports so the road doesn't eagerly evaluate the classic
      // presentation, other areas or recordings. Leave startup modules alone.
      treeshake: {
        moduleSideEffects: (id) =>
          !/\/packages\/(add-presentation|add-content|add-runtime-client)\/src\/index\.ts$/.test(id),
      },
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined
          if (id.includes("phaser")) return "vendor-phaser"
          if (id.includes("solid-js")) return "vendor-solid"
          if (id.includes("@aedventure")) return "vendor-add"
          return "vendor"
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5176,
    fs: {
      allow: [root],
    },
  },
})
