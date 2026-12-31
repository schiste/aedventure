import {Icon} from "./glyph"
import { useExpedition, type CrossingLeg } from "./expedition"
import { axial, xy } from "./terrain/atlas-grid"
import type { HorizonCommand, KitCommand } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { crystalAwake } from "./resonance"
import { Traveller } from "./print/traveller"
import { ART } from "./art"
import { preferences } from "./preferences"
import {
  createEffect,
  createMemo,
  createSignal,
  Index,
  on,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js"
import {
  Discovery,
  Landmarks,
  LandmarkDefs,
  stopsAt,
  sitePin,
  surveyPlace,
  siteName,
  completed,
  siteAt,
  discoveryTitle,
} from "./terrain/discovery"
import type { CrossingController } from "./crossing"
import { ArrivalLight, takeImpression, type Passage } from "./terrain/arrival"
import { Itinerary, RefusedHex } from "./terrain/itinerary"
import { fieldDiary, FIELD_SOURCES, STUDIO_TRACE } from "@aedventure/add-runtime-client"
import { clues, sightPaths } from "./vision"
import { roadArcs, alongRoad } from "./terrain/roads"
import { arrowInput, type Bearing, type useJourney } from "./travel"
import { Settlement, Waterside } from "./terrain/settlements"
import { directStep, WalkPanel } from "./terrain/on-foot"
import { PlaceNames } from "./terrain/placenames"
import { fadeAt, localPitch, townPitch, wheelZoom, zoomStep } from "./terrain/zoom"
import { FineGround, sectionLayout, canExplore } from "./terrain/close-up"
import {
  REGION_HOLDERS,
  REGION_PLACES,
  TOURAINE,
  type FieldCommand,
  type FootCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"

import {
  center as hexCenter,
  corners as hexCorners,
  directions,
  outline,
  HEX_KM,
  WORLD_RADIUS,
} from "./world-hex"
import { bends } from "./terrain/road"
import { Trail } from "./terrain/trail"
import { paintPlan } from "./terrain/variants"
import { fieldSpan, pixelsPerStep, worldWidth, worldHeight } from "./terrain/landscape"
import { compose } from "./terrain/landscape-background"
import { readAtlas, areaOf, key, percent, osmCredit, type Atlas } from "./terrain/geography"
import { animate, surveyMarks } from "./terrain/weather"
import { knownAt, firstSource } from "./terrain/known"
import { GroundMap } from "./terrain/ground"
import "./design/field.css"
import "./design/compass.css"

// All terrain, hit targets, frontier edges, routes and the scale bar share
// one projection. The viewBox scales equally on both axes at every zoom.
const pitch = 20
const corners = hexCorners(pitch)
const hex = outline(pitch)
const price = (n: number) => Math.ceil(n * 10) / 10
const duration = (s: number) =>
  [s >= 60 ? Math.floor(s / 60) + " min" : "", s % 60 ? Math.ceil(s % 60) + " s" : ""]
    .filter(Boolean)
    .join(" ")
// All hit targets and changing state remain SVG. The small contour signs
// below also keep the game usable if an atlas cannot download.
function Signs() {
  return (
    <UI.Definitions>
      <UI.Pattern
        id="shadow-lines"
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(32)"
      >
        <UI.Rect width=".52" height="4" fill="#192d30" opacity=".54" />
      </UI.Pattern>
      <Traveller />
      <UI.Layer id="plain-signs" stroke="#262f31" stroke-width=".65" fill="#eee7c4">
        <UI.Path id="base_core" d="M-7 0L0 -6L7 0L5 0V5H-5V0Z" />
        <UI.Path id="survivor_cave" d="M-8 5L-5 -4L1 -6L6 -3L8 5H5Q0 -7 -5 5Z" />
        <UI.Path
          id="river_shallows"
          d="M-10 0Q-4 -5 0 0T10 0"
          fill="none"
          stroke="#418cab"
          stroke-width="3"
        />
        <UI.Path id="mountain_wall" d="M-8 4L-4 -3L-1 1L3 -6L8 4Z" />
        <UI.Path id="ridge_line" d="M-7 0L3 -4L7 -1L-5 4Z" />
        <UI.Path id="scrub_patch" d="M-7 2L-3 -4L1 2L4 -6L8 3Z" fill="#426c56" />
        <UI.Path id="plains_open" d="M-3 -2L-1 2M0 -3V2L3 -1" fill="none" />
      </UI.Layer>
    </UI.Definitions>
  )
}

export type FootTrip = { external?:CrossingLeg; path: number[]; seconds: number; local: boolean; from: number; start?: number }
export function FieldMap(p: {
  playing:boolean
  road: CrossingController
  travel: ReturnType<typeof useJourney<FootTrip>>
  game: SimulationSnapshot
  reveal: boolean
  fr: boolean
  selected: number
  onSelect: (index: number, readable: (i: number) => boolean) => void
  onSurvey: (index: number, readable: (i: number) => boolean) => void
  surveying: boolean
  narrative: boolean
  regional?: boolean
  focus: number
  compact: boolean
  onDismiss: () => void
  onKit:(command:KitCommand)=>void
  onHorizon: (command:HorizonCommand,ack?:()=>void)=>void
  depths:()=>void
  onFoot: (command: FootCommand, ack?: () => void) => void
  sheet: (
    survey: JSX.Element,
    walking: JSX.Element,
    findTitle: () => string | undefined,
    findLevel: () => "world" | "vault" | "local" | "atlas",
    clear: () => void,
  ) => JSX.Element
  send: (command: FieldCommand) => void
}) {
  // The runtime uses axial coordinates. Render cells from that grid instead
  // of inferring safety from the modern villages' latitudes.
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const crossing = p.road.active
  const inside = p.road.inside
  // The Hero must reach the Studio before a map overlay can show it.
  const reveal = () => !crossing() && p.reveal
  const { trip, busy, progress } = p.travel
  const c = () => p.game.campaign!
  const f = () => c().field
  const access = () => p.game.bresmeAccess!
  const awake = () => crystalAwake(p.game)
  const bubble = () => p.game.bubble
  const awaitingCrew = () => !p.game.roster.totalCrew
  const incoming = () => c().crewArrival > 0
  // The worker owns both the countdown and the path. Do not start a
  // browser animation that can run ahead during a pause or reload.
  const partyStep = () => Math.min(routeSteps(), (routeSteps() * c().crewArrival) / access().crewSeconds)
  const routeSteps = () => access().path.length - 1
  const cave = p.game.hexes.findIndex((h) => h.tileId === "tile.survivor_cave")
  const picked = createMemo(() => p.selected)
  const siteOf = (i: number) => c().region.sites.findIndex((s) => s.cell === i)
  const cell = () => p.game.hexes[picked()]
  const plan = () => p.game.fieldPlans?.[picked()]
  const wild = () => !!plan()?.exposed
  // The recruitment corridor is distinct from a discretionary scouting
  // trip. A protected scouting detour must never imply access for settlers.
  const [scoutCave, showScout] = createSignal(false)
  const onRoad = () => picked() === cave && !scoutCave() && !f().walk
  const following = () => p.surveying && !!f().walk
  const showRoad = () =>
    !crossing() &&
    !busy() &&
    f().position == null &&
    !p.regional &&
    ((!p.surveying && cell().distance === 0 && !f().walk) || onRoad())
  const trace = createMemo(() => {
    if (trip()) return trip()!.local ? [] : trip()!.path
    if (crossing()) return []
    if (following()) return f().walk!.path
    if (showRoad()) return access().path
    if (f().position != null) return p.game.footRoutes?.routes[picked()]?.path ?? []
    const site = c().region.sites[siteOf(picked())]
    return p.regional && site?.protected && site.path.length
      ? site.path
      : (p.game.footRoutes?.routes[picked()]?.path ?? plan()?.path ?? [])
  })
  const here = () => {
    const walk = f().walk
    return walk?.path[walk.cursor]
  }
  const first = (exposed: boolean) => {
    const plans = p.game.fieldPlans
    if (!plans) return -1
    let best = -1
    for (const [i, route] of plans.entries()) {
      if (!route || route.exposed !== exposed || f().finds.includes(i) || sight()[i] === "hidden") continue
      if (best < 0 || route.seconds < plans[best]!.seconds) best = i
    }
    return best
  }
  const relay = () => f().relays.includes(picked())
  const room = () => 1 + c().chronicle.coils
  const ready = () => p.game.roster.heroAssigned && ["home", "departure", "retreat"].includes(c().scene)
  // Topology never changes during an expedition. Recompute just the boundary
  // edges when coverage changes, including every hole in the Bubble.
  const hero = createMemo(() => {
    const { q, r } = p.game.heroMap
    if(c().horizon?.trail.length)return f().position??0
    return here() ?? p.game.hexes.findIndex((h) => h.q === q && h.r === r)
  })
  // Project only the leg being walked. The authoritative state and the
  // available actions stay at the departure until the worker replies.
  const leg = createMemo<Passage | undefined>(() => {
    const r = trip(),
      w = f().walk
    if (r && !r.local && r.path.length >= 2) {
      const t = progress() * (r.path.length - 1)
      const i = Math.min(Math.floor(t), r.path.length - 2)
      return { from: r.path[i], to: r.path[i + 1], fraction: t - i }
    }
    if (!r && w) {
      const next = w.cursor + (w.returning ? -1 : 1)
      if (w.path[next] != null)
        return {
          from: w.path[w.cursor],
          to: w.path[next],
          fraction: Math.min(1, w.progress / (w.forced ? 120 : 60)),
        }
    }
  })
  const eye = createMemo(() => (crossing() ? hero() : (leg()?.from ?? hero())))
  const notes = createMemo(() => (crossing() ? new Map<number, readonly [string, string]>() : clues(p.game)))
  const [ink, mark] = createSignal<number[]>([])
  createEffect(
    on(
      notes,
      (now, old) => {
        const learned = [...now.keys()].filter((i) => !old?.has(i))
        if (learned.length) mark(learned)
      },
      { defer: true },
    ),
  )
  createEffect(on(picked, () => mark([]), { defer: true }))
  const records = createMemo(() => {
    const chart = new Set([
      ...f().finds,
      ...f().relays,
      ...f().powered,
      ...(c().discovery?.done.map(([n]) => Math.floor(n / 64)) ?? []),
    ])
    for (const site of c().region.sites) if (site.charted && site.cell != null) chart.add(site.cell)
    return chart
  })
  const discovered = createMemo(() => new Set(p.game.discoveredCells.map((m) => m.q + "," + m.r)))
  const sightFrom = (origin: number) => {
    const { heroRadius, studioRadius } = c().vision
    const h = c().horizon?.trail.length ? p.game.heroMap : p.game.hexes[origin]
    return p.game.hexes.map(({ q, r, distance }, i) => {
      const d = h ? Math.max(Math.abs(h.q - q), Math.abs(h.r - r), Math.abs(h.q + h.r - q - r)) : Infinity
      if (inside()) return i === origin ? "clear" : "hidden"
      if (reveal() || d <= heroRadius || (studioRadius != null && distance <= studioRadius)) return "clear"
      if (discovered().has(q + "," + r)) return "memory"
      if (!crossing() && (notes().has(i) || records().has(i))) return "charted"
      return d === heroRadius + 1 ? "near" : "hidden"
    })
  }
  // On a multi-leg order only the paint follows intermediate waypoints.
  // Place names, local details and interaction stay on confirmed ground.
  const sight = createMemo(() => sightFrom(hero()))
  const terrainSight = createMemo(() => (eye() === hero() ? sight() : sightFrom(eye())))
  const readable = (i: number) => ["clear", "memory", "charted"].includes(sight()[i])
  const selectedSite = createMemo(() => (readable(picked()) ? siteOf(picked()) : -1))
  const land = paintPlan(p.game.hexes)
  let painting!: HTMLCanvasElement
  let impression!: HTMLCanvasElement
  const softPitch = 22
  let weather!: HTMLCanvasElement
  const [atlas, setAtlas] = createSignal<Atlas>()
  const sections = createMemo(() => {
    const a = atlas()
    return a && sectionLayout(a)
  })
  const subOffset = (i: number): [number, number] => sections()?.offsets[i] ?? [0, 0]
  const [detail, openDetail] = createSignal(false)
  const surveyData = () =>
    readable(picked()) ? atlas()?.terrain[key(land[picked()].q, land[picked()].r)] : undefined
  const parentByCoord = new Map(land.map(({ q, r }, i) => [key(q, r), i]))
  const known = (i: number, n: number) => reveal() || knownAt(c().discovery, i, n)
  const knownPlace = (q: number, r: number, n: number) => {
    const parent = parentByCoord.get(key(q, r))
    if (parent == null) return false
    return known(parent, stopsAt(q, r)[0]?.[2] === 46 ? 46 : n)
  }
  const supports = (i: number) => !crossing() && readable(i) && canExplore(atlas(), land[i], siteOf(i))
  const detailed = createMemo(() => supports(picked()))
  const [section, selectSection] = createSignal<{ parent: number; index: number }>()
  const localIndex = () => (zoomed() && section()?.parent === picked() ? section()?.index : undefined)
  const hearths = createMemo(() =>
    c().region.sites.flatMap(({ cell, holder }) => {
      if (cell === null || holder === "free" || (holder === "studio" && !p.game.base.studioRestored))
        return []
      const [x, y] = hexCenter(land[cell].q, land[cell].r)
      return [[x - 0.075, y - 0.16] as [number, number]]
    }),
  )
  createEffect(() => {
    const a = atlas()
    if (!a) return
    const air = animate(weather, {
      marks: surveyMarks(a, land),
      view() {
        const { x, y, px } = camera()
        return { x: frame().x - (x * px) / pitch, y: frame().y - (y * px) / pitch, px }
      },
      hearths,
    })
    createEffect(() => air.pause(detail()))
    onCleanup(() => air.dispose())
  })
  const unitCenter = (i: number): Point => hexCenter(land[i].q, land[i].r)
  const [painted, finishPainting] = createSignal(false)
  let studioApproach: HTMLCanvasElement | undefined
  const [unpainted, fallback] = createSignal(false)
  const cells = p.game.hexes.map(({ q, r, tileId, distance }, i) => ({
    xy: hexCenter(q, r, pitch),
    kind: tileId.split(".").at(-1)!,
    distance,
    variant: land[i].variant,
    neighbours: directions.map(([dq, dr]) => p.game.hexes.findIndex((h) => h.q === q + dq && h.r === r + dr)),
  }))
  const home = cells.findIndex((h) => !h.distance)

  const place = (i: number) => {
    if (!readable(i)) return text("Mist", "Brume")
    const h = cells[i]
    if (h.kind === "base_core") return "Studio Echo"
    if (h.kind === "survivor_cave") return "Bresme"
    if (h.kind === "ridge_line") return text("Ridge", "Crête")
    if (h.kind === "river_shallows") return text("Bresme ford", "Gué de la Bresme")
    if (h.kind === "scrub_patch") return text("Gâtine thicket", "Fourré de Gâtine")
    if (h.kind === "mountain_wall") return text("Limestone cliff", "Falaise calcaire")
    if (h.kind !== "plains_open") return h.kind.replaceAll("_", " ")
    // Local details distinguish fields in the sketch. They all keep the
    // plains rule for movement, shelter and acoustic costs in the simulation.
    return [
      text("Lone oak", "Chêne solitaire"),
      text("Poppy wall", "Mur aux coquelicots"),
      text("Stubble field", "Chaumes"),
      text("Wildflower meadow", "Prairie fleurie"),
      text("Poplars", "Peupliers"),
      text("Bracken", "Fougères"),
      text("Old orchard", "Ancien verger"),
      text("Rose fence", "Clôture aux roses"),
      text("Chalk path", "Chemin de craie"),
      text("Vineyard", "Vignoble"),
      text("Hedgerow", "Haie vive"),
      text("Ruined wall", "Mur en ruine"),
    ][h.variant]
  }
  let grid!: SVGSVGElement
  // Distances are fixed in the world. The camera only changes how many
  // screen pixels represent one pitch, and where the free viewport lies.
  const [size, resize] = createSignal({ w: window.innerWidth, h: window.innerHeight })
  const [cutout, measure] = createSignal<{
    width: number
    upper: number
    lower: number
    tools: DOMRect
    gap: number
  }>()
  const [ruler, placeRuler] = createSignal<DOMRect>()
  const frame = createMemo(() => {
    const { w, h } = size()
    const box = cutout()
    const upper = box?.upper ?? 64
    let width = box?.width ?? w
    let lower = box?.lower ?? h * 0.66
    // On a very short road view the stops fit to the left of the tools.
    // In portrait, give them the full width above the controls instead.
    if (box && box.tools.top < lower) {
      const shown = inside() ? p.road.threshold() : 1
      const left = box.tools.left - box.gap
      if ((crossing() || lower - upper < 140) && lower - upper < 195 && left > (lower - upper) * 1.35)
        width += (left - width) * shown
      else lower += (box.tools.top - box.gap - lower) * shown
    }
    const height = Math.max(32, lower - upper)
    return {
      w,
      h,
      width,
      height,
      x: width / 2,
      y: upper + height / 2,
      near: Math.min(width / 6.7, Math.max(45, height / 5.05), Math.max(98, width / 11)),
      far: Math.min(width / 13.65, height / 12.35),
    }
  })
  type Camera = { x: number; y: number; px: number }
  const [pan, setPan] = createSignal<Camera>()
  const [overview, setOverview] = createSignal(false)
  const focus = (i: number, px = frame().near) => {
    const [x, y] = cells[i].xy
    setOverview(false)
    setPan({ x, y, px })
  }
  const reset = () => {
    setPan(undefined)
    setOverview(false)
  }
  const listeningHere = createMemo(() => c().recorder?.pending?.at)
  // The recorder can replace a tall survey or a folded ribbon in the
  // same turn. Frame the find in the new space once, preserving zoom.
  createEffect(on(listeningHere, (i) => {
    if (i != null && cells[i]) focus(i, pan()?.px ?? Math.min(140, frame().near))
  }))
  const [firstLight, setFirstLight] = createSignal(false)
  let arrivalTimer: number | undefined
  createEffect(
    on(
      crossing,
      (active, was) => {
        if (!was || active) return
        reset()
        setFirstLight(true)
        arrivalTimer = window.setTimeout(() => setFirstLight(false), 2400)
      },
      { defer: true },
    ),
  )
  onCleanup(() => clearTimeout(arrivalTimer))
  const centerOf = (i: number) => cells[i].xy
  // Fit the whole inherited itinerary in the free map area. The sheet can
  // change height at each stop and when the player turns their phone.
  const journeyView = createMemo<Camera>(() => {
    if (!crossing()) return { x: 0, y: 0, px: frame().near }
    const { width, height } = frame()
    const points = p.road.plan().map(centerOf)
    const xs = points.map(([x]) => x),
      ys = points.map(([, y]) => y)
    const left = Math.min(...xs),
      right = Math.max(...xs)
    const top = Math.min(...ys),
      bottom = Math.max(...ys)
    const px = Math.min(
      190,
      width / ((right - left) / pitch + 1.65),
      height / ((bottom - top) / pitch + 1.95),
    )
    return { x: (left + right) / 2, y: (top + bottom) / 2, px }
  })
  const camera = createMemo<Camera>(() => {
    const { width, height, near, far } = frame()
    const step = Math.min(190, width / 3.5, height / 3.1)
    if (inside()) {
      const [x, y] = cells[cave].xy
      const close = Math.min(width * 0.92, height * 0.82)
      const dest = journeyView()
      const t = p.road.threshold()
      const px = close + (dest.px - close) * t
      // Interpolate on screen so Bresme stays in frame throughout the pullback.
      const k = (t * dest.px) / px
      return { x: x + (dest.x - x) * k, y: y + (dest.y - y) * k, px }
    }
    if (overview()) return { x: 0, y: 0, px: far }
    const moved = pan()
    if (moved) return moved
    if (crossing()) return journeyView()
    // When the invitation is the current objective, retain both ends of
    // the road after a reload. Sight stays exactly as the expedition left it.
    const invitation=c().scene==="reply" && f().position==null && !f().walk && p.game.roster.totalCrew===0
    if (!invitation && !reveal() && picked() === hero() && !p.regional && !incoming() && !following() && height > 125) {
      const [x, y] = cells[hero()].xy
      return { x, y, px: step }
    }
    const anchors = f().position == null && !f().walk && (picked() === home || picked() === cave)
    if (anchors && height >= 155) {
      // Frame both ends of the road, including a different supply path.
      // Keep space for labels above Bresme and below Studio Echo.
      const [x, y] = cells[home].xy
      const [bx, by] = cells[cave].xy
      const px = Math.min(near, height / 4.65)
      const edge = bx + pitch * 1.12 - (width * pitch) / (px * 2)
      return { x: Math.max(x, edge), y: (y + by) / 2, px }
    }
    const path = trace()
    if (path.length > 1 && height >= 155) {
      // A scout can travel around a cliff. Include every step, not just
      // the destination, so both the risk and the way home remain visible.
      const xs = path.map((i) => cells[i].xy[0])
      const ys = path.map((i) => cells[i].xy[1])
      const left = Math.min(...xs),
        right = Math.max(...xs)
      const top = Math.min(...ys),
        bottom = Math.max(...ys)
      const px = Math.min(
        near,
        width / ((right - left) / pitch + 2.4),
        height / ((bottom - top) / pitch + 2.2),
      )
      return { x: (left + right) / 2, y: (top + bottom) / 2, px }
    }
    const [x, y] = cells[(following() ? here() : undefined) ?? picked()].xy
    return { x, y, px: near }
  })
  const beyond=useExpedition({
    pitch,game:()=>p.game,fr:()=>p.fr,ready:awake,reveal:()=>reveal()&&!overview(),camera,frame,busy,
    playing:()=>p.playing, fraction:progress,leg:()=>trip()?.external,
    track,
    pick:(cam)=>{setOverview(false);setPan(cam)},
    surface:()=>{p.onSurvey(hero(), readable)},fold:p.onDismiss,
    release:i=>{if(i!=null){p.onSelect(i, readable)}else if(beyond.outside()) p.onDismiss();else p.onSelect(hero(), readable)},
    kit:p.onKit,
    commit:(cmd,external,seconds)=>{
      if(!external||!seconds){p.onHorizon(cmd);return}
      p.travel.start({from:hero(),path:[],local:false,external,seconds},seconds,(ack)=>{
        if ("itinerary" in cmd && (!p.playing||document.hidden)) {ack();return}
        p.onHorizon(cmd,ack)
      })
    },
    depths:p.depths,
  })
  const {Plate:SurveyPlate,Detail:SurveyDetail,Overlay:SurveyOverlay,Panel:SurveyPanel}=beyond
  const turnoff = cells.findIndex((_,i)=>p.game.hexes[i].q===2 && p.game.hexes[i].r===4)
  const zoomed = createMemo(() => !inside() && camera().px >= localPitch)
  const gridInk = createMemo(() => 0.6 + 0.4 * fadeAt(camera().px, localPitch, 50))
  const surveyInk = createMemo(() => fadeAt(camera().px, 315, 90))
  const localInfo = createMemo(() => {
    const i = localIndex(),
      a = atlas(),
      t = surveyData()
    if (i == null || !a || !t) return
    const sample = t.sections[i]
    if (!sample) return
    const mark = known(picked(), i) ? surveyPlace(a, cell().q, cell().r, i) : undefined
    const source = firstSource(c().discovery, picked(), i)
    const cover = [
      text("water", "d’eau"),
      text("woods", "de bois"),
      text("homes", "d’habitat"),
      text("vines", "de vignes"),
      text("fields", "de champs"),
    ]
    const sizes = sample.slice(3)
    const n = sizes.indexOf(Math.max(...sizes))
    const part = sizes[n] > 0 ? " · " + percent(sizes[n], sample[2], p.fr) + " " + cover[n] : ""
    const title = mark && siteName(siteAt(cell().q, cell().r, i), a, p.fr)
    const place = mark?.label ?? text("Cell ", "Case ") + (sample[0] + 4) + " · " + (sample[1] + 5)
    return [
      place === title ? "" : place,
      "500 m" + part,
      source && FIELD_SOURCES[source][p.fr ? 1 : 0],
    ].filter(Boolean).join(" · ")
  })
  const mapBounds = createMemo(() => {
    const { x, y, px } = camera()
    const frameBox = frame()
    const halfWidth = (frameBox.width * 10) / px,
      halfHeight = (frameBox.height * 10) / px
    return { left: x - halfWidth, top: y - halfHeight, right: x + halfWidth, bottom: y + halfHeight }
  })
  // Move the entire painting with the existing camera. No redraw or
  // image decoding when the Hero moves or the Bubble changes.
  const layerPosition = (width: number, height: number, resolution = pixelsPerStep) =>
    createMemo(() => {
      const { x, y, px } = camera()
      const { x: sx, y: sy } = frame()
      const left = sx - (x / pitch + width / 2) * px
      const top = sy - (y / pitch + height / 2) * px
      return `translate(${left}px,${top}px) scale(${px / resolution})`
    })
  const screen = (i: number): Point => {
    const { x, y, px } = camera(),
      { x: sx, y: sy } = frame()
    return [sx + ((cells[i].xy[0] - x) * px) / pitch, sy + ((cells[i].xy[1] - y) * px) / pitch]
  }
  const lens = createMemo(() => {
    if (reveal()) return
    const { px } = camera()
    const clear: [number, number][] = [],
      near: [number, number][] = [],
      memory: [number, number][] = []
    terrainSight().forEach((state, i) => {
      if (state === "clear") clear.push(screen(i))
      else if (state === "near") near.push(screen(i))
      else if (state !== "hidden") memory.push(screen(i))
    })
    return sightPaths(clear, near, memory, px)
  })
  const namesIn = createMemo(() => cells.filter((_, i) => readable(i)))
  const visibleName = (x: number, y: number) =>
    reveal() ||
    namesIn().some((h) => {
      const dx = Math.abs(x - h.xy[0]),
        dy = Math.abs(y - h.xy[1])
      return dx <= pitch / 2 && Math.sqrt(3) * dy + dx <= pitch
    })
  const panMist = layerPosition(worldWidth, worldHeight, softPitch)
  const panLandscape = layerPosition(worldWidth, worldHeight)
  const panHaze = layerPosition(fieldSpan, fieldSpan)
  const view = createMemo(() => {
    const { x, y, px } = camera()
    const { x: screenX, y: screenY, w, h } = frame()
    const k = pitch / px
    return [x - screenX * k, y - screenY * k, w * k, h * k].join(" ")
  })
  createEffect(
    on(
      picked,
      () => {
        showScout(false)
        if (overview() && !busy()) reset()
      },
      { defer: true },
    ),
  )
  createEffect(
    on(
      createMemo(() => p.focus),
      () => {
        const cam = pan()
        if(beyond.showing())return
        if (busy() && !still()) return
        if (!cam || overview()) {
          reset()
          return
        }
        const [x, y] = cells[picked()].xy
        const rect = mapBounds()
        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) track(x, y)
      },
      { defer: true },
    ),
  )
  // Keep the terrain under a gesture fixed, even while pinching off-center.
  // Limit the center in axial space so the finite world cannot be lost.
  const move = (from: Camera, sx: number, sy: number, dx: number, dy: number, factor: number) => {
    const b = frame()
    const px = Math.max(beyond.paper() ? 0.85 : b.far, Math.min(Math.max(540, Math.min(850, b.width)), from.px * factor))
    const x = from.x + pitch * ((sx - b.x) / from.px - (dx - b.x) / px)
    const y = from.y + pitch * ((sy - b.y) / from.px - (dy - b.y) / px)
    const r = (2 * y) / Math.sqrt(3)
    const q = x - r / 2
    const limit = Math.max(1, Math.max(Math.abs(r), Math.abs(q), Math.abs(q + r)) / (WORLD_RADIUS * pitch))
    setOverview(false)
    if (beyond.open()){
      const dx=beyond.paper()?145:Math.abs(p.game.heroMap.q+p.game.heroMap.r/2)+7
      const dy=beyond.paper()?85:Math.abs(p.game.heroMap.r)+7
      setPan({x:Math.max(-dx*pitch,Math.min((beyond.paper()?96:dx)*pitch,x)),y:Math.max(-dy*pitch,Math.min((beyond.paper()?56:dy)*pitch,y)),px})
    }else setPan({ x: x / limit, y: y / limit, px })
  }
  const zoomBy = (factor: number, sx = frame().x, sy = frame().y) => move(camera(), sx, sy, sx, sy, factor)
  const zoomIn = () => {
    if (!beyond.outside() && (!pan() || overview())) focus(crossing() ? hero() : picked(), camera().px * zoomStep)
    else zoomBy(zoomStep)
  }
  const zoomOut = () => zoomBy(1 / zoomStep)
  let lastZoomKey = 0
  const showOverview = () => {
    if (crossing()) return reset()
    p.onDismiss()
    setOverview(true)
  }
  const toggleOverview = () => {
    if (beyond.postal()&&awake()){
      if(camera().px<6){if(beyond.outside())beyond.focus();else reset()}
      else beyond.plan()
      return
    }
    if(beyond.outside()) {beyond.focus();return}
    if (overview()) setOverview(false)
    else showOverview()
  }
  const zoomTitle = () => text("Zoom in", "Zoom avant")
  const shrinkTitle = () => text("Zoom out", "Zoom arrière")
  const fingers = new Map<number, PointerEvent>()
  const position = () => {
    const [a, b = a] = fingers.values()
    return {
      origin: camera(),
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    }
  }
  let start: ReturnType<typeof position>
  const [inspectOnly, setInspectOnly] = createSignal(false)
  let moved = false
  const down = (e: PointerEvent) => {
    if (busy()) {
      moved = true
      return
    }
    if (e.button !== 0 || fingers.size >= 2) return
    // Keep capture on the original cell for taps and swipes.
    const target = e.target as Element
    if (target.hasPointerCapture(e.pointerId) || e.isTrusted) target.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
    start = position()
    moved = fingers.size > 1
  }
  const drag = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, e)
    const { x, y, span } = position()
    if (!moved && Math.hypot(start.x - x, start.y - y) < 6) return
    moved = true
    if (inside()) return
    move(start.origin, start.x, start.y, x, y, start.span ? span / start.span : 1)
  }
  const outerPoint = (event: MouseEvent) => {
    const matrix = grid.getScreenCTM()
    if (!matrix) return false
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    if (!beyond.hit(pt.x / pitch, pt.y / pitch)) return false
    grid.focus({ preventScroll: true })
    return true
  }
  const release = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return
    if (fingers.size) {
      start = position()
      return
    }
    if (e.type !== "pointerup") {
      moved = true
      return
    }
    if (moved || busy()) return
    if (e.pointerType !== "touch" || !e.isPrimary || !e.isTrusted || !beyond.open() || !beyond.outside()) return
    // A browser can omit the click on the next tap after a fast swipe.
    // Preview a stationary touch here. The click handler ignores the
    // synthetic follow-up until the next press, just as for a drag.
    moved = Math.hypot(start.x - e.clientX, start.y - e.clientY) >= 6 || outerPoint(e)
  }
  const scrollFactor = wheelZoom()
  const wheel = (e: WheelEvent) => {
    e.preventDefault()
    if (busy() || inside()) return
    const factor = scrollFactor(e)
    if (factor !== 1) zoomBy(factor, e.clientX, e.clientY)
  }
  onMount(() => {
    void compose(
      painting,
      land,
      access().path,
      readAtlas().catch(() => undefined),
      // The ground can come into focus on the last bend, but keep the
      // building itself out of the paint until the first arrival.
      () => {
        if (crossing()) studioApproach = takeImpression(painting, unitCenter(home))
      },
      impression,
    )
      .then((data) => {
        if (!painting.isConnected) return
        setAtlas(data)
        finishPainting(true)
      })
      .catch(() => fallback(true))
    let sheet: Element | null | undefined
    const scape = grid.parentElement!
    const lens = scape.querySelector<HTMLElement>(".field-title")!
    const scale = lens.querySelector(".field-ruler")!
    let skyline: Element | null | undefined
    // Observe the HTML viewport. WebKit also reports changes to content
    // inside an SVG when its viewBox changes. Measure the settled layout
    // once per frame, outside the resize observation cycle.
    let pending = 0
    const layout = () => {
      pending = 0
      const { width: w, height: h } = scape.getBoundingClientRect()
      if (!w || !h) return
      const edge = sheet?.getBoundingClientRect()
      if (!edge) return
      const gap = parseFloat(getComputedStyle(lens).columnGap)
      const upper = (skyline?.getBoundingClientRect().bottom ?? 56) + gap
      const side = !crossing() && !p.narrative && (w >= 900 || (w > h && h <= 500))
      // If the book lies in the centre and there is room in its gutter,
      // use the lower right corner. A management sheet owns that corner.
      const beside = !side && w - edge.right >= 340
      const width = side ? Math.max(112, edge.left - gap) : w
      // Each stop has different prose. Fit the route to the space left by
      // the tallest permitted story, so wrapping lines cannot move the map.
      // An explicit fold still frees the space for the player.
      const storyHeight = crossing() && sheet && !p.compact
        ? parseFloat(getComputedStyle(sheet).maxHeight) : 0
      const sheetTop = Number.isFinite(storyHeight)
        ? Math.min(edge.top, edge.bottom - storyHeight) : edge.top
      geometry.dock(
        lens,
        w - width,
        side || beside ? 0 : h - sheetTop + gap,
        beside ? w - edge.right - gap * 3 : 500,
      )
      const tools = lens.getBoundingClientRect()
      placeRuler(scale.getBoundingClientRect())
      const lower = side ? h : sheetTop - gap
      if (w !== size().w || h !== size().h) {
        resize({ w, h })
        // Mobile browser chrome changes height during play. Keep manual zoom.
        if (crossing()) setPan(undefined)
      }
      const old = cutout()
      if (
        !old ||
        old.width !== width ||
        old.upper !== upper ||
        old.lower !== lower ||
        old.tools.left !== tools.left ||
        old.tools.top !== tools.top
      ) {
        // A shorter encounter changes the free viewport. Offset an
        // established view so the painting stays under the player's finger.
        const prev = frame(),
          cam = pan()
        measure({ width, upper, lower, tools, gap })
        const next = frame()
        if (cam && !overview() && cam.px >= 12 && next.width === prev.width && next.y !== prev.y) {
          const y = cam.y + ((next.y - prev.y) * pitch) / cam.px
          if (beyond.showing()) {
            setPan({ ...cam, y })
            if (beyond.outside() && !busy() && !zoomed()) track(...xy(beyond.at(), pitch))
            return
          }
          const a = aim()?.cell === picked() ? picked() : hero()
          const target = a >= 0 ? point(a, a === hero() ? localHero() : undefined)[1] : cam.y
          const margin = (Math.max(0, next.height / 2 - 29) * pitch) / cam.px
          setPan({ ...cam, y: picked() === a ? Math.max(target - margin, Math.min(y, target + margin)) : y })
        }
      }
    }
    const observer = new ResizeObserver(() => {
      if (!pending) pending = requestAnimationFrame(layout)
    })
    observer.observe(scape)
    // The map stays mounted when the arrival sheet replaces the road story.
    createEffect(
      on([crossing, () => p.narrative, listeningHere], () => {
        queueMicrotask(() => {
          if (!grid.isConnected) return
          if (skyline) observer.unobserve(skyline)
          skyline = grid.closest(".world")?.querySelector(".skyline")
          if (skyline) observer.observe(skyline)
          if (sheet) observer.unobserve(sheet)
          sheet = grid.closest(".field")?.querySelector(".here")
          if (sheet) observer.observe(sheet)
          if (!pending) pending = requestAnimationFrame(layout)
        })
      }),
    )
    observer.observe(lens)
    grid.addEventListener("wheel", wheel, { passive: false })
    onCleanup(() => {
      observer.disconnect()
      cancelAnimationFrame(pending)
      grid.removeEventListener("wheel", wheel)
    })
  })
  const at = (i: number) => "translate(" + cells[i].xy.join(" ") + ")"
  const shield = (i: number) => awake() && p.game.hexes[i]?.state === "stabilized"
  const perimeter = createMemo(() =>
    cells
      .map(({ xy: [x, y], neighbours }, i) =>
        !shield(i)
          ? ""
          : neighbours
              .map((n, k) => {
                if (shield(n)) return ""
                const a = corners[k],
                  b = corners[(k + 1) % 6]
                return "M" + (x + a[0]) + "," + (y + a[1]) + "L" + (x + b[0]) + "," + (y + b[1])
              })
              .join(""),
      )
      .join(""),
  )
  const coverage = (i: number) =>
    p.game.hexes[i].state === "blocked"
      ? text("Impassable", "Infranchissable")
      : !awake()
        ? ""
        : shield(i)
          ? text("Covered", "À l’abri")
          : f().layers[i] === 255
            ? text("Acoustic shadow", "Ombre acoustique")
            : text("Outside the Bubble", "Hors de la Bulle")
  const outbound = createMemo(() =>
    incoming()
      ? roadArcs(
          access().path.map((i) => cells[i].xy),
          pitch,
        )
      : [],
  )
  const partyAt = () =>
    "translate(" + alongRoad(outbound(), partyStep() / Math.max(1, routeSteps())).join(" ") + ")"
  const legs = createMemo(() => {
    if (crossing()) return []
    if (!busy() && zoomed() && !following() && !incoming() && (localIndex() != null || picked() === hero()))
      return []
    const route = trace()
    const arcs = roadArcs(
      route.map((i) => cells[i].xy),
      pitch,
    )
    return route.slice(1).map((id, i) => {
      const from = route[i]
      const covered = showRoad() ? i < access().protectedSteps : shield(id) && shield(from)
      return { from, id, covered, points: arcs[i].join(" ") }
    })
  })
  // The quoted path owns the whole walk. An idle scout follows worker time.
  type Point = [number, number]
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  const still = () => motion.matches || preferences().reducedMotion
  const point = (i: number, local?: number): Point => {
    const [x, y] = cells[i].xy
    const [u, v] =
      local != null && zoomed()
        ? subOffset(local)
        : siteOf(i) >= 0
          ? [Math.min(5.2, world(38)), -Math.min(3.1, world(23))]
          : [0, 0]
    if (local != null && zoomed() && known(i, local) && siteAt(land[i].q, land[i].r, local))
      return [x + u + world(17), y + v - world(9)]
    return [x + u, y + v]
  }
  const between = ([x, y]: Point, [u, v]: Point, t: number): Point => [x + (u - x) * t, y + (v - y) * t]
  const localHero = () => (p.game.footRoutes?.sections.length ? p.game.footRoutes.trailhead : undefined)
  const entering = createMemo(() => {
    const step = leg()
    if (!step || !painted() || still() || reveal() || !step.fraction) return
    const state = terrainSight()[step.to]
    if (state === "near" || state === "memory" || state === "charted") return step
  })
  const road = createMemo(() => {
    const r = trip()
    if (r?.local) return bends(r.path.map(subOffset))
    return roadArcs(
      (r?.path ?? f().walk?.path ?? []).map((i) => cells[i].xy),
      pitch,
    )
  })
  const facing = createMemo((last: number) => {
    const step = leg()
    if (step) return Math.sign(cells[step.to].xy[0] - cells[step.from].xy[0]) || last
    return crossing() ? -1 : last
  }, -1)
  const stride = () => {
    const step = leg()
    if (!step || still()) return "0deg"
    return 17 * (1 - Math.cos(step.fraction * Math.PI * 4)) + "deg"
  }
  // Ease out of the doorway over the first few metres, then walk the
  // same track as the moving trail. Small art offsets do not affect sight.
  const walker = (): Point => {
    const r = trip(),
      w = f().walk
    if (inside()) {
      // Walk out of the cave mouth to the head of the road while the
      // camera settles. No world step has been taken yet.
      const t = Math.max(0, 2 * p.road.threshold() - 1)
      const [x, y] = between(cells[cave].xy, point(cave), t)
      return [x, y + Math.sin(4 * Math.PI * t) * 0.22]
    }
    if (!r && (!w || still())) return point(hero(), localHero())
    if (!road().length) return point(hero())
    const step = leg()
    const t = r ? progress() : (w!.cursor + (w!.returning ? -1 : 1) * (step?.fraction ?? 0)) / road().length
    const [u, v] = alongRoad(road(), t)
    const [x, y] = r?.local ? cells[r.from].xy : [0, 0]
    const pos: Point = [x + u, y + v]
    if (!r) return pos
    const phase = t * road().length
    if (phase < 0.2) return between(point(r.from, r.start), pos, phase * 5)
    const left = road().length - phase
    if (left < 0.2)
      return between(r.local ? point(r.from, r.path.at(-1)) : point(r.path.at(-1)!), pos, left * 5)
    return pos
  }

  // Keep the landscape still until the walker nears an edge. A camera
  // correction tracks the animated point, never the clicked destination.
  createEffect(() => {
    if (!busy() || trip()?.external || overview() || detail() || still() || (crossing() && !pan())) return
    track(...walker())
  })
  // Both maps use the same screen-space margin. Correct only the excess,
  // so a turn in the middle of the viewport never moves the landscape.
  function track(x: number, y: number) {
    const cam = camera()
    const { width, height } = frame()
    const k = pitch / cam.px
    const rx = (width / 2 - Math.min(64, width * 0.22)) * k
    const ry = (height / 2 - Math.min(54, height * 0.25)) * k
    const u = Math.max(x - rx, Math.min(cam.x, x + rx))
    const v = Math.max(y - ry, Math.min(cam.y, y + ry))
    if (Math.abs(u - cam.x) + Math.abs(v - cam.y) > 0.0001)
      setPan({ ...cam, x: u, y: v })
  }
  const walk = (cmd: FootCommand) => {
    if (crossing()) return
    if (busy() || p.game.campaign?.recorder?.pending) return
    const routes = p.game.footRoutes
    if ("discover" in cmd) {
      p.onFoot(cmd)
      return
    }
    if (!routes) return
    const local = "local" in cmd
    const quote = local ? routes.sections[cmd.local.section] : routes.routes[cmd.move.cell]
    if (!quote?.allowed || quote.path.length < 2) return
    if (!pan() && !overview()) setPan(camera())
    const end = quote.path.at(-1)!
    p.travel.start(
      { from: routes.from, start: localHero(), local, path: quote.path, seconds: quote.seconds },
      quote.seconds,
      (ack) => {
        p.onFoot(cmd, () => {
          // An acknowledgement can also mean the quote expired or the
          // command was refused. Only follow a confirmed arrival.
          const arrived = local ? hero() === routes.from && f().local === end : hero() === end
          if (!arrived) return ack()
          if (local) {
            selectSection({ parent: routes.from, index: end })
            if (!detail()) browse(routes.from)
          } else {
            selectSection(undefined)
            browse(end)
          }
          ack()
        })
      },
    )
  }
  const posts = createMemo(() => c().town.dispatch?.routes.filter(r => r.deployed && r.cell != null) ?? [])
  const postAt = (i: number) => posts().find(r => r.cell === i)
  const postLabel = (i: number) => {
    const post = postAt(i)
    if (!post) return ""
    return [
      post.permanent ? text("Signal post", "Poste de signal") : text("Field camp", "Campement"),
      post.online ? text("powered", "alimenté") : text("offline", "hors tension"),
      !post.permanent ? Math.ceil(post.lifetime) + " s" : "",
    ].filter(Boolean).join(" · ")
  }
  const markerSpots = createMemo(() => {
    if (!zoomed()) return []
    const result: Point[] = []
    for (const [index, h] of cells.entries()) {
      if (!supports(index)) continue
      const [x, y] = h.xy
      for (const row of stopsAt(land[index].q, land[index].r)) {
        if (!known(index, row[2])) continue
        const [u, v] = sitePin(row, atlas(), subOffset, pitch / 6)
        result.push([x + u, y + v])
      }
    }
    return result
  })
  const clearSpots = createMemo(
    () => cells.filter((_, i) => siteOf(i) >= 0 || i === hero()).map((h) => h.xy),
    undefined,
    { equals: (a, b) => a?.length === b.length && a.every((v, i) => v === b[i]) },
  )
  const describe = (i: number) => {
    const h = p.game.hexes[i]
    if (!readable(i)) return text("In the mist", "Dans la brume") + " (" + h.q + ", " + h.r + ")"
    const clue = notes().get(i)
    return [
      (REGION_PLACES[siteOf(i)]?.name ?? place(i)) + " (" + h.q + ", " + h.r + ")",
      clue?.[p.fr ? 1 : 0],
      coverage(i),
      f().finds.includes(i) ? text("Searched", "Fouillé") : "",
      f().relays.includes(i) ? text("Relay", "Relais") : "",
      postLabel(i),
      hero() === i ? text("Hero", "Héros") : "",
    ]
      .filter(Boolean)
      .join(" · ")
  }
  const browse = (i: number) => {
    if (crossing()) return
    if (i < 0 || !cells[i] || sight()[i] === "hidden") return
    showScout(false)
    p.onSelect(i, readable)
  }
  const survey = (i: number) => {
    if (crossing()) return
    if (i < 0 || !cells[i]) return
    showScout(false)
    p.onSurvey(i, readable)
  }
  const run = () => c().discovery?.run
  const choicesAt = (i: number) => stopsAt(land[i].q, land[i].r)
  const sectionHere = () => p.game.footRoutes?.discovery.section
  const hereNow = () => picked() === hero() && p.game.footRoutes?.from === picked()
  const footpath = createMemo(() => {
    const r = trip()
    if (r?.local && zoomed()) return bends(r.path.map(subOffset)).map((arc) => arc.join(" "))
    const n = localIndex()
    if (n == null || !hereNow()) return []
    const route = p.game.footRoutes?.sections[n]?.path ?? []
    return bends(route.map(subOffset)).map((arc) => arc.join(" "))
  })
  const entered = createMemo(() => {
    if (!hereNow()) return undefined
    const n = sectionHere()
    if (n === 46 || run() || localIndex() === n) return n
    return undefined
  })
  const focusSection = (n: number) => {
    const i = picked()
    selectSection({ parent: i, index: n })
    const [x, y] = cells[i].xy,
      [u, v] = subOffset(n)
    setOverview(false)
    setPan({ x: x + u, y: y + v, px: Math.max(camera().px, 300) })
    browse(i)
  }
  const placeTitle = () => {
    if (entered() != null)
      return discoveryTitle({
        game: p.game,
        parent: picked(),
        index: entered()!,
        atlas: atlas(),
        fr: p.fr,
        commit: walk,
      })
    const n = localIndex()
    if (n != null) {
      if (!known(picked(), n)) return text("Unexplored ground", "Terrain inexploré")
      return siteName(siteAt(cell().q, cell().r, n), atlas(), p.fr)
    }
    return undefined
  }
  // World arrivals give Lindquist the first word. The player can read the
  // site on demand. A selected local site or active vault stays in full view.
  const Finding = () => (
    <Discovery
      game={p.game}
      fr={p.fr}
      index={entered()!}
      parent={picked()}
      atlas={atlas()}
      commit={walk}
      aim={focusSection}
      terrain={localInfo()}
    />
  )
  const clearFind = () => {
    selectSection(undefined)
    if (entered() === 46) p.onDismiss()
    else browse(picked())
  }
  const knownSites = createMemo(() => choicesAt(picked()).filter((row) => known(picked(), row[2])))
  const guide = () => {
    const list = knownSites()
    return (
      list.find((s) => s[3] === "salvage" && !completed(c().discovery, picked(), s[2])) ??
      list.find((s) => !completed(c().discovery, picked(), s[2]))
    )
  }
  onMount(() => {
    const n = f().local
    if (run() || n != null) {
      const i = hero()
      if (i >= 0 && sectionHere() !== 46) {
        selectSection({ parent: i, index: n ?? sectionHere() ?? 22 })
        focus(i, Math.max(300, Math.min(frame().width * 0.85, 440)))
      }
    }
  })
  // Pointer input is always a preview. An explicit walk action or a
  // keyboard direction can spend time against the current worker quote.
  const visit = (i: number, local?: number, preview = true) => {
    if(beyond.outside())return
    beyond.clear()
    if (crossing()) return preview ? p.road.tryCell(i) : p.road.step(i)
    if (busy() || i < 0 || !cells[i] || sight()[i] === "hidden") return
    if (run()) {
      browse(hero())
      return
    }
    // A neighbouring detail is a different 3 km journey. Show that
    // quote first, even if its marker is just across the local boundary.
    const cmd =
      preview || inspectOnly() || (local != null && i !== hero())
        ? undefined
        : directStep(p.game.footRoutes, i, local)
    if (cmd) {
      walk(cmd)
      return
    }
    selectSection(local == null ? undefined : { parent: i, index: local })
    browse(i)
    if (local != null && i === hero()) {
      const [x, y] = cells[i].xy,
        [u, v] = subOffset(local)
      const bounds = mapBounds(),
        m = world(26)
      if (
        x + u < bounds.left + m ||
        x + u > bounds.right - m ||
        y + v < bounds.top + m ||
        y + v > bounds.bottom - m
      ) {
        track(x + u, y + v)
      }
    }
  }
  // Keep the second mouse action next to the selected destination. A
  // repeated click on the terrain remains a preview, including on touch.
  const [aim, setAim] = createSignal<{ cell: number; section?: number }>()
  const previewAt = (cell: number, section?: number) => {
    // Keep an adjacent target under the cursor instead of zooming out
    // to the entire corridor when the survey panel opens.
    if (!crossing() && !overview() && !pan() && section == null && cells[hero()]?.neighbours.includes(cell)) {
      setPan(camera())
    }
    visit(cell, section)
    setAim({ cell, section })
  }
  createEffect(
    on(busy, (moving) => {
      if (moving) setAim(undefined)
    }),
  )
  const mouseOrder = createMemo(() => {
    const hit = aim()
    if (!hit || busy() || inside() || detail() || run() || f().walk) return
    const i = hit.cell
    if (crossing()) {
      if (p.road.target() == null || p.road.exits()[0] !== i) return
      return {
        cell: i,
        section: undefined,
        seconds: 60,
        exposed: false,
        key: "road-" + i,
        confirm: p.road.confirm,
      }
    }
    const routes = p.game.footRoutes
    if (!routes || i !== picked() || p.compact || !p.narrative || sight()[i] === "hidden") return
    const section = routes.from === i ? hit.section : undefined
    if (section != null && (!zoomed() || localIndex() !== section)) return
    const cmd = directStep(routes, i, section)
    // Risky rescue and limit quotes always need their full panel.
    if (!cmd) return
    const route = section == null ? routes.routes[i] : routes.sections[section]
    if (!route) return
    return {
      cell: i,
      section,
      seconds: route.seconds,
      exposed: route.exposed,
      key: [i, section, route.seconds, route.exposed, ...route.path].join("-"),
      confirm: () => walk(cmd),
    }
  })
  const walkPosition = createMemo(() => {
    const offer = mouseOrder()
    if (!offer) return
    const cam = camera(),
      b = frame()
    const [x, y] = cells[offer.cell].xy
    const [dx, dy] = offer.section == null ? [0, 0] : subOffset(offer.section)
    const project = ([a, z]: Point) => [
      b.x + ((a - cam.x) * cam.px) / pitch,
      b.y + ((z - cam.y) * cam.px) / pitch,
    ]
    const [left, top] = project([x + dx, y + dy])
    const [hx, hy] = project(walker())
    const high = b.y - b.height / 2,
      low = b.y + b.height / 2
    if (left < 0 || left > b.width || top < high || top > low) return
    const cx = Math.max(78, Math.min(b.width - 78, left))
    const offset = Math.min(64, Math.max(46, cam.px * 0.39))
    const side = top <= hy ? -1 : 1
    // On a narrow display the two pockets hang below the skyline.
    // Avoid the second line of controls without restricting map gestures.
    const pockets=b.w<=535?document.querySelector(".skyline .pockets")?.getBoundingClientRect():null
    const overlapsPocket=(x:number,y:number)=>pockets&&x-78<pockets.right+6&&x+78>pockets.left-6&&y-24<pockets.bottom+6&&y+24>pockets.top-6
    for (const cy of [top + side * offset, top - side * offset]) {
      if(overlapsPocket(cx,cy))continue
      if (cy < high + 23 || cy > low - 23 || (Math.abs(cx - hx) < 100 && Math.abs(cy - hy) < 55)) continue
      return { left: cx + "px", top: cy + "px" }
    }
    // A diagonal step toward the top edge can leave no vertical gap
    // between the lens and the Hero. Use the clear side of the hex.
    const cy = Math.max(high + 24, Math.min(low - 24, top))
    const away = left < hx ? -1 : 1
    for (const x of [left + away * 92, left - away * 92]) {
      if (overlapsPocket(x,cy) || x < 74 || x > b.width - 74 || (Math.abs(x - hx) < 100 && Math.abs(cy - hy) < 55)) continue
      return { left: x + "px", top: cy + "px" }
    }
  })
  const navigate = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey) return
    if (busy()) {
      if (e.key.startsWith("Arrow")) e.preventDefault()
      return
    }
    if (crossing() && e.key === "Enter") {
      e.preventDefault()
      if (!e.repeat && (inside() || p.road.target() != null)) p.road.confirm()
      return
    }
    if (inside() && !e.key.startsWith("Arrow")) return
    if (!crossing() && e.key.toLowerCase() === "i") {
      e.preventDefault()
      setInspectOnly((v) => !v)
      return
    }
    if (run()) {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault()
        browse(hero())
      }
      return
    }
    const commands: Record<string, () => void> = {
      "+": zoomIn,
      "=": zoomIn,
      "-": zoomOut,
      "0": showOverview,
      Enter: () => {
        if (!e.repeat) visit(picked(), localIndex(), false)
      },
      " ": () => browse(picked()),
      Home: () => browse(home),
      End: () => browse(cave),
    }
    const action = commands[e.key]
    if (action) {
      e.preventDefault()
      if (action === zoomIn || action === zoomOut) {
        if (e.repeat && e.timeStamp - lastZoomKey < 160) return
        lastZoomKey = e.timeStamp
      }
      action()
      return
    }
    arrows.down(e)
  }
  const arrows = arrowInput((b: Bearing) => {
    if (busy() || run() || document.querySelector("dialog[open]") || !grid.getClientRects().length) return
    const preview = b.alt || inspectOnly()
    const base = preview && !crossing() ? picked() : hero()
    const tile = cells[base]
    if (!tile) return
    // The explicit horizontal component always wins. A lone vertical
    // key zigzags by row, so Up then Down retraces the same edge.
    const candidates = (east: boolean) => {
      if (!b.y) return [b.x > 0 ? 0 : 3]
      const right = b.y > 0 ? 1 : 5,
        left = b.y > 0 ? 2 : 4
      if (b.x) return [b.x > 0 ? right : left]
      return east !== b.shift ? [right, left] : [left, right]
    }
    if (beyond.open()&&beyond.arrows(candidates(p.game.heroMap.r%2===0),preview))return
    if (crossing()) {
      const choices = candidates(p.game.hexes[base].r % 2 === 0).map((n) => tile.neighbours[n])
      const target = choices.find((id) => p.road.exits().includes(id)) ?? choices.find((id) => id >= 0) ?? -1
      if (preview) p.road.tryCell(target)
      else p.road.step(target)
      return
    }
    const layout = sections()
    if (zoomed() && supports(base) && layout) {
      const here = preview ? (localIndex() ?? (base === hero() ? localHero() : undefined) ?? 22) : localHero()
      if (here != null) {
        const [x, y] = subOffset(here)
        const row = Math.round(y / (((pitch / 6) * Math.sqrt(3)) / 2))
        for (const n of candidates(row % 2 === 0)) {
          const [q, r] = directions[n]
          const [u, v] = hexCenter(q, r, pitch / 6)
          const to = layout.offsets.findIndex(([a, b]) => Math.hypot(a - x - u, b - y - v) < 0.001)
          if (to >= 0) {
            visit(base, to, preview)
            return
          }
        }
        // An edge of the inset never silently spends a world hour.
        return
      }
    }
    const east = preview ? tile.xy[0] <= 0 : p.game.hexes[base].r % 2 === 0
    visit(
      candidates(east)
        .map((n) => tile.neighbours[n])
        .find((id) => id >= 0) ?? -1,
      undefined,
      preview,
    )
  })
  onMount(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        (!e.key.startsWith("Arrow") && e.key.toLowerCase() !== "i") ||
        !grid.getClientRects().length ||
        document.querySelector("dialog[open]") ||
        (e.target as Element)?.closest?.(
          "input,textarea,select,[contenteditable=true],[role=slider],.within:not(:has(.foot-panel,.discovery))",
        )
      )
        return
      navigate(e)
    }
    window.addEventListener("keydown", keys)
    onCleanup(() => window.removeEventListener("keydown", keys))
  })
  const world = (u: number) => (u * pitch) / camera().px
  const labelAnchor = (i: number, above: boolean) => {
    const [x, y] = cells[i].xy
    const px = Math.max(11, Math.min(17, camera().px * 0.26))
    const span = Math.min(pitch, world(145))
    const offset = above ? -span * 0.62 : span * 0.55 + world(px * 0.8)
    return "translate(" + x + " " + (y + offset) + ") scale(" + world(px / 14) + ")"
  }
  const centerHero = () => {
    if(beyond.outside()){beyond.focus();grid.focus({preventScroll:true});return}
    beyond.clear()
    const i = hero()
    if (i < 0) return
    const px = camera().px
    if (!crossing()) browse(i)
    if (!crossing() && px <= frame().near && (i === home || i === cave)) reset()
    else focus(i, Math.max(frame().near, px))
    grid.focus({ preventScroll: true })
  }
  const corridor = () => {
    const a = access()
    const recruit = p.game.campaignActions?.find((o) => o.action === "recruit")
    if (incoming()) return text("Two survivors are on their way.", "Deux survivants sont en route.")
    if (c().scene === "arrival")
      return text("Restore Studio Echo to contact Bresme.", "Restaure le Studio pour joindre la Bresme.")
    if (!awaitingCrew()) {
      if (hero() === cave) return text("Your Hero is at Bresme.", "Ton héros est à la Bresme.")
      if (!a.recruitReady)
        return (
          text("Cover the route to ring ", "Protège le trajet jusqu’à l’anneau ") +
          a.requiredRing +
          text(" for the next expedition.", " avant la prochaine expédition.")
        )
      return a.travelReady
        ? text("Bresme is within reach.", "La Bresme est à portée.")
        : text("Recover at the Studio before leaving.", "Récupère au Studio avant de partir.")
    }
    if (a.recruitReady)
      return recruit?.enabled
        ? text("The survivors can cross now.", "Les survivants peuvent traverser.")
        : text("Path open. Save ", "Voie ouverte. Stocke ") +
            recruit?.bass +
            text(" Bassline to recruit.", " Basses pour recruter.")
    return (
      text("Recruit at ring ", "Recrute à l’anneau ") +
      a.requiredRing +
      " · " +
      price(a.recruitmentBass) +
      text(" Bassline", " Basses")
    )
  }
  const fullTitle = () =>
    crossing()
      ? text("Show whole journey", "Voir tout le trajet")
      : overview()
        ? text("Return to selection", "Revenir à la sélection")
        : text("Show whole map", "Voir toute la carte")
  // Measure the slot, not the available world area. Zooming or opening
  // a story can reduce the latter without resizing the ruler.
  const lengthKm=()=>{
    const available=(ruler()?.width??112)-12
    const px=camera().px
    if(zoomed())return px*0.5/HEX_KM<=available ? 0.5 : 0.25
    if(px>available)return px/HEX_KM<=available ? 1 : 0.5
    return px<1.6?150:px<3?90:px<6?45:px<12?21:px<18?12:HEX_KM
  }
  const halfBar=()=>camera().px*lengthKm()/(2*HEX_KM)
  // Keep the ruler in the projected SVG so it measures the very same
  // kilometre as the route and hit areas, even during pinch and pan.
  const scaleTransform = () => {
    const rect = ruler()
    if (!rect) return
    const x = camera().x + world(rect.left + rect.width / 2 - frame().x)
    const y = camera().y + world(rect.top + 21 - frame().y)
    return "translate(" + x + " " + y + ") scale(" + world(1) + ")"
  }
  const heroTitle = () => text("Find the Hero", "Retrouver le héros")
  return (
    <UI.Section class="field">
      <UI.Group
        class="field-scape"
        classList={{ "in-grotto": inside(), "reading-chart": beyond.paper()&&!overview()&&camera().px<27 }}
        style={geometry.shade(inside() ? 1 - p.road.threshold() : 0)}
      >
        <SurveyPlate/>
        <SurveyDetail/>
        <UI.Group class="mist" hidden={!lens()} style={geometry.mask(lens()?.fog)} aria-hidden="true">
          <UI.Canvas
            ref={impression}
            width={worldWidth * softPitch}
            height={worldHeight * softPitch}
            style={geometry.painting(panMist())}
          />
        </UI.Group>
        <UI.Group class="terrain-window" style={geometry.mask(lens()?.land)}>
          <UI.Group
            aria-hidden="true"
            class="field-haze"
            style={geometry.painting(panHaze(), fieldSpan * pixelsPerStep)}
          />
          <UI.Canvas
            aria-hidden="true"
            ref={painting}
            data-terrain-art=""
            style={geometry.painting(panLandscape())}
          />
          <Show when={atlas()} keyed>
            {(a) => <FineGround atlas={a} cells={land} frame={frame()} camera={camera()} />}
          </Show>
          <UI.Group
            class="memory-wash"
            aria-hidden="true"
            hidden={!lens()}
            style={geometry.mask(lens()?.memory)}
          />
          <UI.Canvas aria-hidden="true" style={geometry.mask(lens()?.clear)} ref={weather} data-weather="" />
        </UI.Group>
        <Show when={entering()}>
          {(step) => (
            <ArrivalLight
              leg={step()}
              impression={(i) =>
                i === home && crossing() && studioApproach
                  ? studioApproach
                  : takeImpression(painting, unitCenter(i))
              }
              xy={unitCenter}
              project={screen}
              pixels={camera().px}
            />
          )}
        </Show>
        <UI.Group class="field-title" inert={busy() || inside()}>
          <UI.Group class="field-lens">
            <UI.Button
              type="button"
              class="map-mode"
              hidden={crossing()}
              aria-pressed={inspectOnly()}
              data-field="inspect"
              title={text("Arrow keys · I", "Flèches · I")}
              aria-label={text("Inspect with arrow keys", "Observer avec les flèches")}
              onClick={() => setInspectOnly(!inspectOnly())}
            >
              <UI.Drawing aria-hidden="true" viewBox="0 0 24 24">
                <Show
                  when={inspectOnly()}
                  fallback={
                    <UI.Path d="M6 17c-2-2-4-7-2-10 2-4 5-2 5 1l.5 8ZM6 20l4-1M15 12l.4-7c.5-3 4-4 5-1 1 4-1 8-2 9ZM15 15l4 1" />
                  }
                >
                  <UI.Path d="M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0" />
                </Show>
              </UI.Drawing>
              {inspectOnly() ? text("Inspect", "Observer") : text("Arrows", "Flèches")}
            </UI.Button>
            <UI.Button
              type="button"
              class="scale-control"
              data-field="farther"
              aria-label={shrinkTitle()}
              title={shrinkTitle()}
              onClick={zoomOut}
            >
              <UI.Drawing aria-hidden="true" viewBox="0 0 24 24">
                <UI.Path d="M4 12H20" />
              </UI.Drawing>
            </UI.Button>
            <UI.Button
              type="button"
              class="scale-control"
              data-field="closer"
              aria-label={zoomTitle()}
              title={zoomTitle()}
              onClick={zoomIn}
            >
              <UI.Drawing aria-hidden="true" viewBox="0 0 24 24">
                <UI.Path d="M4 12H20M12 4V20" />
              </UI.Drawing>
            </UI.Button>
            <Show when={detailed()&&!beyond.outside()}>
              <UI.Button
                type="button"
                data-field="detail"
                aria-haspopup="dialog"
                title={text("Local map · 500 m", "Carte locale · 500 m")}
                aria-label={text("Local map · 500 m", "Carte locale · 500 m")}
                onClick={() => openDetail(true)}
              >
                <UI.Drawing aria-hidden="true" viewBox="0 0 24 24">
                  <UI.Path d="M10 2l7 4v8l-7 4-7-4V6zM16 15l6 6M10 6v8M6 10h8" />
                </UI.Drawing>
                {zoomed() ? text("Survey", "Relevé") : "500 m"}
              </UI.Button>
            </Show>
            <UI.Button
              type="button"
              data-field="hero"
              aria-label={heroTitle()}
              title={heroTitle()}
              onClick={centerHero}
            >
              <UI.Drawing aria-hidden="true" viewBox="0 0 24 24">
                <UI.Circle cx="12" cy="12" r="8" />
                <UI.Path d="M1 12H6M18 12H23M12 1V6M12 18V23" />
                <UI.Circle cx="12" cy="12" r="2" fill="currentColor" />
              </UI.Drawing>
            </UI.Button>
            <UI.Button
              type="button"
              data-field="zoom"
              aria-pressed={crossing() ? undefined : overview()}
              aria-label={fullTitle()}
              title={fullTitle()}
              onClick={toggleOverview}
            >
              <UI.Drawing aria-hidden="true" viewBox="0 0 24 24">
                <UI.Path
                  d={
                    overview()
                      ? "M2 8H8V2M16 2V8H22M2 16H8V22M16 22V16H22"
                      : "M2 8V2H8M16 2H22V8M2 16V22H8M16 22H22V16"
                  }
                />
                <UI.Path d="M12 7L16.3 9.5V14.5L12 17L7.7 14.5V9.5Z" />
              </UI.Drawing>
            </UI.Button>
          </UI.Group>
          <UI.Group class="field-ruler">
            <Show when={atlas()}>
              <UI.Link class="field-credit" href={osmCredit} target="_blank" rel="noreferrer">
                © OpenStreetMap
              </UI.Link>
            </Show>
          </UI.Group>
        </UI.Group>
        <UI.Drawing
          viewBox={view()}
          class="grid"
          classList={{ fine: camera().px > 124 }}
          ref={grid}
          role="group"
          tabindex="0"
          onKeyDown={navigate}
          data-inspect={inspectOnly() ? "true" : "false"}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={down}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onClick={(event) => {
            if (busy() || (moved && event.detail)) return
            setAim(undefined)
            if(beyond.open()){
              if (outerPoint(event)) return
              if(beyond.outside()){p.onDismiss();return}
              beyond.clear()
            }
            const origin = event.target as Element
            const site = origin.closest("[data-poi]")
            const tile = site?.closest("[data-sites-for]") ?? origin.closest("[data-hex]")
            if (tile) {
              const i = Number(tile.getAttribute(site ? "data-sites-for" : "data-hex"))
              grid.focus({ preventScroll: true })
              const a = atlas()
              if (site) previewAt(i, Number(site.getAttribute("data-section")))
              else if (zoomed() && a && supports(i)) {
                const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(
                  (tile as SVGGElement).getScreenCTM()!.inverse(),
                )
                const index = sections()!.nearest(pt.x, pt.y)
                previewAt(i, index)
              } else previewAt(i)
            } else if (crossing()) {
              // Hidden hexes have no hit surface. Project the pointer back
              // into the same pointy-top grid without revealing a tile.
              const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(
                grid.getScreenCTM()!.inverse(),
              )
              const index = cells.findIndex(({ xy: [x, y] }) => {
                const dx = Math.abs(pt.x - x)
                return dx <= pitch / 2 && Math.sqrt(3) * Math.abs(pt.y - y) + dx <= pitch
              })
              p.road.refuse(index)
            } else p.onDismiss()
          }}
          aria-label={
            crossing()
              ? text(
                  "Select the next stop on the road and confirm, or use the arrow keys.",
                  "Choisis la prochaine étape et confirme ou utilise les flèches.",
                )
              : text(
                  "Select a hex and confirm to walk. Arrows walk. I toggles arrow inspection. Shift changes diagonal. Home for Studio, End for Bresme. + and − change scale, 0 shows all.",
                  "Choisis une case et confirme. Les flèches font avancer. I pour observer. Maj change de diagonale. Début pour le Studio, Fin pour la Bresme. + et − pour zoomer, 0 pour tout voir.",
                )
          }
        >
          <Signs />
          <UI.Definitions>
            <LandmarkDefs prefix="map-point-" />
            <UI.Clip id="world-cell">
              <UI.Path d={hex} />
            </UI.Clip>
          </UI.Definitions>
          <Index each={p.game.hexes}>
            {(tile, i) => {
              const h = cells[i]
              const community = () => p.game.communities?.find((a) => a.at[0] === tile().q && a.at[1] === tile().r)
              const siteId = siteOf(i)
              const site = () => c().region.sites[siteId]
              const target = () => c().region.target === siteId
              const status = () => {
                const state = site()
                if (!state || !readable(i)) return describe(i)
                const holder = state.charted
                  ? REGION_HOLDERS[state.holder][p.fr ? 1 : 0]
                  : text("Uncharted", "À relever")
                return describe(i) + " · " + holder
              }
              return (
                <UI.Layer
                  data-hex={i}
                  data-point={p.road.stopId(i)}
                  data-qr={tile().q + "," + tile().r}
                  data-exit={crossing() && p.road.exits().includes(i) ? "" : undefined}
                  data-road-target={
                    p.road.target() != null && p.road.stopId(i) === p.road.target()
                      ? p.road.target()
                      : undefined
                  }
                  data-sight={sight()[i]}
                  data-clue={notes().get(i)?.[p.fr ? 1 : 0]}
                  aria-hidden={sight()[i] === "hidden" ? "true" : undefined}
                  data-terrain={tile().tileId}
                  data-variant={h.variant}
                  data-q={tile().q}
                  data-r={tile().r}
                  role="button"
                  data-site={!crossing() && siteId >= 0 ? siteId : undefined}
                  data-holder={site()?.holder}
                  aria-label={status()}
                  aria-pressed={
                    p.road.target() != null ? p.road.stopId(i) === p.road.target() : picked() === i
                  }
                  classList={{
                    charted: site()?.charted,
                    target: target(),
                    reachable: site()?.protected,
                    chosen: i === picked(),
                    shadow: f().layers[i] === 255 && tile().state !== "blocked",
                    way: trace().includes(i),
                    danger: showRoad()
                      ? trace().indexOf(i) > access().protectedSteps
                      : p.regional && c().region.sites[selectedSite()]?.protected
                        ? false
                        : following()
                          ? f().walk?.exposed
                          : wild(),
                  }}
                  transform={at(i)}
                >
                  <UI.Description>{status()}</UI.Description>
                  <UI.Path
                    classList={{
                      stabilized: tile().state === "stabilized",
                      blocked: tile().state === "blocked",
                      inactive: tile().state === "inactive",
                      converting: tile().state === "converting",
                    }}
                    d={hex}
                  />
                  <Show when={unpainted() && sight()[i] === "clear"}>
                    <UI.Stamp href={"#" + h.kind} pointer-events="none" />
                  </Show>
                  <Show when={awake() && readable(i) && f().layers[i] === 255 && tile().state !== "blocked"}>
                    <UI.Path d={hex} class="shadow-lines" />
                  </Show>
                  <Show when={zoomed() && supports(i)}>
                    <UI.Layer clip-path="url(#world-cell)" pointer-events="none">
                      <UI.Path data-neighbourhood={i} class="minor-grid" opacity={gridInk()} d={sections()?.grid} />
                      <Show when={picked() === i && localIndex() != null}>
                        <UI.Path
                          class="sub-selected"
                          transform={"translate(" + subOffset(localIndex() ?? 0).join(" ") + ")"}
                          d={outline(pitch / 6)}
                        />
                      </Show>
                    </UI.Layer>
                  </Show>
                  <Show when={!crossing() && readable(i) && !zoomed() && community()}>
                    <Waterside name={text(...community()!.name)} px={camera().px} hero={hero()===i} />
                  </Show>
                  <Show when={!crossing() && readable(i) && siteId >= 2 && !zoomed()}>
                    <UI.Layer
                      transform={"scale(" + Math.min(beyond.outside() ? 0.63 : 1, (beyond.outside() ? 87 : 145) / camera().px) + ")"}
                      pointer-events="none"
                    >
                      <Settlement
                        site={siteId}
                        name={REGION_PLACES[siteId].name}
                        holder={site()?.holder ?? "free"}
                        charted={!!site()?.charted}
                        selected={picked() === i}
                        reachable={!!site()?.protected}
                        px={Math.min(camera().px, 145)}
                        overview={overview()}
                      />
                    </UI.Layer>
                  </Show>
                  <Show when={notes().has(i) && i !== hero() && i !== cave && !zoomed()}>
                    <UI.Path pointer-events="none" stroke="#382a1e" fill="#ffe5a0" d="M0 -4L3 0L0 4L-3 0Z" />
                  </Show>
                  <Show when={target()}>
                    <UI.Layer transform="translate(-6 -4)" class="field-flag" pointer-events="none">
                      <UI.Path d="M0 5V-6L7-4L0-1Z" />
                    </UI.Layer>
                  </Show>
                </UI.Layer>
              )
            }}
          </Index>
          <UI.Layer class="field-trace" pointer-events="none" aria-hidden="true">
            <Show when={awake()}>
              <UI.Path d={perimeter()} class="field-shield" />
              <UI.Path d={perimeter()} class="field-rim" />
            </Show>
            <Show when={crossing() && !inside()}>
              <Itinerary
                road={p.road}
                pitch={pitch}
                pixels={camera().px}
                xy={centerOf}
                hidden={(i) => sight()[i] === "hidden"}
                fr={p.fr}
              />
            </Show>
            <Index each={legs()}>
              {(leg) => (
                <UI.Layer class="field-leg" classList={{ protected: leg().covered }}>
                  <Trail
                    points={leg().points}
                    pixels={camera().px}
                    reverse={
                      following() ? f().walk!.returning : showRoad() && (incoming() || hero() === cave)
                    }
                  />
                </UI.Layer>
              )}
            </Index>
            <Show when={footpath().length}>
              <UI.Layer
                transform={at(trip()?.from ?? picked())}
                class="field-leg local-trail"
                classList={{ protected: shield(picked()) }}
              >
                <Index each={footpath()}>
                  {(arc) => <Trail points={arc()} pixels={camera().px / 6} reverse={false} />}
                </Index>
              </UI.Layer>
            </Show>
            <Index each={f().finds}>
              {(id) => (
                <UI.Layer transform={at(id()) + " scale(" + Math.min(1, 63 / camera().px) + ")"}>
                  <UI.Path
                    d="M-3.8 0l2.8 3 5-6"
                    fill="none"
                    stroke="#1b2620"
                    stroke-width="3.2"
                    stroke-linecap="round"
                  />
                  <UI.Path class="visited" d="M-3 0l2 2 4-5" />
                </UI.Layer>
              )}
            </Index>
            <Index each={posts()}>
              {(post) => (
                <Show when={readable(post().cell!)}>
                  <UI.Layer data-outpost={post().target} pointer-events="none"
                    transform={at(post().cell!) + " translate(-4.4 4.5) scale(" + Math.min(0.65, 50 / camera().px) + ")"}>
                    <UI.Description>{postLabel(post().cell!)}</UI.Description>
                    <UI.Path d="M-5 2L-1-3L3 2Z M-1-3L2-3L6 2H3Z" fill={post().online ? "#f5d69c" : "#b3b09a"} stroke="#26332b" stroke-width=".66"/>
                    <UI.Path d="M-2 2L-1-.4L.2 2Z" fill="#433022"/>
                    <UI.Path d="M1.5-2.7V-7L5-6L1.5-5" fill={post().online ? "#96fade" : "#b78061"} stroke="#26332b" stroke-width=".58"/>
                    <Show when={post().permanent}>
                      <UI.Path d="M-5.8 2.7H6.7" stroke="#483122" stroke-width="1.25"/>
                    </Show>
                  </UI.Layer>
                </Show>
              )}
            </Index>
            <Index each={f().relays}>
              {(id) => (
                <UI.Layer transform={at(id()) + " scale(" + Math.min(1, 63 / camera().px) + ")"}>
                  <UI.Circle
                    cx="5"
                    cy="-4"
                    r="3"
                    stroke="#162b26"
                    fill={f().powered.includes(id()) ? "#acfceb" : "#d3a585"}
                  />
                  <UI.Path d="M5-5v7" stroke="#19201c" stroke-width="1.2" />
                </UI.Layer>
              )}
            </Index>
            <Show when={!crossing() && camera().px >= townPitch && atlas()} keyed>
              {(a) => (
                <PlaceNames
                  atlas={a}
                  px={camera().px}
                  bounds={mapBounds()}
                  avoid={clearSpots()}
                  markers={markerSpots()}
                  known={knownPlace}
                  visible={visibleName}
                />
              )}
            </Show>
            <Show when={zoomed()}>
              <Index each={cells}>
                {(h, i) => (
                  <Show
                    when={
                      supports(i) &&
                      h().xy[0] > mapBounds().left - pitch &&
                      h().xy[0] < mapBounds().right + pitch &&
                      h().xy[1] > mapBounds().top - pitch &&
                      h().xy[1] < mapBounds().bottom + pitch
                    }
                  >
                    <UI.Layer transform={at(i)} class="map-points" data-sites-for={i}>
                      <Landmarks
                        step={pitch / 6}
                        parent={i}
                        fr={p.fr}
                        prefix="map-point-"
                        reveal={reveal()}
                        surveyInk={surveyInk()}
                        sites={choicesAt(i)}
                        book={c().discovery}
                        offset={subOffset}
                        atlas={atlas()}
                        here={hero() === i ? localHero() : undefined}
                        size={Math.min(pitch * 0.144, world(53))}
                      />
                    </UI.Layer>
                  </Show>
                )}
              </Index>
            </Show>
            <Show when={inside()}>
              <UI.Layer
                transform={at(cave)}
                data-grotto=""
                opacity={Math.max(0, 1 - p.road.threshold() * 1.75)}
              >
                <UI.Picture
                  href={ART.bresme.src}
                  clip-path="url(#world-cell)"
                  x={-pitch * 1.735}
                  y={-pitch * 0.58}
                  width={pitch * 2.32}
                  height={pitch * 1.16}
                  preserveAspectRatio="xMidYMid slice"
                />
                <UI.Path d={hex} fill="none" stroke="#ffe0a6" stroke-width={world(1.7)} />
              </UI.Layer>
            </Show>
            <Show when={firstLight() && !busy() && picked() === home && !overview() && !pan()}>
              <UI.Layer transform={at(home)} data-studio-arrival="">
                <UI.Picture
                  class="first-view"
                  href={ART.studio.src}
                  clip-path="url(#world-cell)"
                  x={-pitch * 1.16}
                  y={-pitch * 0.58}
                  width={pitch * 2.32}
                  height={pitch * 1.16}
                  preserveAspectRatio="xMidYMid slice"
                />
                <UI.Path class="first-light" d={hex} />
                <Index each={directions}>
                  {(dir) => (
                    <UI.Path
                      class="first-light overlook"
                      transform={"translate(" + hexCenter(...dir(), pitch).join(" ") + ")"}
                      d={hex}
                    />
                  )}
                </Index>
              </UI.Layer>
            </Show>
            <Show when={!beyond.showing()}>
            <UI.Path
              class="field-chosen"
              transform={at(p.road.target() != null ? (p.road.exits()[0] ?? picked()) : picked())}
              d={hex}
            />
            <UI.Circle
              class="field-marker"
              cx={cells[picked()].xy[0]}
              cy={cells[picked()].xy[1]}
              r="1.6"
              fill="#fff5a8"
              stroke="#392c21"
              stroke-width=".82"
              opacity={crossing() || f().finds.includes(picked()) || selectedSite() !== -1 ? 0 : 1}
            />
            </Show>
            <SurveyOverlay/>
            <Show when={hero() >= 0&&!beyond.outside()&&!trip()?.external}>
              <UI.Stamp
                href="#field-walker"
                class="hiker"
                style={geometry.stride(stride())}
                opacity={inside() ? Math.max(0, p.road.threshold() * 2 - 1) : 1}
                transform={
                  "translate(" +
                  walker().join(" ") +
                  ") scale(" +
                  facing() +
                  " 1)" +
                  " scale(" +
                  Math.min(siteOf(hero()) >= 0 ? 0.88 : 1, (zoomed() ? 49 : 65) / camera().px) +
                  ")"
                }
              />
            </Show>
            <Show when={incoming()}>
              <UI.Layer data-field="crew" transform={partyAt()}>
                <UI.Circle r="7.5" stroke="#1b2c2d" stroke-width="1.1" fill="#d7f0d7" />
                <UI.Stamp href="#field-walker" transform="translate(-2.9 1) scale(.7)" />
                <UI.Stamp href="#field-walker" transform="translate(2.8 -1) scale(.65)" />
              </UI.Layer>
            </Show>
            <Show when={crossing() && !inside()}>
              <RefusedHex road={p.road} pitch={pitch} pixels={camera().px} xy={centerOf} still={still()} />
            </Show>
            <Show when={!crossing() && !zoomed()&&camera().px>=12}>
              <UI.Lettering
                class="field-place"
                transform={labelAnchor(
                  home,
                  !!trip() ||
                    (hero() !== home &&
                      cells[hero()]?.neighbours.includes(home) &&
                      cells[hero()].xy[1] > cells[home].xy[1]),
                )}
              >
                Studio Echo
              </UI.Lettering>
              <UI.Lettering class="field-place" transform={labelAnchor(cave, true)}>
                Bresme
              </UI.Lettering>
              <Show when={selectedSite() > 1}>
                <UI.Lettering class="field-place" transform={labelAnchor(picked(), true)}>
                  {REGION_PLACES[selectedSite()].name}
                </UI.Lettering>
              </Show>
            </Show>
            <UI.Layer
              style={geometry.visible(!inside() && !!ruler())}
              class="field-scale"
              transform={scaleTransform()}
            >
              <UI.Rect
                x={-(ruler()?.width ?? 0) / 2}
                y="-21"
                width={ruler()?.width}
                height={ruler()?.height}
                rx="5"
              />
              <UI.Line x1={-halfBar()} x2={halfBar()} />
              <UI.Line x1={-halfBar()} x2={-halfBar()} y1="-3" y2="2" />
              <UI.Line x1={halfBar()} x2={halfBar()} y1="-3" y2="2" />
              <UI.Lettering y="-6" text-anchor="middle" fill="currentColor">
                {lengthKm()<1 ? lengthKm()*1000+" m" : lengthKm() + " km"}
              </UI.Lettering>
            </UI.Layer>
          </UI.Layer>
        </UI.Drawing>
        <Show when={walkPosition() && mouseOrder()?.key} keyed>
          {(key) => {
            const quote = mouseOrder()!
            return (
              <UI.Button
                type="button"
                class="map-walk"
                data-map-walk=""
                style={geometry.marker(walkPosition())}
                onClick={() => {
                  if (mouseOrder()?.key === key) quote.confirm()
                }}
              >
                <UI.Strong>
                  {text("Walk", "Marcher")} ·{" "}
                  {quote.seconds % 60 === 0 ? quote.seconds / 60 + " h" : quote.seconds + " min"}
                </UI.Strong>
                <Show when={quote.exposed}>
                  <UI.Hint>{text("Exposed", "À découvert")}</UI.Hint>
                </Show>
              </UI.Button>
            )
          }}
        </Show>
      </UI.Group>
      <Show when={detail() && atlas()} keyed>
        {(data) => (
          <GroundMap
            reveal={reveal()}
            moving={trip()?.local ? { path: trip()!.path, progress: progress() } : undefined}
            atlas={data}
            game={p.game}
            sync={(n) => selectSection(n >= 0 ? { parent: picked(), index: n } : undefined)}
            inspect={inspectOnly()}
            startIndex={localIndex()}
            options={p.game.footRoutes}
            commit={walk}
            world={painting}
            cells={land}
            index={picked()}
            fr={p.fr}
            name={REGION_PLACES[selectedSite()]?.name ?? place(picked())}
            site={selectedSite()}
            back={() => {
              openDetail(false)
              if (run()) browse(hero())
            }}
          />
        )}
      </Show>
      {p.sheet(
        <>
          <UI.Group class="survey">
            <Show when={notes().get(picked())}>
              {(note) => <UI.Paragraph class="clue">{note()[p.fr ? 1 : 0]}</UI.Paragraph>}
            </Show>
            <Show when={awake() && onRoad()}>
              <UI.Section class="field-corridor" data-field="bresme">
                <UI.Heading>{text("Bresme path", "Route de Bresme")}</UI.Heading>
                <UI.Group class="field-distance">
                  {routeSteps()} {text("hexes", "cases")} · {routeSteps() * HEX_KM} km · {access().hours} h
                </UI.Group>
                <UI.Group class="field-protection">
                  <UI.Inline>
                    {text("Covered", "À l’abri")} {access().protectedSteps}/{routeSteps()}
                  </UI.Inline>
                  <UI.Inline>
                    {text("Exposed", "À découvert")} {access().exposedSteps} · {text("crew max", "max.")}{" "}
                    {access().safeLimit}
                  </UI.Inline>
                </UI.Group>
                <UI.Paragraph>
                  <UI.Inline role="status">{corridor()}</UI.Inline>{" "}
                  <Show when={incoming()}>
                    <UI.Inline data-field="arrival">{Math.ceil(c().crewArrival)} s</UI.Inline>
                  </Show>
                </UI.Paragraph>
                <UI.Group class="field-decisions">
                  <Show when={ready() && plan() && !f().finds.includes(cave)}>
                    <UI.Action data-field="scout-cave" onClick={() => showScout(true)}>
                      {text("Plan a search", "Préparer une fouille")}
                    </UI.Action>
                  </Show>
                </UI.Group>
              </UI.Section>
            </Show>
            <Show when={!f().walk && f().position == null && ready()}>
              <UI.Group class="field-picks">
                <UI.Select
                  aria-label={text("Search location", "Lieu de recherche")}
                  onChange={(e) => survey(+e.currentTarget.value)}
                >
                  <Index each={p.game.hexes}>
                    {(_, i) => (
                      <UI.Option value={i} hidden={sight()[i] === "hidden"} selected={picked() === i}>
                        ({p.game.hexes[i].q}, {p.game.hexes[i].r}){" "}
                        {place(i)}
                        {f().finds.includes(i) ? " ✓" : ""}
                      </UI.Option>
                    )}
                  </Index>
                </UI.Select>
                <UI.Button
                  data-pick="covered"
                  disabled={first(false) < 0}
                  onClick={() => survey(first(false))}
                >
                  {text("Nearest safe", "À l’abri")}
                </UI.Button>
                <UI.Button
                  data-pick="frontier"
                  disabled={first(true) < 0}
                  onClick={() => survey(first(true))}
                >
                  {text("Nearest wild", "À découvert")}
                </UI.Button>
              </UI.Group>
              <Show when={!onRoad()}>
                <UI.Group class="field-readout" role="status">
                  <Show
                    when={plan()}
                    fallback={
                      <UI.Hint>
                        {cell().distance === 0
                          ? text("Home · select a destination", "Refuge · choisis un lieu")
                          : coverage(picked()) + " · " + text("No route", "Aucun trajet")}
                      </UI.Hint>
                    }
                  >
                    {(route) => (
                      <UI.Group class="field-route" classList={{ exposed: route().exposed }}>
                        <UI.Inline class="field-place-read">
                          {place(picked())} ·{" "}
                        </UI.Inline>
                        {f().layers[picked()] === 255 ? coverage(picked()) + " · " : ""}
                        {route().exposed ? text("Exposed", "Exposé") : text("Covered", "À l’abri")} ·{" "}
                        {route().path.length - 1} {text("hex", "cases")} ·{" "}
                        {(route().path.length - 1) * HEX_KM} km
                        <UI.Inline class="field-duration">
                          {duration(route().seconds)} {text("round trip", "aller-retour")}
                        </UI.Inline>
                      </UI.Group>
                    )}
                  </Show>
                </UI.Group>
              </Show>
            </Show>
            <Show
              when={f().walk}
              fallback={
                <Show
                  when={ready() && !onRoad()}
                  fallback={
                    <Show when={!onRoad() && !p.game.footRoutes}>
                      <UI.Hint>
                        {text(
                          "The Hero must be home with a crew.",
                          "Le héros doit être au Studio avec une équipe.",
                        )}
                      </UI.Hint>
                    </Show>
                  }
                >
                  {/* Replacing the actual button prevents a covered pointer-down
                  from becoming an exposed departure on pointer-up. */}
                  <Show when={plan() && (wild() ? "wild" : "safe")} keyed>
                    {(consent) => (
                      <Show
                        when={!f().finds.includes(picked())}
                        fallback={
                          <UI.Hint>{text("Already searched this cycle.", "Déjà fouillé ce cycle.")}</UI.Hint>
                        }
                      >
                        <UI.Action
                          data-field="walk"
                          classList={{ risky: wild() }}
                          onClick={() => p.send({ walk: { cell: picked(), exposed: consent === "wild" } })}
                        >
                          <UI.Inline>
                            <UI.Strong>
                              {wild()
                                ? text("Risk the Silence", "Braver le Silence")
                                : text("Scout under cover", "Explorer à l’abri")}{" "}
                              · +{plan()?.cargo}{" "}
                              {text(
                                plan()?.cargo === 1 ? "memory" : "memories",
                                plan()?.cargo === 1 ? "souvenir" : "souvenirs",
                              )}
                            </UI.Strong>
                            <UI.Hint>
                              {wild()
                                ? text(
                                    "Forced return possible. Collapse on return costs cargo and leaves a scar. Pauses offline.",
                                    "Retour forcé possible. Effondrement au retour · butin perdu et cicatrice. Pause hors ligne.",
                                  )
                                : text(
                                    "Safe route · returns if the Bubble shrinks. No wild bonus.",
                                    "Trajet sûr · retour si la Bulle se rétracte. Pas de prime.",
                                  )}
                            </UI.Hint>
                          </UI.Inline>
                        </UI.Action>
                      </Show>
                    )}
                  </Show>
                </Show>
              }
            >
              {(w) => (
                <UI.Group>
                  <UI.Strong>
                    {place(w().path.at(-1)!)} ·{" "}
                    {w().forced
                      ? text("Forced return", "Retour forcé")
                      : w().returning
                        ? text("Heading home", "Retour")
                        : text("Searching", "Recherche")}{" "}
                    · {w().cursor} / {w().path.length - 1}
                  </UI.Strong>
                  <Show when={!w().returning}>
                    <UI.TextButton data-field="recall" onClick={() => p.send("recall")}>
                      {text("Recall Hero", "Rappeler le héros")}
                    </UI.TextButton>
                  </Show>
                </UI.Group>
              )}
            </Show>
            <Show when={awake() && !onRoad() && !f().walk}>
              <UI.Button data-field="focus-bresme" class="field-access" onClick={() => survey(cave)}>
                Bresme · {access().protectedSteps}/{routeSteps()} {text("covered", "à l’abri")} →
              </UI.Button>
            </Show>
            <UI.Hint class="field-stat">
              <Show when={awake()}>
                {text("Covered", "Couvertes")} {bubble().stabilizedHexes} / {p.game.hexes.length} ·{" "}
              </Show>
              {text("Exposure", "Exposition")} {Math.round(p.game.heroSurvival.viralLoadRatio * 100)}% ·{" "}
              {text("Scars", "Cicatrices")} {p.game.heroSurvival.echoScars}
            </UI.Hint>
            <Show when={!f().walk && f().last}>
              {(result) => (
                <UI.Hint class="field-last" role="status">
                  {result().forced
                    ? text("Forced return", "Retour forcé")
                    : text("Last search", "Dernière sortie")}{" "}
                  · {place(result().cell)} · +{result().cargo}{" "}
                  {text(
                    result().cargo === 1 ? "memory" : "memories",
                    result().cargo === 1 ? "souvenir" : "souvenirs",
                  )}
                  <Show when={result().cargo > 0 && choicesAt(result().cell).find(
                    (site) => firstSource(c().discovery, result().cell, site[2]) === "scout",
                  )}>
                    {(site) => <> · {siteName(site(), atlas(), p.fr)}</>}
                  </Show>
                </UI.Hint>
              )}
            </Show>
            <Show when={!f().walk && notes().size}>
              <UI.Disclosure class="field-guide finds" data-notebook="">
                <UI.Summary>
                  {text("Map notes", "Notes sur la carte")} · {notes().size}
                </UI.Summary>
                <UI.Paragraph>
                  {text(
                    "You see the ground underfoot and the ring around Studio Echo. Explored land stays sharp in faded colours. Mist hides unknown neighbours. Clues let you inspect distant places.",
                    "Tu vois ta case et celles autour du Studio Echo. Les lieux explorés restent nets, avec des teintes pâles. La brume cache les cases voisines inconnues. Les indices révèlent des lieux lointains.",
                  )}
                </UI.Paragraph>
                <Index each={[...notes()]}>
                  {(note) => (
                    <UI.Button
                      type="button"
                      data-note={note()[0]}
                      onClick={() => {
                        survey(note()[0])
                        focus(note()[0])
                        grid.focus({ preventScroll: true })
                      }}
                    >
                      {note()[1][p.fr ? 1 : 0]} ({land[note()[0]].q}, {land[note()[0]].r})
                    </UI.Button>
                  )}
                </Index>
              </UI.Disclosure>
            </Show>
            <Show when={!f().walk && f().finds.length}>
              <UI.Disclosure class="field-guide finds">
                <UI.Summary>
                  {text("Discoveries", "Découvertes")} · {f().finds.length}
                </UI.Summary>
                <Index each={f().finds}>
                  {(id) => (
                    <UI.Button
                      type="button"
                      onClick={() => {
                        survey(id())
                        focus(id())
                        grid.focus({ preventScroll: true })
                      }}
                    >
                      {describe(id())}
                    </UI.Button>
                  )}
                </Index>
              </UI.Disclosure>
            </Show>
            <Show when={!f().walk && !awaitingCrew()}>
              <UI.Action
                data-field="relay"
                disabled={
                  !relay() &&
                  (cell().state !== "stabilized" ||
                    !cell().distance ||
                    !p.game.roster.totalCrew ||
                    f().relays.length >= room() ||
                    p.game.resources.chorus < 6)
                }
                onClick={() => p.send({ relay: picked() })}
              >
                <UI.Inline>
                  <UI.Strong>
                    {relay()
                      ? text("Remove relay", "Retirer le relais")
                      : text("Place relay", "Poser un relais")}{" "}
                    · {f().relays.length}/{room()}
                  </UI.Strong>
                  <UI.Hint>
                    {relay()
                      ? f().powered.includes(picked())
                        ? text("Powered", "Alimenté")
                        : text("Disconnected · store more sound", "Hors réseau · stocke plus de son")
                      : text("6 Chorus · covered hex · live crew", "6 Chœur · case protégée · équipe")}
                  </UI.Hint>
                </UI.Inline>
              </UI.Action>
              <UI.Hint>
                {text(
                  "Relays share the field budget and cost 0.012 Chorus/s each. Archive coils add slots.",
                  "Les relais partagent la Bulle et coûtent 0,012 Chœur/s chacun. Les bobines des archives ajoutent des places.",
                )}
              </UI.Hint>
            </Show>
          </UI.Group>
          <Show when={surveyData()}>
            {(s) => (
              <UI.Hint class="field-stat" data-survey="">
                {text("Near ", "Près de ")}
                {atlas()!.places[s().nearest].name} · {percent(s().area[0], areaOf(atlas()!.pitch), p.fr)}{" "}
                {text("water", "d’eau")} · {percent(s().area[1], areaOf(atlas()!.pitch), p.fr)}{" "}
                {text("woods", "de bois")}
              </UI.Hint>
            )}
          </Show>
          <Show when={awake()}>
            <UI.Disclosure class="field-guide">
              <UI.Summary>{text("How the Bubble travels", "Portée et obstacles")}</UI.Summary>
              <UI.Paragraph>
                {text(
                  "The mint outline encloses covered ground. Solid mint paths are protected. Dashed amber paths cross exposed ground. Peaks block travel. Stripes mark acoustic shadows. A tick marks a site already searched.",
                  "Le liseré turquoise délimite la Bulle. Les traits pleins indiquent les tronçons à l’abri, les pointillés orange les tronçons exposés. Les pics bloquent le passage. Les hachures signalent les ombres acoustiques, les coches les fouilles déjà faites.",
                )}
              </UI.Paragraph>
              <UI.Paragraph>
                {text("Each hex spans ", "Chaque case représente ")}
                {HEX_KM} km.{" "}
                {text("Survivors can cross up to ", "Les survivants peuvent parcourir au maximum ")}
                {access().safeLimit}{" "}
                {text("unprotected hexes to reach the Bubble.", "cases à découvert pour atteindre la Bulle.")}{" "}
                {text("Farthest covered ring", "Dernier anneau atteint")} · {bubble().reachFromBase}.
              </UI.Paragraph>
              <UI.Paragraph>
                {text(
                  "Stored Bassline pushes the field across the terrain. Harmonics make it travel further. Spending can shrink it after a 10-second hold.",
                  "Les Basses stockées étendent la Bulle sur le terrain. Les Harmoniques renforcent la portée. Une dépense peut la réduire après 10 secondes.",
                )}
              </UI.Paragraph>
            </UI.Disclosure>
          </Show>
          <UI.Disclosure class="field-guide">
            <UI.Summary>{text("Before the Silence", "Avant le Silence")}</UI.Summary>
            <UI.Paragraph>
              {text(
                "Modern villages near the two sites. The game uses hex distances for travel and protection.",
                "Les communes proches des deux sites. Le trajet et la protection se mesurent en cases.",
              )}
            </UI.Paragraph>
            {TOURAINE.map((t) => (
              <UI.Group class="places">
                <UI.Link
                  target="_blank"
                  rel="noreferrer"
                  href={"https://www.openstreetmap.org/relation/" + t.relation}
                >
                  {t.name} ↗
                </UI.Link>
                <UI.Link
                  target="_blank"
                  rel="noreferrer"
                  href={"https://www.wikidata.org/wiki/" + t.wikidata}
                >
                  {t.wikidata}
                </UI.Link>
                <UI.Hint>
                  {t.lat.toFixed(5)}° N · {t.lon.toFixed(5)}° E
                </UI.Hint>
              </UI.Group>
            ))}
            <UI.Link
              class="source"
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              © OpenStreetMap contributors · ODbL
            </UI.Link>
          </UI.Disclosure>
        </>,
        <Show when={!beyond.showing()} fallback={<SurveyPanel/>}>
          <Show when={hereNow() && !run() && localIndex() == null && c().diary.includes(picked())}>
            <UI.Paragraph class="field-diary" data-diary-line={picked()} aria-live="polite">
              {fieldDiary(cell().q, cell().r)[p.fr ? 1 : 0]}
            </UI.Paragraph>
          </Show>
          <Show when={entered() != null}>
            <Show when={entered() === 46 && !run() && c().diary.includes(picked()) && (picked() + 1)}
              keyed fallback={<Finding />}>
              {(_place) => (
                <UI.Disclosure data-look-closer="">
                  <UI.Summary>{text("Look closer", "Examiner les lieux")}</UI.Summary>
                  <Finding />
                </UI.Disclosure>
              )}
            </Show>
          </Show>
          <Show when={!run() && hereNow() && picked() === home && zoomed() && localIndex() == null && !knownSites().some((row) => row[3] === "salvage")}>
            <UI.Paragraph class="foot-intro">{STUDIO_TRACE[p.fr ? 1 : 0]}</UI.Paragraph>
          </Show>
          <Show
            when={!run() && entered() == null && localIndex() == null && zoomed() && detailed() && guide()}
          >
            {(target) => (
              <UI.WalkPanel>
                <UI.Button
                  type="button"
                  class="discovery-guide"
                  data-guide={target()[2]}
                  onClick={() => focusSection(target()[2])}
                >
                  <Show when={firstSource(c().discovery, picked(), target()[2])}>
                    {(source) => <UI.Hint>{FIELD_SOURCES[source()][p.fr ? 1 : 0]}</UI.Hint>}
                  </Show>
                  {text("Find ", "Repérer ")}
                  {siteName(target(), atlas(), p.fr)} <UI.Inline>↗</UI.Inline>
                </UI.Button>
              </UI.WalkPanel>
            )}
          </Show>
          <Show when={!run() && entered() != null && ink().length}>
            <UI.Group class="foot-panel chart-updates" role="status">
              <UI.Hint>{text("Marked on your map", "Ajout sur ta carte")}</UI.Hint>
              <Index each={ink()}>
                {(i) => (
                  <UI.Button
                    type="button"
                    class="discovery-guide"
                    data-reveal={i()}
                    onClick={() => {
                      const id = i()
                      selectSection(undefined)
                      survey(id)
                      focus(id)
                      grid.focus({ preventScroll: true })
                    }}
                  >
                    {notes().get(i())?.[p.fr ? 1 : 0]} ↗
                  </UI.Button>
                )}
              </Index>
            </UI.Group>
          </Show>
          <Show when={!run()}>
            <WalkPanel
              finding={entered() != null}
              fr={p.fr}
              parent={picked()}
              home={home}
              localInfo={localInfo()}
              local={localIndex()}
              title={
                picked() === home
                  ? "Studio Echo"
                  : readable(picked())
                    ? (REGION_PLACES[selectedSite()]?.name ?? place(picked()))
                    : text("In the mist", "Dans la brume")
              }
              options={p.game.footRoutes}
              commit={walk}
              initial={awake() && c().scene === "arrival" && !p.surveying && !zoomed()}
              inspect={inspectOnly()}
              load={p.game.heroSurvival.viralLoadRatio}
              blocked={cell().state === "blocked"}
            />
          </Show>
          <Show when={awake()&&hereNow()&&beyond.edge()&&!run()&&localIndex()==null}>
            <UI.Group class="atlas-exits border-turn">
              <UI.Hint>{text("Beyond the first survey","Au-delà du premier relevé")} · 3 km</UI.Hint>
              <Index each={p.game.horizon?.steps??[]}>{step=>
                <UI.Button data-depart={step().to} onClick={()=>beyond.choose(step().to)}>
                  {step().to===24388?"Bel-Air": (text("Path ","Piste ")+["E","SE",p.fr?"SO":"SW",p.fr?"O":"W",p.fr?"NO":"NW","NE"][directions.findIndex(([q,r])=>{const [u,v]=axial(step().to);return u===p.game.heroMap.q+q&&v===p.game.heroMap.r+r})])}
                  <Icon name="arrow" size={16}/>
                </UI.Button>
              }</Index>
            </UI.Group>
          </Show>
          <Show when={awake()&&hereNow()&&hero()===home&&p.game.horizon&&!run()&&localIndex()==null&&!awaitingCrew()}>
             <UI.PlaceLink data-bel-air="" onClick={()=>{previewAt(turnoff);focus(turnoff)}}>
               <Icon name="route"/>{text("To Bel-Air · Find the turnoff","Vers Bel-Air · Repérer la sortie")}
             </UI.PlaceLink>
          </Show>
        </Show>,
        ()=>beyond.showing()?beyond.title():placeTitle(),
        () => (beyond.showing()?"atlas":run() ? "vault" : entered() === 46 ? "world" : "local"),
        ()=>beyond.showing()?beyond.back():clearFind(),
      )}
    </UI.Section>
  )
}
