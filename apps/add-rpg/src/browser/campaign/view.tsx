import { Community } from "./community"
import { AtTheMic } from "./field-recorder"
import { Tenant } from "./tenant"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { crystalAwake } from "./resonance"
import { preferences, changePreference } from "./preferences"
import {
  createSignal,
  createEffect,
  createMemo,
  on,
  createUniqueId,
  ErrorBoundary,
  lazy,
  Suspense,
  Index,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js"
import { useJourney } from "./travel"
import type { FootTrip } from "./map"
import { WORLD_RADIUS } from "./world-hex"
import { render } from "solid-js/web"
import {
  CAMPAIGN_ACTIONS,
  TOWN_FAMILIES,
  REGION_PLACES,
  CAMPAIGN_SCENES,
  campaignHints,
  campaignNotes,
  crossingArrival,
  type CampaignKey,
  type CampaignAction,
  type CampaignOffer,
} from "@aedventure/add-runtime-client"
import { readGameKey } from "./storage"
import { useCampaign } from "./campaign"
import { Icon, type Glyph } from "./glyph"
import { FirstSession } from "./first-session"
import { GameMenu } from "./menu"
import { CrossingLog } from "./crossing-log"
import { MAP_ID } from "@aedventure/add-runtime-client"
import { Pockets } from "./kit"
import { MapItem } from "./prologue"
import { useCrossing, RoadStory, RoadHeader } from "./crossing"
import { FieldMap } from "./map"
import { score } from "./sound"
import { ART } from "./art"
import "./design/style.css"
import "./design/expanse.css"
import "./design/world.css"

// Following the Hero doesn't need to parse the supply plan, the village
// workshop, a tactical board or the reel reader. Load each on first visit.
const ReturnHistory = lazy(async () => ({ default: (await import("./reels")).WorldHistory }))
const ReelsPanel = lazy(async () => ({
  default: (await import("./reels")).ReelsPanel,
}))
const Workshop = lazy(() => import("./workshop"))
const RelayCensus = lazy(async () => ({default:(await import("./census")).RelayCensus}))
const TuningReceipt = lazy(async () => ({default:(await import("./tuning")).TuningReceipt}))
const TuningReview = lazy(async () => ({default:(await import("./tuning")).TuningReview}))
const TuningProgress = lazy(async () => ({default:(await import("./tuning")).TuningProgress}))
const CrewBook = lazy(() => import("./town-crew"))
const TownPanel = lazy(async () => ({
  default: (await import("./town")).TownPanel,
}))
const DepthsPanel = lazy(async () => ({
  default: (await import("./depths")).DepthsPanel,
}))
const RegionPanel = lazy(async () => ({
  default: (await import("./region")).RegionPanel,
}))

const destinations = ["town", "depths", "region", "reels"] as const
type Destination = (typeof destinations)[number]

type Activity = Destination | "work" | "orders" | "stocks" | "survey"
const groups = {
  encounter: [
    "restore",
    "recruit",
    "travel",
    "cross",
    "descend",
    "listen",
    "salvage",
    "strike",
    "echo",
    "manual",
    "auto",
    "share",
    "keep",
    "loft",
    "stay",
    "charter",
    "seize",
    "repeat",
    "tune",
    "return",
  ],
  studio: ["choir", "overtone", "flywheel", "storage", "polish"],
}
const signed = (n: number) => (n > 0 ? "+" : "") + n
const duration = (s: number) =>
  s >= 3600
    ? Math.floor(s / 3600) + "h" + (s % 3600 >= 60 ? " " + Math.floor((s % 3600) / 60) + "m" : "")
    : s >= 60
      ? Math.floor(s / 60) + "m " + Math.floor(s % 60) + "s"
      : Math.floor(s) + "s"

function Prompt(props: { close: () => void; explicit?: boolean; children: JSX.Element }) {
  let dialog!: HTMLDialogElement
  const title = createUniqueId()
  onMount(() => {
    dialog.querySelector("h2")!.id = title
    dialog.showModal()
    if (dialog.querySelector("[data-tune-preview]")) dialog.scrollTop = 0
  })
  onCleanup(() => dialog.close())
  return (
    <UI.Dialog
      class="report"
      aria-labelledby={title}
      ref={dialog}
      onCancel={(event) => (props.explicit ? event.preventDefault() : props.close())}
    >
      {props.children}
    </UI.Dialog>
  )
}

function Campaign() {
  const campaign = useCampaign()
  const travel = useJourney<FootTrip>()
  const game = () => campaign.snapshot()!
  const c = () => game().campaign!
  const scene = () => CAMPAIGN_SCENES[c().scene]
  const awake = () => crystalAwake(game())
  const [fr, language] = createSignal(
    (readGameKey("aedventure.game.language") ?? navigator.language).startsWith("fr"),
  )
  createEffect(() => {
    document.documentElement.lang = fr() ? "fr" : "en"
    document.title = fr() ? "Aedventure · La Première Résonance" : "Aedventure · The First Resonance"
  })
  const toggleLanguage = () => {
    language(!fr())
    localStorage.setItem("aedventure.game.language", fr() ? "fr" : "en")
  }
  const [sound, enable] = createSignal(false)
  const [confirm, arm] = createSignal(false)
  const [pulse, beat] = createSignal(false)

  const [compact, minimize] = createSignal(false)
  const [expanded, expand] = createSignal(false)
  // Map selections retain the map's live sight check. An unrelated panel
  // opening or closing must not turn a misty preview into a named place.
  type Readable = (index: number) => boolean
  const [selected, select] = createSignal<{ index: number; readable?: Readable }>()
  const pick = (index?: number, readable?: Readable) => select(index == null ? undefined : { index, readable })
  const [focus, refocus] = createSignal(0)
  const [review, reviewOrders] = createSignal(false)
  let sheetBody: HTMLDivElement | undefined
  const siteCell = (id: number) => c().region.sites[id]?.cell
  const studio = () => siteCell(0)!
  const bresme = () => siteCell(1)!
  const heroCell = () => {
    const walk = c().field.walk
    if (walk) return walk.path[walk.cursor]
    const at = game().heroMap
    if(c().horizon?.trail.length)return c().field.position??studio()
    return game().hexes.findIndex((h) => h.q === at.q && h.r === at.r)
  }
  const cellIndex = () => selected()?.index ?? c().field.walk?.path.at(-1) ?? heroCell()
  const inMist = () => selected()?.readable?.(cellIndex()) === false
  const site = () => inMist() ? -1 : c().region.sites.findIndex((s) => s.cell === cellIndex())
  const base = () => site() === 0
  const caves = () => site() === 1
  const meeting = () =>
    !c().depths.run &&
    !c().field.walk &&
    ((c().field.position == null && cellIndex() === heroCell()) ||
      (caves() && !!(offer("travel") || offer("repeat") || offer("recruit"))))
  // Checkpoint and restore only the failed download and its inspected hex.
  // Inspecting a place never sends a movement command.
  const reopen = history.state?.campaignDestination
  if (reopen) {
    const { campaignDestination, campaignHex, ...rest } = history.state
    history.replaceState(rest, "")
    if (Number.isInteger(campaignHex)) pick(campaignHex)
  }
  const [openCrew, inspectCrew] = createSignal(false)
  const [activity, setActivity] = createSignal<Activity | undefined>(destinations.find((id) => id === reopen))
  const place = () => destinations.find((id) => id === activity())
  const [step, pulseStep] = createSignal(-1)
  const [roadOpen, setRoadOpen] = createSignal(false)
  const roadShown = () => roadOpen() || !!campaign.snapshot()?.campaign?.crossing?.active
  const closeRoad = () => setRoadOpen(false)
  const openRoad = () => setRoadOpen(true)
  const music = score(
    () => ({
      game: game(),
      panel: roadShown() ? "crossing" : (activity() ?? "map"),
    }),
    pulseStep,
  )
  const toggleSound = () => {
    if (sound()) music.stop()
    else {
      if (preferences().muted) changePreference({ muted: false })
      music.start()
    }
    enable(!sound())
  }

  const resetScroll = () => sheetBody?.scrollTo(0, 0)
  const enter = (to?: Activity, crew = false) => {
    inspectCrew(crew)
    arm(false)
    reviewOrders(false)
    setActivity(to)
    minimize(false)
    expand(!!to && to !== "region" && to !== "survey")
    resetScroll()
  }
  const inspect = (index: number, readable?: Readable) => {
    if (c().recorder?.pending || !game().hexes[index]) return
    pick(index, readable)
    if (site() < 0 || c().field.walk?.path.at(-1) === index) enter("survey")
    else if (site() > 1) enter(awake() ? "region" : "survey")
    else enter()
    refocus((n) => n + 1)
  }
  const follow = () => inspect(c().field.walk?.path.at(-1) ?? heroCell(), selected()?.readable)
  const showSite = (id: number) => {
    const i = siteCell(id)
    if (i == null) return
    pick(i)
    enter("region")
    refocus((n) => n + 1)
  }
  const commandPost = () => {
    const target = c().region.target
    showSite(target != null && siteCell(target) != null ? target : 0)
    reviewOrders(true)
    expand(true)
  }
  const dismiss = () => {
    minimize(true)
    expand(false)
    document.querySelector<SVGElement>(".field .grid")?.focus({ preventScroll: true })
  }
  const back = () => {
    if(c().horizon?.trail.length && activity()!=="survey"){enter("survey");return}
    if (activity() === "survey" && site() > 1 && awake()) enter("region")
    else if (activity() && (base() || caves()) && !c().field.walk) enter()
    else if (activity() && (activity() === "orders" || activity() === "stocks" || activity() === "reels"))
      inspect(cellIndex(), selected()?.readable)
    else dismiss()
  }
  const key = (e: KeyboardEvent) => {
    if (travel.busy() || e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]"))
      return
    if (roadOpen()) closeRoad()
    else if (game()?.campaign?.crossing?.active) campaign.openMenu()
    else if (!compact()) back()
  }
  onMount(() => window.addEventListener("keydown", key))
  onCleanup(() => window.removeEventListener("keydown", key))
  const send = (command: CampaignAction, acknowledged?: () => void) => {
    campaign.choose(command, acknowledged)
    music.accent(command)
  }
  onCleanup(music.stop)
  const text = (en: string, french: string) => (fr() ? french : en)
  const label = (id: CampaignKey) => text(...CAMPAIGN_ACTIONS[id])

  const names = () => ({
    town: text("Residents & workshops", "Habitants et ateliers"),
    depths: text("Explore the depths", "Explorer les profondeurs"),
    region: text("Supply lines", "Ravitaillement"),
    reels: text("Recordings, diary & saves", "Bandes, carnet et sauvegardes"),
    orders: text("Offline orders", "Ordres hors ligne"),
    work: text("Tune the Crystal", "Régler le Cristal"),
    stocks: text("Reserves", "Réserves"),
    survey: text("Explore", "Explorer"),
  })
  // Browsers and Solid can cache a failed dynamic import for this
  // document. Selecting the hex again cannot reliably retry the same URL.
  // The bundler can mark a failed stylesheet as seen. A second import
  // would then render an unstyled area. Offer recovery until a fresh load.
  const failedAreas = new Set<Destination>()
  const Recovery = () => {
    failedAreas.add(place()!)
    const [busy, checking] = createSignal(false)
    const [message, status] = createSignal("")
    let controller: AbortController | undefined
    onCleanup(() => controller?.abort())
    const retry = async () => {
      if (busy() || campaign.report()) return
      checking(true)
      status("")
      const attempt = new AbortController()
      controller = attempt
      const timeout = setTimeout(() => attempt.abort(), 8000)
      try {
        const response = await fetch(location.href, {
          cache: "no-store",
          signal: attempt.signal,
        })
        if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) throw Error()
        clearTimeout(timeout)
        if (!(await campaign.checkpoint())) {
          status(
            text("Could not save. Stay here and check storage.", "Échec de sauvegarde. Vérifie le stockage."),
          )
          return
        }
        if (attempt.signal.aborted || campaign.report() || document.hidden) return
        history.replaceState(
          {
            ...history.state,
            campaignDestination: place(),
            campaignHex: cellIndex(),
          },
          "",
        )
        location.reload()
      } catch {
        status(text("Check your connection and try again.", "Vérifie ta connexion et réessaie."))
      } finally {
        clearTimeout(timeout)
        checking(false)
      }
    }
    return (
      <UI.Group class="area-recovery">
        <UI.Heading>{names()[place()!]}</UI.Heading>
        <UI.Paragraph>
          {text(
            "This area couldn’t open. You can keep playing in the Studio.",
            "Zone inaccessible. Tu peux continuer à jouer au Studio.",
          )}
        </UI.Paragraph>
        <UI.Primary disabled={busy()} data-retry="area" onClick={retry}>
          {busy()
            ? text("Checking…", "Vérification…")
            : text("Save and reload this area", "Sauvegarder et recharger cette zone")}
        </UI.Primary>
        <UI.Paragraph role="status">{message()}</UI.Paragraph>
        <UI.TextButton data-retry="leave" onClick={dismiss}>
          <Icon name="back" size={16} />
          {text("Back to the map", "Retour à la carte")}
        </UI.TextButton>
      </UI.Group>
    )
  }
  const council = () => c().scene === "council"
  const art = () => ART[caves() ? "bresme" : council() ? "council" : "studio"]
  const cave = () => scene().place === "bresme"
  const offer = (id: CampaignKey) => game().campaignActions?.find((o) => o.action === id)

  const findUpgrade = (upgrade: "flywheel" | "storage") => {
    const crew = game().roster.totalCrew
    inspect(studio())
    if (crew) enter("work")
    const next = crew ? upgrade : game().base.studioRestored ? "recruit" : "restore"
    const goal =
      sheetBody?.querySelector<HTMLButtonElement>(`[data-action=${next}]:not(:disabled)`) ??
      (!crew ? sheetBody?.querySelector<HTMLButtonElement>(".encounter [data-action]:not(:disabled)") : undefined)
    goal?.scrollIntoView({ block: "nearest" })
    goal?.focus({ preventScroll: true })
  }
  const choose = (action: CampaignKey) => {
    if (travel.busy()) return
    if (action === "tune" && !confirm()) {
      arm(true)
      return
    }
    if (!offer(action)?.enabled) return
    const outward = action === "travel" || action === "repeat"
    const homeward = action === "share" || action === "keep" || action === "return"
    // The story uses the protected corridor, not an arbitrary scouting
    // path. Entering the caves while already there costs no second trip.
    if (homeward || (outward && heroCell() !== bresme())) {
      const road = access()
      const path = homeward ? [...road.path].reverse() : road.path
      if (path.length > 1 && heroCell() === path[0]) {
        travel.start(
          { path, seconds: road.seconds, local: false, from: path[0], start: c().field.local },
          road.seconds,
          (ack) => send(action, ack),
        )
        return
      }
    }
    arm(false)
    send(action)
    if (action === "play") {
      beat(true)
      setTimeout(() => beat(false), 950)
    }

    if (action === "flywheel") enter("orders")
  }
  const bassRate = () => game().power.basslineGenerationPerSecond * game().power.basslineOutputMultiplier
  const chorusRate = () =>
    game().power.chorusGenerationPerSecond * game().power.chorusOutputMultiplier -
    game().power.activeUpkeepPerSecond
  const price = (o: CampaignOffer) =>
    [
      o.bass ? o.bass + text(" Bassline", " Basses") : "",
      o.chorus ? o.chorus + text(" Chorus", " Chœur") : "",
      o.rings ? text("Bubble ring ", "Anneau ") + o.rings : "",
    ]
      .filter(Boolean)
      .join(" + ")
  // This is a rate projection for the opening, before staffing and orders
  // can change consumption. The worker always decides when to enable a choice.
  const access = () => game().bresmeAccess!
  const targetStock = (id: CampaignKey) =>
    id === "recruit" && !access().recruitReady ? access().recruitmentBass : (offer(id)?.bass ?? 0)
  const openingWait = (id: CampaignKey) => {
    if (id !== "restore" && id !== "recruit") return ""
    const cost = offer(id)
    if (!cost || cost.enabled || bassRate() <= 0) return ""
    if (id === "recruit" && c().crewArrival > 0) return ""
    const seconds = Math.ceil((targetStock(id) - game().resources.bassline) / bassRate())
    if (seconds <= 0) return text("Check map", "Voir la carte")
    return text("Idle ~", "Attente ~") + duration(seconds)
  }
  const ActionButton = (props: { id: CampaignKey; first?: boolean }) => {
    const id = () => props.id
    const risk = () => id() === "descend" || id() === "seize" || id() === "tune"
    const disabled = () => id() !== "tune" && !offer(id())?.enabled
    const funding = () => !!openingWait(id())
    // Orders and Stocks can link to an upgrade before it is affordable. Keep that
    // target focusable, with eligibility still enforced by choose().
    const linkable = () => id() === "flywheel" || id() === "storage" || funding()
    const details = () => {
      const current = offer(id())
      if (!current) return ""
      if (id() === "storage" && current.chorus > game().resources.chorus) {
        const wait = chorusRate() > 0
          ? text("Chorus in ", "Chœur dans ") +
            Math.ceil((current.chorus - game().resources.chorus) / chorusRate()) + " s"
          : text("Assign a singer to the Crystal", "Affecte une voix au Cristal")
        return [price(current), campaignHints(c(), text).storage, wait].join(" · ")
      }
      if (id() === "recruit" && funding()) {
        const threshold = Math.ceil(targetStock("recruit") * 10) / 10
        return (
          game().resources.bassline.toFixed(1) +
          " / " +
          threshold +
          text(" Bassline to reach ring ", " Basses pour l’anneau ") +
          access().requiredRing
        )
      }
      if (id() === "travel" || id() === "repeat") {
        if (!access().recruitReady)
          return (
            text("Protect the road to ring ", "Protège la route jusqu’à l’anneau ") + access().requiredRing
          )
        if (!access().travelReady)
          return text(
            "Recover at the Studio before setting out",
            "Reprends des forces au Studio avant de partir",
          )
        return (
          access().hours +
          text(" h each way · ", " h par trajet · ") +
          access().exposedSteps +
          text(" hexes outside", " cases à découvert")
        )
      }
      if (id() === "tune" && game().tuning) {
        const tuning = game().tuning!
        if (tuning.wait > 0) return text("Ready in ", "Disponible dans ") + Math.ceil(tuning.wait) + " s"
        return text("Next cycle", "Prochain cycle") + " · ×" + tuning.current.toFixed(2) + " → ×" + tuning.next.toFixed(2)
      }
      const paid = funding() ? (Math.floor(game().resources.bassline * 10) / 10).toFixed(1) + " / " : ""
      return [paid + price(current), campaignHints(c(), text)[id()]].filter(Boolean).join(" · ")
    }
    return (
      <Show when={!!offer(id()) && !(id() === "recruit" && c().crewArrival > 0)}>
        <UI.Action
          data-action={id()}
          classList={{
            gold: !!props.first && !risk() && !disabled(),
            risky: risk(),
            funding: funding(),
          }}
          disabled={disabled() && !linkable()}
          aria-disabled={disabled() ? "true" : undefined}
          onClick={() => choose(id())}
        >
          <UI.Inline>
            <UI.Strong>
              {id() === "recruit" && funding() ? text("Extend the Bubble", "Étendre la Bulle") : label(id())}
            </UI.Strong>
            <Show when={openingWait(id())}>{(wait) => <UI.Emphasis class="wait">{wait()}</UI.Emphasis>}</Show>
            <Show when={details()}>
              <UI.Hint>{details()}</UI.Hint>
              <Show when={funding()}>
                <UI.Inline class="funds" aria-hidden="true">
                  <UI.Accent style={geometry.progress(game().resources.bassline, targetStock(id()))} />
                </UI.Inline>
              </Show>
            </Show>
          </UI.Inline>
          <Show when={!disabled()}>
            <Icon name={risk() ? "warning" : "arrow"} size={21} />
          </Show>
        </UI.Action>
      </Show>
    )
  }

  const options = (group: keyof typeof groups) =>
    game()
      .campaignActions?.map((a) => a.action)
      .filter((id) => groups[group].includes(id)) ?? []
  const Choices = (p: { group: keyof typeof groups }) => (
    <UI.Choices>
      <Index each={options(p.group)}>{(id, i) => <ActionButton id={id()} first={i === 0} />}</Index>
    </UI.Choices>
  )
  const drumGain = () => {
    const room = game().resources.basslineCap - game().resources.bassline
    if (room <= 0) return text("Full", "Plein")
    const amount = room < 0.1 ? "<0.1" : "+" + Math.min(4, Math.floor(room * 10) / 10)
    return (fr() ? amount.replace(".", ",") : amount) + text(" Bassline", " Basses")
  }
  const Band = (p: { icon: Glyph; name: string; amount: number; cap: number; rate: number }) => (
    <UI.Group
      class="band"
      classList={{ bass: p.icon === "bass", chorus: p.icon === "chorus", harmonics: p.icon === "harmonics" }}
    >
      <Icon name={p.icon} size={25} />
      <UI.Group>
        <UI.Hint>{p.name}</UI.Hint>
        <UI.Group class="readout">
          <UI.Bold>{p.amount.toFixed(1)}</UI.Bold>
          <UI.Inline> / {p.cap}</UI.Inline>
          <UI.Emphasis>
            {p.amount >= p.cap && p.rate > 0 ? text("Full", "Plein") : signed(+p.rate.toFixed(2)) + "/s"}
          </UI.Emphasis>
        </UI.Group>
        <UI.Group class="track">
          <UI.Accent style={geometry.progress(p.amount, p.cap)} />
        </UI.Group>
      </UI.Group>
    </UI.Group>
  )

  const newStudio = () => !!c().opening && !c().crewArrival && !game().roster.totalCrew && base()
  const showPlaces = () => !newStudio() || expanded()
  const Encounter = () => (
    <UI.Article class="encounter" data-scene={c().scene}>
      <Show when={expanded()}>
        <UI.Image
          class="site-painting"
          width="640"
          height="320"
          src={art().src}
          alt={art().alt[fr() ? 1 : 0]}
        />
      </Show>
      <Show when={c().deep && cave() && c().route.length > 0}>
        <UI.Group class="trail">
          {text("Lower tunnels", "Galeries")} {Math.min(c().room + 1, c().route.length)} / {c().route.length}
          <Index each={c().route}>
            {(room, i) => (
              <UI.Inline classList={{ done: i < c().room, current: i === c().room }}>
                {i > c().room ? "?" : <Icon name={room() === "fight" ? "blade" : "memory"} size={14} />}
              </UI.Inline>
            )}
          </Index>
        </UI.Group>
      </Show>
      <Show
        when={!newStudio()}
        fallback={<FirstSession game={game()} fr={fr()} send={send} expanded={expanded()} />}
      >
        <UI.Story aria-live="polite">
          {c().crewArrival > 0
            ? text(
                "Two figures leave the caves. The drums keep time until they reach the light.",
                "Deux silhouettes quittent les grottes. Le tambour marque le pas jusqu’à la lumière.",
              )
            : text(...(crossingArrival(c()) ?? scene().text))}
        </UI.Story>
        <Show when={game().activeCombat}>
          {(fight) => (
            <UI.Group class="fight">
              <UI.Strong>
                <Icon name="blade" />
                {text("Round", "Tour")} {fight().round + 1} · {c().auto ? "Auto" : text("Your move", "À toi")}
              </UI.Strong>
              <UI.Paragraph>
                {text("Hero", "Héros")} {Math.ceil(fight().heroHp)} / {fight().heroHpMax} ·{" "}
                {text("Giant rat", "Rat géant")} {Math.ceil(fight().creatureHp)} / {fight().creatureHpMax}
              </UI.Paragraph>
            </UI.Group>
          )}
        </Show>

        <Choices group="encounter" />
        <Index each={campaignNotes(c(), text)}>{(note) => <UI.Note>{note()}</UI.Note>}</Index>
      </Show>
    </UI.Article>
  )
  const Settlement = () => (
    <>
      <UI.Group class="eyebrow">
        {text("Settlement", "Village")} · {game().roster.totalCrew + 1} {text("residents", "habitants")}
      </UI.Group>
      <UI.Heading>Studio Echo</UI.Heading>
      <UI.Paragraph>
        {text("Drummer level", "Niveau de percussion")} {game().heroProgress.drummerLevel} ·{" "}
        {Math.floor(game().heroProgress.drummerXp)} XP
      </UI.Paragraph>
      <Show when={c().allies + c().rebellions > 0}>
        <UI.Paragraph>
          {text("Allied settlements", "Villages alliés")} {c().allies} · {text("Rebellions", "Rébellions")}{" "}
          {c().rebellions}
        </UI.Paragraph>
      </Show>
      <Show
        when={game().roster.totalCrew > 0}
        fallback={
          <UI.Note>
            {text(
              "Restore the Studio and welcome two survivors to unlock work assignments and upgrades.",
              "Restaure le Studio et accueille deux survivants pour débloquer les postes et améliorations.",
            )}
          </UI.Note>
        }
      >
        <Show when={!c().town.band}>
          <UI.Paragraph>
            {text("Crew", "Équipe")} ·{" "}
            {c().overtone
              ? text("Synth and voice", "Synthé et voix")
              : text("Drum and voice", "Tambour et voix")}
            {game().roster.totalCrew === 4 ? text(" + loft duo", " + duo du grenier") : ""}
          </UI.Paragraph>
        </Show>
        <UI.Paragraph>
          {text("Drive", "Production")} {game().crystalCircle.outputLevel} · {text("Storage", "Stockage")}{" "}
          {game().crystalCircle.storageLevel} · {text("Polish", "Poli")}{" "}
          {game().crystalCircle.fieldPolishLevel}
        </UI.Paragraph>
        <UI.Note>
          {text(
            "Upgrades spend stored sound. Your Bubble can shrink as you build.",
            "Les travaux puisent dans les réserves sonores. La Bulle peut se rétracter.",
          )}
        </UI.Note>
      </Show>
    </>
  )

  const marching = () => c().region.policy === "march"
  // Display the offline rules from campaign_tick. Elapsed credit and every
  // change below come from the worker, including partial shifts and caps.
  const schedules = () => ({
    watch: { percent: 25, limit: 3 + c().chronicle.springs + " min" },
    gather: { percent: 65, limit: "1 h" },
    patrol: { percent: 85, limit: "8 h" },
  })
  const schedule = (order: keyof ReturnType<typeof schedules>) => {
    const { percent, limit } = schedules()[order]
    return percent + text("% for up to ", " % pendant au plus ") + limit
  }
  const awayBeforeInvitation = () =>
    !game().roster.totalCrew && (c().field.position != null || !!c().field.walk)
  const canFindUpgrade = (id: "flywheel" | "storage") =>
    game().roster.totalCrew
      ? !!offer(id)
      : !c().crewArrival && !awayBeforeInvitation() && !c().tenant?.rounds && !c().discovery?.run
  const UpgradeLock = (props: { storage?: boolean }) => {
    const reason = () => {
      if (c().crewArrival > 0) {
        const seconds = Math.ceil(c().crewArrival)
        return text(
          `The two survivors arrive in ${seconds} s. Then you can upgrade the Studio.`,
          `Les deux survivants arrivent dans ${seconds} s. Tu pourras alors améliorer le Studio.`,
        )
      }
      if (awayBeforeInvitation())
        return text(
          "Return to Studio Echo to welcome the crew and unlock upgrades.",
          "Rentre au Studio Echo pour accueillir l’équipe et débloquer les améliorations.",
        )
      if (props.storage && game().crystalCircle.storageLevel >= 4)
        return text(
          "Storage at maximum. Raise Harmonics to extend the Bubble.",
          "Stockage maximal. Augmente les Harmoniques pour étendre la Bulle.",
        )
      return text(
        "Finish the encounter to upgrade the Studio.",
        "Termine la rencontre pour améliorer le Studio.",
      )
    }
    return <UI.Note data-storage-wait="">{reason()}</UI.Note>
  }
  const Orders = () => {
    const policies = ["watch", "gather", "patrol"] as const
    const terms = () => ({
      watch:
        schedule("watch") +
        text(". No campaigns or village spending.", ". Aucune campagne ni dépense du village."),
      gather:
        schedule("gather") +
        text(
          ". Work and trade can spend supplies. No raids.",
          ". Les ateliers et le commerce peuvent dépenser des provisions. Pas de raids.",
        ),
      patrol:
        schedule("patrol") +
        text(
          ". Every 90s of production, spend 8 Bassline above reserve for a memory. The Bubble may shrink. March can attack offline.",
          ". Toutes les 90 s de production, 8 Basses au-delà de la réserve donnent un souvenir. La Bulle peut rétrécir. La Marche peut attaquer hors ligne.",
        ),
    })
    return (
      <UI.Section class="orders">
        <UI.Group class="eyebrow">{text("Offline strategy", "Stratégie hors ligne")}</UI.Group>
        <UI.Heading>{text("While you’re away", "En ton absence")}</UI.Heading>
        <UI.Paragraph>
          {text(
            "Your Hero’s fights and story choices wait for you.",
            "Les combats du héros et les choix du récit t’attendent.",
          )}
        </UI.Paragraph>
        <Show when={marching()}>
          <UI.Paragraph class="warn">
            {text(
              "March is active in Touraine. Watch and Gather pause attacks only while away. Patrol allows offline attacks. Choose Hold in Touraine to stop them.",
              "Marche active en Touraine. Les ordres Veille et Collecte suspendent les attaques en ton absence. Patrouilles les autorise. Choisis Veille en Touraine pour les arrêter.",
            )}
          </UI.Paragraph>
          <UI.TextButton data-review="march" onClick={commandPost}>
            {text("Review March orders", "Vérifier les ordres de Marche")} <Icon name="arrow" size={16} />
          </UI.TextButton>
        </Show>
        <UI.Group class="policies">
          {policies.map((id) => (
            <Show when={c().orders === id || offer(id)}>
              <UI.Action
                type="button"
                classList={{ risky: id === "patrol" }}
                aria-pressed={c().orders === id}
                data-action={id}
                disabled={c().orders === id || !offer(id)?.enabled}
                onClick={() => choose(id)}
              >
                <UI.Inline>
                  <UI.Strong>{label(id)}</UI.Strong>
                  <UI.Hint>{terms()[id]}</UI.Hint>
                </UI.Inline>
                <Icon name={c().orders === id ? "save" : id === "patrol" ? "warning" : "arrow"} size={20} />
              </UI.Action>
            </Show>
          ))}
        </UI.Group>
        <Show when={!c().automation}>
          <UI.Note>
            {text(
              "Fit the Studio flywheel for an hour of gathering. Patrols also need one memory.",
              "Installe le volant pour une heure de collecte. Les patrouilles demandent aussi un souvenir.",
            )}
          </UI.Note>
          <Show when={canFindUpgrade("flywheel")} fallback={<UpgradeLock />}>
            <UI.TextButton data-unlock="gather" onClick={() => findUpgrade("flywheel")}>
              {game().roster.totalCrew
                ? text("Find the flywheel", "Trouver le volant")
                : text("Welcome the survivors first", "Accueillir les survivants d’abord")}{" "}
              <Icon name="arrow" />
            </UI.TextButton>
          </Show>
        </Show>
        <Show when={c().automation && !c().memory}>
          <UI.Note>
            {text(
              "Bring back a memory to unlock patrols and their reserve.",
              "Rapporte un souvenir pour débloquer les patrouilles et leur réserve.",
            )}
          </UI.Note>
        </Show>
        <Show when={c().decision}>
          <UI.TextButton onClick={commandPost}>
            <Icon name="region" />
            {text("Regional strategy and supply reserve", "Stratégie et réserve de provisions")}
            <Icon name="arrow" size={16} />
          </UI.TextButton>
        </Show>
        <Show when={offer("reserveMore") || offer("reserveLess")}>
          <UI.Group class="reserve">
            <UI.Button disabled={!offer("reserveLess")} onClick={() => choose("reserveLess")}>
              −10
            </UI.Button>
            {text("Reserve", "Réserve")} {c().reserve}
            <UI.Button disabled={!offer("reserveMore")} onClick={() => choose("reserveMore")}>
              +10
            </UI.Button>
          </UI.Group>
        </Show>
      </UI.Section>
    )
  }

  const ReturnDetails = () => {
    const [expanded, expand] = createSignal(false)
    const after = () => c().absence?.mandate?.[2]
    return <Show when={after() != null && c().world?.events.some(e => e.id > after()!)}>
      <UI.Disclosure class="note" data-return="history" onToggle={e => expand(e.currentTarget.open)}>
        <UI.Summary>{text("What happened while I was away?", "Que s’est-il passé en mon absence ?")}</UI.Summary>
        <Show when={expanded()}>
          <Suspense fallback={<UI.Note>{text("Reading the journal…", "Lecture du journal…")}</UI.Note>}>
            <ReturnHistory game={game()} fr={fr()} receipt />
          </Suspense>
        </Show>
      </UI.Disclosure>
    </Show>
  }

  const Receipt = () => {
    const l = c().ledger
    const rows: [string, number, boolean?][] = [
      [text("Bassline", "Basses"), l.bass],
      [text("Chorus", "Chœur"), l.chorus],
      [text("Memories", "Souvenirs"), l.memories],
      [text("From patrols", "Dont patrouilles"), c().lastPatrols, true],
      [text("Village shifts", "Quarts"), l.shifts, true],
      [text("Region turns", "Tours régionaux"), l.turns, true],
      [text("Packs", "Colis"), l.supplies],
      [text("Trust", "Confiance"), l.trust],
      [text("Relays", "Relais"), l.holdings],
      [text("Attacks", "Attaques"), l.strikes, true],
    ]
    const entries = rows.filter(([, v]) => v !== 0)
    if (!entries.length) return <UI.Inline>{text("No changes to report.", "Aucun changement.")}</UI.Inline>
    return entries.map(([name, value, count]) => {
      const amount =
        Math.abs(value) < 0.1 ? (value < 0 ? "−" : "+") + "<0.1" : count ? value : signed(+value.toFixed(1))
      return (
        <UI.Inline>
          {name}
          <UI.Bold classList={{ loss: value < 0 }}>{amount}</UI.Bold>
        </UI.Inline>
      )
    })
  }

  // Field conversion changes with the crew and equipment. Use the same
  // next-ring cost as the map, never a hard-coded ring or storage level.
  const nextBass = () => Math.ceil(access().nextBass * 10) / 10
  const cappedReach = () =>
    bubble().stabilizedRing < WORLD_RADIUS && nextBass() > game().resources.basslineCap
  const Capacity = () => (
    <Show when={cappedReach() || c().crewArrival > 0}>
      <Show when={canFindUpgrade("storage")} fallback={<UpgradeLock storage />}>
        <UI.Action data-unlock="storage" onClick={() => findUpgrade("storage")}>
          <UI.Inline>
            <UI.Strong>
              {game().roster.totalCrew
                ? text("Find the storage upgrade", "Voir l’agrandissement")
                : offer("recruit")
                  ? text("Welcome the crew first", "Accueillir d’abord l’équipe")
                  : text("Unlock storage at the Studio", "Débloquer les réserves au Studio")}
            </UI.Strong>
            <UI.Hint data-field="capacity">
              {text("Ring ", "Anneau ")}
              {bubble().stabilizedRing + 1} · {nextBass().toLocaleString(fr() ? "fr" : "en")}
              {text(" Bassline · max ", " Basses · max. ")}
              {game().resources.basslineCap}
            </UI.Hint>
          </UI.Inline>
          <Icon name="arrow" />
        </UI.Action>
      </Show>
    </Show>
  )
  const Stocks = () => (
    <UI.Group class="inventory">
      <Band
        icon="bass"
        name={text("Bassline", "Basses")}
        amount={game().resources.bassline}
        cap={game().resources.basslineCap}
        rate={bassRate()}
      />
      <Capacity />
      <Band
        icon="chorus"
        name={text("Chorus", "Chœur")}
        amount={game().resources.chorus}
        cap={game().resources.chorusCap}
        rate={chorusRate()}
      />
      <Band
        icon="harmonics"
        name={text("Harmonics", "Harmoniques")}
        amount={game().resources.harmonics}
        cap={game().resources.harmonicsCap}
        rate={game().power.harmonicsGenerationPerSecond * game().power.harmonicsOutputMultiplier}
      />

      <UI.Paragraph>
        {text("Residents", "Habitants")} · {game().base.occupantCount + c().town.residents.length}
        <UI.Break />
        {text("Memories", "Souvenirs")} · {c().memory} {c().cargo > 0 ? "+" + c().cargo : ""}
        <UI.Break />
        {text("Viral load", "Charge virale")} · {Math.round(game().heroSurvival.viralLoadRatio * 100)}%
      </UI.Paragraph>
      <UI.Paragraph>
        Cycle {String(c().cycle).padStart(2, "0")} · {text("Drummer level", "Niveau de percussion")}{" "}
        {game().heroProgress.drummerLevel}
      </UI.Paragraph>
      <UI.Note>
        {text(
          "Stored Bassline carries the Bubble across the land. Spending can shrink the safe ground after ten seconds.",
          "Les Basses stockées étendent la Bulle. Une dépense peut la réduire après dix secondes.",
        )}
      </UI.Note>
      <UI.Paragraph>{campaign.saved() ? text("Saved here", "Sauvé ici") : "…"}</UI.Paragraph>
      <UI.Link class="plain" href="./">
        {text("Title screen", "Accueil")}
      </UI.Link>
    </UI.Group>
  )
  const bubble = () => game().bubble
  const threshold = () =>
    bubble().targetRing < bubble().stabilizedRing
      ? bubble().holdSecondsRemaining > 0
        ? text("Shrinks in ", "Repli dans ") + Math.ceil(bubble().holdSecondsRemaining) + " s"
        : text("Shrinking to ", "Repli vers ") + bubble().targetRing
      : bubble().stabilizedRing >= WORLD_RADIUS
        ? text("Full reach", "Portée maximale")
        : cappedReach() && game().resources.bassline >= game().resources.basslineCap
          ? text("Storage limit", "Limite de stock")
          : text("Next ", "À ") + nextBass() + text(" Bassline", " Basses")
  const Header = (p: { busy: boolean }) => (
    <UI.Header class="skyline" classList={{ quiet: !awake() }} inert={p.busy}>
      <Show when={awake()}>
        <UI.Button
          data-tool="stocks"
          class="ear"
          title={names().stocks}
          aria-label={
            names().stocks +
            " · " +
            text("Bassline ", "Basses ") +
            game().resources.bassline.toFixed(1) +
            " · " +
            text("Bubble ", "Bulle ") +
            bubble().stabilizedRing +
            " · " +
            threshold()
          }
          onClick={() => enter("stocks")}
        >
          <Icon name="bass" size={20} />
          <UI.Inline class="reserve-rate">
            <UI.Bold>
              {text("Bassline", "Basses")} {game().resources.bassline.toFixed(1)}
            </UI.Bold>
            <UI.Hint>
              {game().resources.bassline >= game().resources.basslineCap
                ? text("Full", "Plein")
                : signed(+bassRate().toFixed(2)) + "/s"}
              <Show when={game().roster.totalCrew}>
                <UI.Inline class="secondary-rate">
                  {" "}
                  · {text("Chorus", "Chœur")} {Math.floor(game().resources.chorus)}
                </UI.Inline>
              </Show>
            </UI.Hint>
          </UI.Inline>
          <UI.Inline class="field-meter">
            <UI.Bold>
              {text("Bubble", "Bulle")} <UI.Inline class="ring-word">{text("ring", "anneau")} </UI.Inline>
              {bubble().stabilizedRing}/{WORLD_RADIUS}
            </UI.Bold>
            <UI.Hint data-field="threshold">{threshold()}</UI.Hint>
            <UI.Inline class="field-progress" aria-hidden="true" style={geometry.rings(WORLD_RADIUS)}>
              <UI.Inline
                style={geometry.progress(bubble().stabilizedRing + bubble().frontierProgress, WORLD_RADIUS)}
              />
            </UI.Inline>
          </UI.Inline>
        </UI.Button>
      </Show>
      <Pockets game={game()} fr={fr()} busy={p.busy} onMap={openRoad} openBag={campaign.openBag} />
      <UI.Group class="instruments">
        <Show when={awake()}>
          <UI.Button
            data-tool="orders"
            aria-label={names().orders}
            title={names().orders}
            classList={{ warned: marching() }}
            onClick={() => enter("orders")}
          >
            <Icon name="orders" />
            <UI.Inline>{marching() ? text("March", "Marche") : label(c().orders)}</UI.Inline>
          </UI.Button>
          <UI.Button
            data-tool="journal"
            aria-label={names().reels}
            title={names().reels}
            onClick={() => enter("reels")}
          >
            <Icon name="reels" />
            <UI.Inline>{text("Recordings", "Bandes")}</UI.Inline>
          </UI.Button>
        </Show>
        <UI.Button
          data-tool="more"
          data-game-menu="open"
          aria-label="Menu"
          aria-haspopup="dialog"
          disabled={p.busy}
          onClick={campaign.openMenu}
        >
          <Icon name="more" />
        </UI.Button>
      </UI.Group>
    </UI.Header>
  )

  const title = () =>
    activity()
      ? names()[activity()!]
      : meeting()
        ? text(...scene().title)
        : base()
          ? "Studio Echo"
          : text("Bresme caves", "Grottes de Bresme")
  const community = () => {
    const cell = game().hexes[cellIndex()]
    return cell && game().communities?.find((a) => a.at[0] === cell.q && a.at[1] === cell.r)
  }
  const visiting = () => !!community() && cellIndex() === heroCell() && mapContent()
  const delving = () => visiting() && community()!.vaults.some((v) => v[1][0])
  const localOrders = () => visiting() || (mapContent() && !!activity() && cellIndex() === heroCell() && !!game().storyChoices?.length)
  const locationName = () => {
    const cell = game().hexes[cellIndex()]
    if (inMist()) return text("In the mist", "Dans la brume") + " · " + cell.q + ", " + cell.r
    if (visiting()) return cell.q + ", " + cell.r
    if (community()) return text(...community()!.name) + " · " + cell.q + ", " + cell.r
    return (
      (base()
        ? "Studio Echo"
        : caves()
          ? "Bresme"
          : site() >= 0
            ? REGION_PLACES[site()].name
            : text("Hex", "Case")) +
      " · " +
      cell.q +
      ", " +
      cell.r
    )
  }
  const routeNow = () =>
    c().crewArrival > 0
      ? text("Survivors arrive in ", "Arrivée dans ") + Math.ceil(c().crewArrival) + " s"
      : text("Bresme · ", "Bresme · ") +
        access().protectedSteps +
        "/" +
        (access().path.length - 1) +
        text(" sheltered", " à l’abri")
  const Local = () => (
    <UI.Group class="local">
      <Show when={meeting()}>
        <Show when={!c().tenant?.rounds}><Encounter /></Show>
        <Show when={base()}>
          <Tenant game={game()} send={send} fr={fr()}/>
        </Show>
      </Show>
      <Show when={caves() && c().depths.run}>
        <UI.Primary data-local="resume" onClick={() => enter("depths")}>
          <Icon name="depths" />
          {text("Rejoin your Hero underground", "Rejoindre le héros sous terre")}
          <Icon name="arrow" />
        </UI.Primary>
      </Show>
      <Show when={c().field.walk}>
        <UI.Action data-local="follow" onClick={follow}>
          <Icon name="hero" />
          {text("Follow the scout", "Suivre l’éclaireur")}
          <Icon name="arrow" />
        </UI.Action>
      </Show>
      <Show when={base() && showPlaces()}>
        <Show when={c().scene !== "arrival"}>
          <UI.PlaceLink data-local="route" onClick={() => inspect(bresme())}>
            <Icon name="route" />
            {routeNow()}
            <Icon name="arrow" />
          </UI.PlaceLink>
        </Show>
        <Show when={game().roster.totalCrew > 0}>
          <UI.PlaceLink data-local="work" onClick={() => enter("work")}>
            <Icon name="crystal" />
            {text("Upgrade the Studio", "Améliorer le Studio")}
            <Icon name="arrow" />
          </UI.PlaceLink>
        </Show>
        <UI.PlaceLink data-local="town" onClick={() => enter("town")}>
          <Icon name="town" />
          {game().roster.totalCrew
            ? text("Meet the residents", "Retrouver les habitants")
            : text("Inspect the empty yard", "Examiner la cour déserte")}
          <Icon name="arrow" />
        </UI.PlaceLink>
      </Show>
      <Show when={visiting()}>
        <Community report={community()!} fr={fr()} />
      </Show>
      <Show when={cellIndex() === heroCell() && game().storyChoices?.length}>
        <UI.Disclosure data-stories="" open={!!visiting()}>
          <UI.Summary>{delving() ? text("Choose a move", "Choisir un geste") : text("Here and now", "Ici et maintenant")} · {game().storyChoices?.length}</UI.Summary>
          <Index each={game().storyChoices}>{(row, index) =>
            <UI.Group>
              <Show when={!delving() && game().storyChoices?.[index-1]?.title[0] !== row().title[0]}>
                <UI.Strong>{text(...row().title)}</UI.Strong>
              </Show>
              <Show when={game().storyChoices?.[index-1]?.story[0] !== row().story[0]}>
                <UI.Paragraph>{text(...row().story)}</UI.Paragraph>
              </Show>
              <UI.Action data-story={row().id} disabled={!row().enabled}
                onClick={() => {
                  send({ compose: [row().key, row().revision] })
                  if (visiting()) { expand(true); resetScroll() }
                }}>
                {text(...row().label)}
              </UI.Action>
            </UI.Group>
          }</Index>
        </UI.Disclosure>
      </Show>
      <Show when={caves()}>
        <Show when={!c().depths.run && c().scene !== "fight"}>
          <UI.PlaceLink data-local="depths" onClick={() => enter("depths")}>
            <Icon name="depths" />
            {heroCell() === bresme() && !c().field.walk
              ? text("Ask about the side passage", "Demander le passage annexe")
              : names().depths}
            <Icon name="arrow" />
          </UI.PlaceLink>
        </Show>
        <UI.PlaceLink data-local="survey" onClick={() => enter("survey")}>
          <Icon name="route" />
          {routeNow()}
          <Icon name="arrow" />
        </UI.PlaceLink>
      </Show>
      <Show when={awake() && (base() || caves()) && showPlaces()}>
        <UI.PlaceLink data-local="region" onClick={() => enter("region")}>
          <Icon name="region" />
          {names().region}
          <Icon name="arrow" />
        </UI.PlaceLink>
      </Show>
    </UI.Group>
  )
  const mapContent = () => !activity() || activity() === "survey" || (activity() === "region" && !review())
  const Sheet = (p: {
    busy: boolean
    survey: JSX.Element
    walking: JSX.Element
    findTitle?: string
    findLevel?: string
    clear?: () => void
  }) => (
    <UI.Sheet
      class="here"
      inert={p.busy}
      data-mode={activity() ?? "local"}
      data-index={cellIndex()}
      classList={{
        narrative: mapContent(),
        "campaign-page": newStudio() && meeting() && !activity() && !p.findTitle,
        folded: compact(),
        raised: expanded(),
        broad: !!place() && place() !== "region",
        discovering: !!p.findTitle && mapContent(),
      }}
      aria-label={locationName()}
    >
      <UI.PageHeading>
        <Show when={!compact() && (!!activity() || (p.findTitle && !c().discovery?.run))}>
          <UI.IconButton
            data-close=""
            onClick={() => {
              if (p.findTitle && mapContent() && !c().discovery?.run) p.clear?.()
              else back()
            }}
            aria-label={text("Back", "Retour")}
          >
            <Icon name="back" />
          </UI.IconButton>
        </Show>
        <UI.Button
          class="caption"
          data-expand=""
          aria-expanded={!compact() && expanded()}
          title={expanded() ? text("Show less", "Réduire") : text("More about this place", "Détails du lieu")}
          onClick={() => {
            if (compact()) minimize(false)
            else {
              expand(!expanded())
              resetScroll()
            }
          }}
        >
          <UI.Inline>
            <Show when={expanded() || activity() || !meeting() || p.findTitle}>
              <UI.Hint>
                {mapContent() && p.findLevel==="atlas" ? text("Protection ","Protection ")+Math.round(100*(1-game().heroSurvival.viralLoadRatio))+" %" : mapContent() && p.findTitle
                  ? (p.findLevel === "vault"
                      ? text("Vault", "Souterrain")
                      : p.findLevel === "world"
                        ? text("On foot", "À pied")
                        : "500 m") +
                    " · " +
                    locationName()
                  : locationName()}
              </UI.Hint>
            </Show>
            <UI.Strong role="heading" aria-level="1" aria-live="polite">
              {(visiting() && text(...community()!.name)) || (mapContent() && p.findTitle) || title()}
            </UI.Strong>
          </UI.Inline>
          <UI.Drawing
            width="16"
            height="12"
            viewBox="0 0 16 12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <UI.Path d={!compact() && expanded() ? "M2 3 8 9 14 3" : "M2 9 8 3 14 9"} />
          </UI.Drawing>
        </UI.Button>
        <Show when={mapContent() && !compact()}>
          <CrossingLog iconOnly game={game()} fr={fr()} disabled={p.busy} />
        </Show>
        <Show when={!compact()}>
          <UI.IconButton
            aria-label={text("Clear the map", "Dégager la carte")}
            data-fold=""
            onClick={dismiss}
          >
            <Icon name="close" />
          </UI.IconButton>
        </Show>
      </UI.PageHeading>
      <UI.Group
        class="within"
        ref={sheetBody}
        hidden={compact()}
        onClick={(event) => {
          if ((event.target as Element).closest("summary") && !expanded() && p.findLevel!=="atlas") expand(true)
        }}
      >
        <Show when={localOrders()}><Local /></Show>
        <Show when={mapContent()}>{p.walking}</Show>
        <Show
          when={
            !(mapContent() && p.findTitle && p.findLevel !== "world") && !(mapContent() && c().discovery?.run)
          }
        >
          <Show when={!activity() && !localOrders()}>
            <Local />
          </Show>
          <Show when={activity() === "work"}>
            <UI.Group class="toolshed">
              <UI.Image src={art().src} alt={art().alt[fr() ? 1 : 0]} />
              <Choices group="studio" />
              <Show when={c().town.band}>
                <Suspense>
                  <CrewBook
                    game={game()}
                    fr={fr()}
                    expanded={openCrew()}
                    send={(crew) => send({ town: { crew } })}
                  />
                </Suspense>
              </Show>
              <Show when={game().workshop}>
                <Suspense>
                  <Workshop game={game()} fr={fr()} kit={(kit)=>send({kit})} send={(workshop) => send({ workshop })} master={(mastering) => send({ mastering })} />
                </Suspense>
              </Show>
              <Settlement />
            </UI.Group>
          </Show>
          <Show when={activity() === "stocks"}>
            <Stocks />
          </Show>
          <Show when={activity() === "orders"}>
            <Orders />
          </Show>
          <Show when={activity() === "survey" && (p.findLevel !== "world" || expanded())}>
            <UI.Group class="ground-survey">{p.survey}</UI.Group>
          </Show>
          <Show when={place()} keyed>
            <UI.Section class="local-action">
              <Show when={!failedAreas.has(place()!)} fallback={<Recovery />}>
                <ErrorBoundary fallback={() => <Recovery />}>
                  <Suspense
                    fallback={
                      <UI.Note role="status">
                        {text("Opening", "Ouverture")} · {names()[place()!]}
                      </UI.Note>
                    }
                  >
                    <Show when={place() === "town"}>
                      <TownPanel
                        game={game()}
                        fr={fr()}
                        send={(town) => send({ town })}
                        fair={(fair) => send({fair})}
                        hearing={(hearing) => send({hearing})}
                        tradition={(receipt,uphold) => send({fairTradition:{receipt,uphold}})}
                        onCrew={() => enter("work", true)}
                      />
                    </Show>
                    <Show when={place() === "region"}>
                      <RegionPanel
                        onSurvey={() => enter("survey")}
                        site={Math.max(0, site())}
                        orders={review()}
                        onSite={showSite}
                        game={game()}
                        fr={fr()}
                        send={(region) => send({ region })}
                      />
                      <RelayCensus campaign={c()} fr={fr()} send={send} />
                    </Show>
                    <Show when={place() === "depths"}>
                      <DepthsPanel
                        game={game()}
                        fr={fr()}
                        send={(depths) => send({ depths })}
                        toStory={() => enter()}
                      />
                    </Show>
                    <Show when={place() === "reels"}>
                      <ReelsPanel
                        replace={campaign.replace}
                        game={game()}
                        fr={fr()}
                        send={(reel, side) => send({ record: { reel, side } })}
                      />
                    </Show>
                  </Suspense>
                </ErrorBoundary>
              </Show>
            </UI.Section>
          </Show>
        </Show>
      </UI.Group>
      <Show
        when={
          awake() &&
          !compact() &&
          !p.findTitle &&
          !activity() &&
          base() &&
          offer("play") &&
          (!newStudio() || game().resources.bassline < game().resources.basslineCap || expanded())
        }
      >
        <UI.BeatBar>
          <UI.Button
            class="play"
            classList={{
              lead: !newStudio() && !!(openingWait("restore") || openingWait("recruit")),
              beat: pulse(),
            }}
            disabled={!offer("play")?.enabled}
            data-action="play"
            title={text(
              "Add up to 4 Bassline every 12 seconds",
              "Gagne jusqu’à 4 Basses toutes les 12 secondes",
            )}
            onClick={() => choose("play")}
          >
            <Icon name="drum" size={21} />
            {label("play")}
            <UI.Emphasis>{c().cooldown > 0 ? Math.ceil(c().cooldown) + " s" : drumGain()}</UI.Emphasis>
            <UI.Inline class="fill" style={geometry.progress(12 - c().cooldown, 12)} />
          </UI.Button>
        </UI.BeatBar>
      </Show>
    </UI.Sheet>
  )

  const World = () => {
    const road = useCrossing(game, travel, (crossing, ack) => send({ crossing }, ack))
    createEffect(
      on(
        road.active,
        (active) => {
          if (!active) follow()
        },
        { defer: true },
      ),
    )
    if (!game().hexes[cellIndex()]) pick(undefined)
    if (activity() === "region" && site() < 0) pick(studio())
    if (!activity() && c().field.position != null) inspect(heroCell())
    if (!activity() && c().field.walk) enter("survey")
    if (activity() && c().field.position == null) expand(true)
    createEffect(
      on(
        createMemo(() => c().field.position),
        () => {
          if (!c().field.walk) follow()
        },
        { defer: true },
      ),
    )
    // Keep an inspected site stable across ticks. Follow an actual move, a
    // resolved encounter or the end of a field order, never a camera gesture.
    createEffect(
      on(
        createMemo(() => c().scene),
        (next, old) => {
          if (c().depths.run || c().field.walk) return
          if ((old && CAMPAIGN_SCENES[old].place !== CAMPAIGN_SCENES[next].place) || next === "arrival")
            follow()
          else if (!activity() && meeting()) resetScroll()
        },
        { defer: true },
      ),
    )
    createEffect(
      on(
        createMemo(() => !!c().field.walk),
        (walking) => {
          if (walking) follow()
          else if (activity() === "survey") resetScroll()
        },
        { defer: true },
      ),
    )
    return (
      <UI.Group
        class="world"
        classList={{ crossing: road.active() }}
        data-walking={travel.busy() ? "true" : undefined}
      >
        <FieldMap
          playing={!campaign.menu()&&!campaign.report()&&!game().tuning?.plan.phase}
          road={road}
          narrative={mapContent()}
          reveal={campaign.reveal()}
          travel={travel}
          game={game()}
          fr={fr()}
          selected={cellIndex()}
          onSelect={inspect}
          focus={focus()}
          compact={compact()}
          onDismiss={dismiss}
          onSurvey={(index, readable) => {
            pick(index, readable)
            enter("survey")
            refocus((n) => n + 1)
          }}
          regional={activity() === "region"}
          surveying={activity() === "survey"}
          sheet={(survey, walking, findTitle, findLevel, clear) => (
            <Show
              when={road.active()}
              fallback={
                <Show when={game().tuning?.plan.phase} fallback={<Show when={c().recorder?.pending} fallback={<Sheet
                  busy={travel.busy()}
                  survey={survey}
                  walking={walking}
                  findTitle={findTitle()}
                  findLevel={findLevel()}
                  clear={clear}
                />}>
                  {(clip) => <AtTheMic game={game()} fr={fr()} clip={clip()} send={send} />}
                </Show>}>
                  <TuningProgress game={game()} fr={fr()} />
                </Show>
              }
            >
              <RoadStory
                game={game()}
                road={road}
                fr={fr()}
                compact={compact()}
                fold={() => minimize(!compact())}
              />
            </Show>
          )}
          onKit={(kit)=>send({kit})}
          onHorizon={(horizon,ack)=>send({horizon},ack)}
          depths={()=>enter("depths")}
          onFoot={(foot, ack) => send({ foot }, ack)}
          send={(field) => send({ field })}
        />
        <Show when={road.active()} fallback={<Header busy={travel.busy()} />}>
          <RoadHeader
            road={road}
            fr={fr()}
            menu={campaign.openMenu}
            game={game()}
            onMap={openRoad}
            openBag={campaign.openBag}
          />
        </Show>
        <Show when={!road.active() && travel.trip()}>
          {(trip) => (
            <UI.Group
              class="journey"
              role="status"
              data-journey={trip().seconds}
              style={geometry.duration(travel.durationMs())}
            >
              <Icon name="route" />
              <UI.Inline>
                {c().horizon?.walk?null:text("Walking · ", "En marche · ")}
                {(trip().external?trip().seconds/20:(trip().path.length - 1) * (trip().local ? 0.5 : 3)).toLocaleString(fr() ? "fr-FR" : "en")}{" "}
                km
              </UI.Inline>
              <UI.Strong>
                {trip().seconds % 60 === 0 ? trip().seconds / 60 + " h" : trip().seconds + " min"}
              </UI.Strong>
              <Show when={c().horizon?.walk?.active}>
                <UI.TextButton data-stop-walk="" disabled={c().horizon?.walk?.halt} onClick={()=>send({horizon:{itinerary:"halt"}})}>
                  {c().horizon?.walk?.halt?text("Stopping", "Arrêt prévu"):text("Stop", "Arrêt")}
                </UI.TextButton>
              </Show>
            </UI.Group>
          )}
        </Show>
        <Show when={confirm()}>
          <Prompt close={() => arm(false)}>
            <UI.Heading>{label("tune")}</UI.Heading>
            <Show when={game().tuning}>
              <TuningReview game={game()} fr={fr()} master={mastering=>send({mastering})}/>
            </Show>
            <UI.Risk data-action="confirm-tune" disabled={!offer("tune")?.enabled} onClick={() => choose("tune")}>
              {text("Commit to Tuning", "Lancer l’accord")}
            </UI.Risk>
            <UI.TextButton autofocus onClick={() => arm(false)}>
              {text("Cancel", "Annuler")}
            </UI.TextButton>
          </Prompt>
        </Show>
      </UI.Group>
    )
  }

  return (
    <UI.Game
      class="campaign"
      data-still={preferences().reducedMotion ? "" : undefined}
      style={geometry.reading(preferences().textScale)}
      classList={{
        downbeat: step() >= 0 && step() % 4 === 0,
        offbeat: step() >= 0 && step() % 4 === 1,
      }}
      lang={fr() ? "fr" : "en"}
    >
      <Show when={campaign.error() && !campaign.downloadFailed()}>
        <UI.Group role="alert">{campaign.error()}</UI.Group>
      </Show>
      <GameMenu
        onMap={() => {
          if (campaign.menu() !== "bag") campaign.resume()
          openRoad()
        }}
        campaign={campaign}
        fr={fr()}
        toggleLanguage={toggleLanguage}
        sound={sound()}
        toggleSound={toggleSound}
      />
      <Show when={campaign.started()}>
        <Show when={campaign.snapshot()} fallback={<UI.Group class="loading">◇ &nbsp; Studio Echo</UI.Group>}>
          <World />
          <Show when={roadOpen() && c().inventory.includes(MAP_ID)}>
            <MapItem game={game()} trip={c().crossing} fr={fr()} hero={game().heroMap} close={closeRoad} />
          </Show>
          <Show when={campaign.report()}>
            <Prompt close={campaign.dismiss} explicit={marching()}>
              <UI.Group class="eyebrow">
                {label(c().absence?.mandate?.[0] ?? c().orders)} · {duration(c().absence?.elapsed ?? campaign.returnTime())} {text("away", "d’absence")}
              </UI.Group>
              <UI.Heading>
                {duration(c().lastOffline)} {text("of production", "de production")}
              </UI.Heading>
              <UI.Paragraph class="credit">
                <Show when={c().absence?.mandate && c().absence} fallback={schedule(c().orders)}>{terms =>
                  Math.round(100 * terms().rate) + text("% for up to ", " % pendant au plus ") + duration(terms().cap)
                }</Show>{" "}{text("away.", "d’absence.")}
                <Show when={c().absence}>{interval =>
                  <UI.Inline data-return="calendar">
                    {" · "}{text("World time", "Temps du monde")} · {duration(interval().elapsed)}
                    <Show when={interval().elapsed > interval().cap}>
                      {text(" · Work limit reached. The world kept changing.", " · Limite de travail atteinte. Le monde a continué à évoluer.")}
                    </Show>
                  </UI.Inline>
                }</Show>
              </UI.Paragraph>
              <UI.Group class="tally">
                <Receipt />
              </UI.Group>
              <UI.Paragraph class="resting">
                {text("Paused while you read.", "Jeu en pause pendant ta lecture.")}
              </UI.Paragraph>
              <Show when={c().absence && game().tuning?.plan.lesson?.absence === c().absence?.id}>
                <TuningReceipt game={game()} fr={fr()} />
              </Show>
              <ReturnDetails />
              <Show when={c().region.governor}>{g => {
                const family = () => TOWN_FAMILIES[g().signer.household]
                const name = () => family().names[(g().signer.generation - 1) % family().names.length]
                return <UI.Paragraph data-return="office">
                  {REGION_PLACES[g().site].name} · {name()} {family().family} · {g().stage === "supervised"
                    ? text("Supervised", "Sous contrôle")
                    : text("Delegated authority", "Autorité déléguée")}
                </UI.Paragraph>
              }}</Show>
              <Show when={c().region.governor?.stage === "petition" || c().region.governor?.stage === "vote"}>
                <UI.Paragraph class="warn" data-return="governor">
                  {c().region.governor?.stage === "petition"
                    ? text("The relay has petitioned for self-rule. Review the petition in Touraine.", "Le relais réclame son autonomie. Consulte la pétition en Touraine.")
                    : text("A vote on independence is underway. Visit Touraine to respond.", "Le relais vote sur son indépendance. Réponds en Touraine.")}
                </UI.Paragraph>
              </Show>
              <Show when={c().ledger.quarry}>
                <UI.Paragraph data-return="quarry">
                  № {(c().census?.selected ?? 0)+1} · +{c().ledger.quarry} {text("Stone ready at the relay. Unload the cart in Touraine.","pierre au relais. Décharge la charrette en Touraine.")}
                </UI.Paragraph>
              </Show>
              <Show when={c().ledger.stoodDown}>
                <UI.Paragraph class="warn">
                  {text(
                    "Offline attack limit reached. March stood down. See Touraine for the dispatches.",
                    "Limite d’attaques atteinte. Marche suspendue. Consulte le carnet de Touraine.",
                  )}
                </UI.Paragraph>
              </Show>
              <Show when={marching()}>
                <UI.Paragraph class="warn" data-return="warning">
                  {text(
                    "March is still active. The next attack could cost a relay as soon as play resumes. Hold stops March and keeps your offline plan.",
                    "Marche reste active. Dès la reprise, une attaque peut coûter un relais. Veille arrête la Marche sans changer tes ordres hors ligne.",
                  )}
                </UI.Paragraph>
                <UI.Primary
                  data-return="hold"
                  onClick={() => {
                    send({ region: { policy: "hold" } })
                    campaign.dismiss()
                  }}
                >
                  {text("Hold in Touraine and continue", "Veille en Touraine et reprise")}
                </UI.Primary>
              </Show>
              <UI.Action
                classList={{ gold: !marching(), risky: marching() }}
                data-return="continue"
                onClick={campaign.dismiss}
              >
                {marching() ? text("Resume March", "Reprendre la Marche") : text("Continue", "Continuer")}
                <Icon name="arrow" />
              </UI.Action>
            </Prompt>
          </Show>
        </Show>
      </Show>
    </UI.Game>
  )
}

export function mountCampaign() {
  render(Campaign, document.getElementById("app")!)
}
