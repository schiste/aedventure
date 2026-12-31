import { FRONTIER_WORLD } from "@aedventure/add-runtime-client"
import { pace } from "./preferences"
import { itinerary } from "./terrain/atlas-routing"
import { createEffect, createMemo, createSignal, For, Index, Show, on, onCleanup, lazy } from "solid-js"
import type {
  KitCommand,
  HorizonCommand,
  SimulationSnapshot,
  HorizonStep,
} from "@aedventure/add-runtime-client"
import { WAYMARKS } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { adjacent, axial, indexOf, nearest, range, xy, type Chart } from "./terrain/atlas-grid"
import { outline } from "./world-hex"
import "./design/expedition.css"

type Local = typeof import("./terrain/expedition-local")
const ActionPanel = lazy(async () => ({ default: (await import("./expedition-panel")).ExpeditionPanel }))
type Lens = { x: number; y: number; px: number }
type Footage = { w: number; h: number; x: number; y: number; width: number; height: number }
export type CrossingLeg = { source: number; end: number; local?: number[] }
type Params = {
  playing: () => boolean
  game: () => SimulationSnapshot
  fr: () => boolean
  pitch: number
  ready: () => boolean
  reveal: () => boolean
  camera: () => Lens
  frame: () => Footage
  pick: (lens: Lens) => void
  track: (x: number, y: number) => void
  busy: () => boolean
  leg: () => CrossingLeg | undefined
  fraction: () => number
  surface: () => void
  release: (i?: number) => void
  fold: () => void
  kit: (cmd: KitCommand) => void
  commit: (cmd: HorizonCommand, leg?: CrossingLeg, seconds?: number) => void
  depths: () => void
}
const lands = [
  ["Sea", "Mer"],
  ["Farmland", "Cultures"],
  ["Woodland", "Bois"],
  ["Town", "Bourg"],
  ["Uplands", "Hauteurs"],
  ["Marsh", "Marais"],
  ["Coast", "Littoral"],
  ["Vines", "Vignes"],
]
const bearings = [
  ["E", "SE", "SW", "W", "NW", "NE"],
  ["E", "SE", "SO", "O", "NO", "NE"],
]
export function useExpedition(p: Params) {
  const c = () => p.game().campaign!
  const t = (en: string, fr: string) => (p.fr() ? fr : en)
  const trail = () => c().horizon?.trail
  const outside = createMemo(() => !!trail()?.length)
  const at = createMemo(() => indexOf(p.game().heroMap.q, p.game().heroMap.r))
  const disk = new Map(p.game().hexes.map((h, i) => [indexOf(h.q, h.r), i]))
  const coverage = new Set(disk.keys())
  const offer = () => p.game().horizon
  const postal = createMemo(() => c().inventory.includes("item.postal_roll"))
  const paper = () => postal() || p.reveal()
  const edge = createMemo(() => outside() || !!offer()?.steps.length)
  const open = () => p.ready() && (edge() || paper())
  const [chart, setChart] = createSignal<Chart>()
  const [failed, fail] = createSignal(false)
  const [survey, setSurvey] = createSignal<Local>()
  const [noLocal, missing] = createSignal(false)
  const [target, select] = createSignal<number>()
  const [section, aim] = createSignal<number>()
  const showing = () => outside() || target() != null
  const district = () => offer()?.district
  // Only enter the district once. Panning or resizing its sheet must not
  // restart the loader and tear down an open address list.
  const zoomed = createMemo(() =>
    outside() && !c().horizon?.walk && p.camera().px >= 245 && !!district() && target() == null
  )
  const here = () => district()?.here ?? -1
  const selected = () => section() ?? here()
  // An Investigate job gives the street plan. Marker, title and inspector
  // all require evidence at the same district and section. Never use aim()
  // or an interpolated leg as evidence of arrival.
  const addresses = createMemo(() => {
    const known = new Map<number, string>()
    const d = district()
    const o = offer()
    if (!d || !o || o.at !== at()) return known
    const book = c().horizon
    const item = WAYMARKS.get(o.at)?.item
    const postmark = item === "item.bel_air_stamp"
    const clue = postmark ? 32 : d.sites[2]
    for (const [rank, n] of d.sites.entries()) {
      if (o.record.finds.includes(n)) known.set(n, t("Searched", "Fouillé"))
      else if (book?.addresses?.includes(o.at * 64 + n)) known.set(n, t("On foot", "À pied"))
      else if (n === d.here) known.set(n, t("Here", "Ici"))
      else if (n === clue && item && o.record.solved && c().inventory.includes(item))
        known.set(n, postmark ? t("Postmark", "Cachet postal") : t("Object", "Objet"))
      else if (rank === 0 && o.record.searched) known.set(n, t("Exploration", "Exploration"))
      else if (rank === 1 && book?.theory) known.set(n, t("Theory", "Théorie"))
      else if (n === d.sites.at(-1) && o.record.traveller)
        known.set(n, t("Road encounter", "Rencontre en route"))
      else if (p.reveal()) known.set(n, "Admin")
    }
    return known
  })
  const namesFor = (n: number) => {
    // Water landmarks have no walkable address. Exploring the district
    // identifies them for inspection without creating a searchable site.
    const o = offer()
    const offshore = o?.at === at() && (o?.district?.water[n] ?? 0) >= 50 && (o?.record.searched || p.reveal())
    return addresses().has(n) || offshore ? survey()?.localNames(at(), n) ?? [] : []
  }
  const walk = () => c().horizon?.walk
  const destination = createMemo(() => walk()?.path[walk()!.index])
  const wanted = createMemo(() => destination() ?? target() ?? at())
  const visited = createMemo(() => new Set(p.game().discoveredCells.map(({ q, r }) => indexOf(q, r))))
  const remembered = (i: number) => visited().has(i) || p.reveal() || i === at()
  const area = (i: number) => chart()?.grid[4 * i] ?? -1
  const terrain = (i: number) => lands[area(i)]?.[Number(p.fr())] ?? t("On the road", "Sur la route")
  // The regional index can guide travel to a waymark. Its raw geography
  // also contains fine-grained address names, owned by the district instead.
  const names = (i: number) =>
    WAYMARKS.has(i) || i === FRONTIER_WORLD.sites.approach ? [] : chart()?.names.get(i) ?? []
  const name = (i: number) => WAYMARKS.get(i)?.name ?? names(i)[0] ?? terrain(i)
  const direction = (i: number) =>
    bearings[Number(p.fr())][[0, 1, 2, 3, 4, 5].find((n) => adjacent(at(), n) === i) ?? -1] ?? ""
  const closedExit = createMemo(() => offer()?.steps.find(step => step.flooded)?.to)
  const marked = createMemo(() => c().horizon?.destination ?? undefined)
  const guiding = createMemo(() => outside() || !!offer()?.steps.length)
  const route = createMemo(() => {
    const map = chart(),
      goal = marked()
    if (!guiding() || !map || goal == null || !postal()) return []
    return itinerary(map.grid, at(), goal, coverage, closedExit())
  })
  const sketch = createMemo(() => {
    const map = chart(),
      goal = target()
    if (!guiding() || !map || goal == null || !postal() || !WAYMARKS.has(goal)) return []
    return itinerary(map.grid, at(), goal, coverage, closedExit())
  })
  const close = createMemo(() => p.camera().px >= 27)
  const ink = createMemo(() => {
    const path = sketch().length > 1 ? sketch() : route()
    if (path.length < 2) return ""
    if (!close()) return "M" + path.map((i) => xy(i, p.pitch).join(" ")).join(" L")
    const map = chart()
    if (!map) return ""
    // At walking scale, continue the real road behind the highlighted
    // step. The distant atlas uses its own schematic route.
    const start = path[1] === wanted() ? 1 : 0
    const points = [xy(path[start])]
    for (let i = start + 1; i < Math.min(path.length, 35); i++) {
      const trace = map.trace(path[i - 1], path[i])
      if (trace.length) points.push(...trace.slice(1))
      else points.push(xy(path[i]))
    }
    return points.length < 2 ? "" : "M" + points.map(([x, y]) => x * p.pitch + " " + y * p.pitch).join(" L")
  })
  const title = () => {
    const i = target() ?? at()
    if (i === at() && zoomed() && survey()) return namesFor(selected())[0] ?? name(i)
    if (remembered(i) || postal()) return name(i)
    if (disk.has(i)) return t("Back to Touraine", "Retour en Touraine")
    return direction(i) + " · " + t("In the mist", "Dans la brume")
  }
  const load = () => {
    fail(false)
    import("./terrain/expedition")
      .then((m) => m.loadChart())
      .then(setChart)
      .catch(() => fail(true))
  }
  let loading = 0
  const local = () => {
    const id = at()
    const seq = ++loading
    missing(false)
    setSurvey(undefined)
    import("./terrain/expedition-local")
      .then(async (m) => {
        const loadFor: (id: number) => Promise<void> = m.loadLocal
        await loadFor(id)
        if (seq === loading && at() === id) setSurvey(m)
      })
      .catch(() => {
        if (seq === loading) missing(true)
      })
  }
  createEffect(
    on(open, (yes) => {
      if (yes && !chart()) load()
    }),
  )
  createEffect(
    on([zoomed, at], ([yes]) => {
      if (yes) local()
    }),
  )
  const view = (id: number, px: number) => {
    const [x, y] = xy(id, p.pitch)
    p.pick({ x, y, px })
  }
  const stepSize = () => Math.max(58, Math.min(p.frame().width / 3.65, p.frame().height / 3, 170))
  const center = () => view(at(), stepSize())
  const clear = () => {
    select(undefined)
    aim(undefined)
  }
  const back = () => {
    if (target() != null) {
      clear()
      if (!outside()) p.release()
    } else if (zoomed()) {
      aim(undefined)
      center()
    } else p.release()
  }
  const detail = () => {
    clear()
    view(at(), Math.max(254, Math.min(540, p.frame().height * 0.79, p.frame().width * 0.87)))
  }
  const plan = () => {
    clear()
    p.fold()
    requestAnimationFrame(() => {
      const f = p.frame()
      p.pick({
        x: -24 * p.pitch,
        y: -14 * p.pitch,
        px: Math.max(0.92, Math.min(f.width / 244, Math.max(f.h * 0.56, f.height) / 154)),
      })
    })
  }
  const move = (step: HorizonStep) => {
    if (!step.allowed || p.busy()) return
    const source = at(),
      end = step.to
    // Pin the current view before changing panels, including at the survey boundary.
    p.pick(p.camera())
    p.commit({ step: { from: source, to: end, limit: step.limit } }, { source, end }, step.seconds)
  }
  const walkLocal = () => {
    const q = district()?.paths[selected()]
    if (!q || !q.allowed || !q.seconds) return
    p.surface()
    p.commit(
      { local: { at: at(), from: here(), to: selected(), limit: q.limit } },
      { source: at(), end: at(), local: q.path },
      q.seconds,
    )
  }
  const choose = (i: number, preview = true) => {
    if (!open() || p.busy() || i < 0) return false
    if (walk()) {
      p.surface()
      return true
    }
    if (!outside() && disk.has(i)) return false
    const quote = offer()?.steps.find((s) => s.to === i)
    if (
      i !== at() &&
      !quote &&
      !(outside() && range(i, at()) === 1) &&
      !(paper() && WAYMARKS.has(i)) &&
      !remembered(i)
    )
      return false
    p.surface()
    if (c().horizon?.encounter || c().horizon?.task || c().depths.run) return true
    aim(undefined)
    select(i === at() ? undefined : i)
    if (!preview && quote?.allowed && !quote.limit) move(quote)
    return true
  }
  const arrows = (faces: number[], preview: boolean) => {
    if (walk()) return true
    if (!open() || (!outside() && disk.has(adjacent(at(), faces[0])))) return false
    if (zoomed()) {
      const next = survey()?.adjacentLocal(selected(), faces[0])
      if (next != null) {
        aim(next)
        if (!preview && !district()?.paths[next]?.limit) walkLocal()
      }
      return true
    }
    const next = adjacent(at(), faces[0])
    return choose(next, preview) || outside()
  }
  const localSize = () => Math.round((p.camera().px * 2) / Math.sqrt(3) + 8)
  const hit = (x: number, y: number) => {
    if (!open()) return false
    if (walk()) {
      p.surface()
      return true
    }
    if (paper() && p.camera().px < 27) {
      let closest = -1,
        cost = Math.max(15, p.camera().px * 0.45) ** 2
      for (const id of WAYMARKS.keys()) {
        const [u, v] = xy(id)
        const d = ((x - u) * p.camera().px) ** 2 + ((y - v) * p.camera().px) ** 2
        if (d < cost) {
          closest = id
          cost = d
        }
      }
      if (closest > 0) return choose(closest)
    }
    if (zoomed() && survey()) {
      const [u, v] = xy(at())
      const s = localSize(),
        px = p.camera().px
      const i = survey()!.localAt(s / 2 + (x - u) * px, s / 2 + (y - v) * px, s)
      if (i != null) {
        p.surface()
        aim(i)
        return true
      }
    }
    return choose(nearest(x, y))
  }
  const enter = (initial: boolean) => {
    clear()
    if (outside()) {
      p.surface()
      if (initial) center()
    } else {
      const i = disk.get(at())
      if (i != null) p.release(i)
    }
    // Reduced motion and immediate returns have no intermediate frames.
    if (!initial) p.track(...xy(at(), p.pitch))
  }
  createEffect(
    on(at, (i, old) => {
      if (outside() || (old != null && !disk.has(old))) enter(old == null)
      else clear()
    }),
  )
  const focus = () => {
    clear()
    p.surface()
    center()
  }
  const [visible, show] = createSignal(!document.hidden)
  const visibility = () => show(!document.hidden)
  document.addEventListener("visibilitychange", visibility)
  onCleanup(() => document.removeEventListener("visibilitychange", visibility))
  const order = createMemo(
    () => {
      const w = walk()
      if (!w?.active || w.pause || !visible() || !p.playing() || p.busy() || !offer()) return
      const to = destination()
      if (to != null) return { from: at(), to, second: w.second, seconds: w.seconds }
    },
    undefined,
    { equals: (a, b) => a?.from === b?.from && a?.to === b?.to && a?.second === b?.second },
  )
  createEffect(
    on(order, (next) => {
      if (!next) return
      const timer = setTimeout(() => {
        if (!p.playing() || p.busy() || document.hidden) return
        const { from, to, second, seconds } = next
        p.pick(p.camera())
        clear()
        p.surface()
        p.commit({ itinerary: { arrive: { from, to, second } } }, { source: from, end: to }, seconds)
      }, pace() === 1 ? 270 : 500 * pace())
      onCleanup(() => clearTimeout(timer))
    }),
  )
  createEffect(
    on(
      () => walk()?.pause,
      (paused) => {
        if (paused) {
          p.surface()
          p.track(...xy(at(), p.pitch))
        }
      },
    ),
  )
  const Plate = () => {
    let page!: HTMLCanvasElement
    let width = 0,
      height = 0,
      originX = 0,
      originY = 0,
      lastAt = -1
    const sight = createMemo(() => c().vision.heroRadius)
    createEffect(() => {
      const a = chart()
      if (!a || !open()) return
      const { x, y, px } = p.camera(),
        f = p.frame()
      const v = {
        w: f.w,
        h: f.h,
        px,
        sx: f.x - (x * px) / p.pitch,
        sy: f.y - (y * px) / p.pitch,
        radius: sight(),
        at: at(),
        visited: visited(),
        disk: coverage,
        reveal: p.reveal(),
        paper: postal(),
      }
      // The map's ResizeObserver has already scheduled a frame. Match
      // the home sheet when a card shifts the origin or the hero lands.
      // Keep ordinary swipes coalesced to one draw per animation frame.
      let stale = false,
        token = 0
      const paint = () => {
        if (stale) return
        a.draw(page, v)
        width = v.w
        height = v.h
        originX = f.x
        originY = f.y
        lastAt = v.at
      }
      if (width !== v.w || height !== v.h || originX !== f.x || originY !== f.y || lastAt !== v.at)
        queueMicrotask(paint)
      else token = requestAnimationFrame(paint)
      onCleanup(() => {
        stale = true
        cancelAnimationFrame(token)
      })
    })
    return (
      <UI.Canvas
        ref={page}
        class="expedition-plate"
        data-atlas={chart() ? "ready" : "loading"}
        data-full-atlas={p.reveal()}
        hidden={!open()}
        aria-hidden="true"
      />
    )
  }
  const Detail = () => {
    let page!: HTMLCanvasElement
    const size = localSize
    const offset = () => {
      const [u, v] = xy(at(), p.pitch)
      const { x, y, px } = p.camera(),
        f = p.frame()
      return [
        f.x + ((u - x) * px) / p.pitch - size() / 2,
        f.y + ((v - y) * px) / p.pitch - size() / 2,
        size(),
      ] as const
    }
    createEffect(() => {
      const m = survey()
      if (!zoomed() || !m) return
      const scale = Math.min(2, window.devicePixelRatio)
      const w = Math.round(scale * size())
      if (page.width !== w || page.height !== w) page.width = page.height = w
      const ctx = page.getContext("2d")!
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.clearRect(0, 0, size(), size())
      const route = district()?.paths[selected()]?.path ?? []
      const leg = p.leg()?.local
      m.paintLocal(ctx, at(), size(), here(), selected(), leg ?? route, leg ? p.fraction() : undefined, addresses())
    })
    return (
      <UI.Canvas
        ref={page}
        class="district-plate"
        style={geometry.district(...offset())}
        data-district={zoomed() ? at() : undefined}
        hidden={!zoomed() || !survey()}
        aria-hidden="true"
      />
    )
  }
  const follow = (destination: number | null) => {
    p.commit({ mark: { at: at(), destination } })
    clear()
    p.surface()
    center()
  }
  const bends = createMemo(() => {
    const a = at(),
      b = wanted(),
      path = chart()
    if (!path || a === b || range(a, b) !== 1) return
    const points = path.trace(a, b)
    if (points.length < 2) return
    let total = 0
    const lengths = points.map(([x, y], i) => {
      if (i) total += Math.hypot(x - points[i - 1][0], y - points[i - 1][1])
      return total
    })
    return {
      points,
      lengths,
      total,
      d: "M" + points.map(([x, y]) => x * p.pitch + " " + y * p.pitch).join(" L"),
    }
  })
  const line = () => {
    if (bends()) return bends()!.d
    const [x, y] = xy(at(), p.pitch),
      [u, v] = xy(wanted(), p.pitch)
    return (
      "M" +
      x +
      " " +
      y +
      " Q" +
      ((x + u) * 0.5 + (y - v) * 0.095) +
      " " +
      ((y + v) * 0.5 + (u - x) * 0.095) +
      " " +
      u +
      " " +
      v
    )
  }
  const position = () => {
    const leg = p.leg()
    const [x, y] = xy(leg?.source ?? at(), p.pitch)
    const w = walk()
    const [u, v] = xy(leg?.end ?? destination() ?? at(), p.pitch)
    const f = (w?.second ? 0.5 : 0) + (leg ? p.fraction() * (w?.seconds === 30 ? 0.5 : 1) : 0),
      k = f * (1 - f) * 0.19
    const path = bends()
    if (path && ((leg && !leg.local && leg.end === wanted() && leg.source === at()) || (!leg && w?.second))) {
      const distance = f * path.total
      const n = Math.max(
        1,
        path.lengths.findIndex((len) => len >= distance),
      )
      const [a, b] = path.points[n - 1],
        [r, s] = path.points[n]
      const z = (distance - path.lengths[n - 1]) / Math.max(1e-10, path.lengths[n] - path.lengths[n - 1])
      return [(a + z * (r - a)) * p.pitch, (b + z * (s - b)) * p.pitch + Math.sin(4 * f * Math.PI) * 0.17]
    }
    return [x + (u - x) * f + (y - v) * k, y + (v - y) * f + (u - x) * k + Math.sin(4 * f * Math.PI) * 0.21]
  }
  createEffect(() => {
    const leg = p.leg()
    if (!leg || leg.local || leg.source !== at()) return
    const [x, y] = position()
    p.track(x, y)
  })
  const Overlay = () => (
    <Show when={open() && !zoomed()}>
      <UI.Layer class="outer-survey">
        <Show when={ink()}>
          <UI.Path class="planned-way" d={ink()} />
          <UI.Path class="planned-ink" d={ink()} />
        </Show>
        <Show when={p.camera().px >= 27}>
          <Index each={offer()?.steps ?? []}>
            {(step) => (
              <UI.Path
                data-outer={step().to}
                d={outline(p.pitch)}
                transform={"translate(" + xy(step().to, p.pitch).join(" ") + ")"}
                classList={{ "horizon-risk": step().limit || step().flooded }}
              />
            )}
          </Index>
          <Show when={(target() != null || walk()) && range(at(), wanted()) === 1}>
            <UI.Path class="outer-route" d={line()} />
            <UI.Path class="outer-steps" d={line()} />
            <UI.Path
              class="outer-goal"
              d={outline(p.pitch)}
              transform={"translate(" + xy(wanted(), p.pitch).join(" ") + ")"}
            />
          </Show>
          <Show when={outside()}>
            <UI.Path
              class="outer-place"
              d={outline(p.pitch)}
              transform={"translate(" + xy(at(), p.pitch).join(" ") + ")"}
            />
          </Show>
        </Show>
        <Show when={p.camera().px >= 27 && (at() === FRONTIER_WORLD.sites.approach || at() === FRONTIER_WORLD.sites.keeper) && c().horizon?.frontier?.colony}>
          {colony => <UI.Layer
            data-census={at()}
            transform={"translate(" + xy(at(), p.pitch).join(" ") + ") scale(" + p.pitch + ")"}
            aria-label={t("Last census", "Dernier recensement") + " · " + colony().animals[at() === FRONTIER_WORLD.sites.approach ? 0 : 1]}
          >
            <Index each={Array.from({ length: colony().animals[at() === FRONTIER_WORLD.sites.approach ? 0 : 1] })}>
              {(_, i) => <UI.Path
                transform={"translate(" + (-0.25 + i * 0.075) + " 0.26)"}
                d="M0 0l0.022 -0.07m0.018 0.076l0.022 -0.07"
                fill="none" stroke="var(--tone-clay)" stroke-width="0.023" stroke-linecap="round"
              />}
            </Index>
          </UI.Layer>}
        </Show>
        <Show when={outside() || p.leg()}>
          <UI.Stamp
            href="#field-walker"
            data-atlas-hero={at()}
            class="hiker"
            style={geometry.stride(
              p.leg() ? 13 * (1 - Math.cos(p.fraction() * Math.PI * 4)) + "deg" : "0deg",
            )}
            transform={
              "translate(" + position().join(" ") + ") scale(" + Math.min(1, 63 / p.camera().px) + ")"
            }
          />
        </Show>
      </UI.Layer>
    </Show>
  )
  const Panel = () => (
    <ActionPanel
      game={p.game()}
      title={name(at())}
      names={names(at())}
      area={area(at())}
      fr={p.fr()}
      target={target()}
      district={zoomed()}
      openDistrict={detail}
      selected={selected()}
      aim={aim}
      addresses={addresses()}
      namesFor={namesFor}
      loading={zoomed() && !survey()}
      error={failed() || noLocal()}
      retry={() => {
        if (failed()) load()
        if (noLocal()) local()
      }}
      local={walkLocal}
      back={back}
      kit={p.kit}
      send={p.commit}
      choose={choose}
      bearing={direction}
      move={move}
      targetName={title}
      marked={marked()}
      route={route()}
      sketch={sketch()}
      mark={follow}
      plan={plan}
      depths={p.depths}
    />
  )
  return {
    marked,
    route,
    open,
    outside,
    at,
    showing,
    edge,
    choose,
    arrows,
    plan,
    center,
    focus,
    paper,
    postal,
    hit,
    clear,
    back,
    title,
    Plate,
    Detail,
    Overlay,
    Panel,
  }
}
