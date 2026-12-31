import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { For, Index, Show, createEffect, createMemo, createSignal } from "solid-js"
import {
  AIGUILLE,
  BRESME_DUTIES,
  DEPTHS_NOTES,
  DEPTHS_RELICS,
  DEPTHS_REPORT,
  DEPTHS_SIGNS,
  DEPTHS_ROUTES,
  DEPTHS_TILES,
  DEPTHS_TECHNIQUES,
  WILD_ROOMS,
  type DepthsCommand,
  type DepthsGear,
  type DepthsRoute,
  type DepthsRun,
  type DepthsTile,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import { Aiguille } from "./depths-aiguille"
import { DepthsMark, SurveyPrint } from "./depths-art"
import { FieldArchive, TracePanel } from "./depths-field"
import { DutyCard, DutyLog, localReady, localStop } from "./depths-duties"
import { WildEntrance, WildLog, WildMeter, wildName } from "./depths-wildbook"
import "./design/depths.css"

type Props = {
  toStory?: () => void
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: DepthsCommand) => void
}

const routes = Object.keys(DEPTHS_ROUTES) as DepthsRoute[]
const relics = Object.keys(DEPTHS_RELICS) as DepthsGear[]
const hazards = { trap: 2, glass: 3, spores: 1, rubble: 5 }
const isHazard = (kind: string): kind is keyof typeof hazards => Object.hasOwn(hazards, kind)
const number = (n: number) => String(n).padStart(2, "0")

function effectText(id: DepthsGear, rank: number, fr: boolean) {
  const item = DEPTHS_RELICS[id]
  const unit =
    id === "flask" && rank === 1
      ? fr
        ? "tonique"
        : "tonic"
      : id === "shell" && rank === 1 && fr
        ? "dégât de parade"
        : id === "ticket" && rank > 1
          ? fr
            ? "souvenirs aux portes"
            : "memories at gates"
          : item.effect[fr ? 1 : 0]
  return "+" + rank * (item.perRank ?? 1) + " " + unit
}

function Entrance(props: Props & { meet: () => void }) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const campaign = () => props.game.campaign!
  const d = () => campaign().depths
  const trail = () => campaign().horizon
  const remote = () => trail()?.trail.at(-1)
  const destination = createMemo(() =>
    remote() === undefined ? undefined : routes.find((id) => DEPTHS_ROUTES[id].site?.cell === remote()),
  )
  const site = () => DEPTHS_ROUTES[destination() ?? "drift"].site
  const last = () => DEPTHS_ROUTES[d().lastRoute ?? "drift"]
  const relevant = () => d().wild?.place == null && remote() === last().site?.cell
  const local = () => localStop(props.game)
  const here = () => {
    const current = site()
    const h = trail()
    if (props.game.activeCombat) return false
    if (local()) return localReady(props.game)
    if (h?.trail.length)
      return (
        !!current &&
        !h.diverted &&
        !h.task &&
        h.encounter == null &&
        h.records.some((record) => record.cell === current.cell && record.solved) &&
        campaign().inventory.includes(current.key) &&
        !props.game.roster.heroAssigned &&
        !props.game.heroSurvival.exposure.fatal
      )
    return (
      ["departure", "retreat", "home"].includes(campaign().scene) &&
      props.game.roster.heroAssigned &&
      props.game.heroSurvival.location === "studio"
    )
  }
  const ready = () => here() && (!!site() || !!props.game.bresmeAccess?.travelReady)
  const [inventory, toggleInventory] = createSignal(false)
  const showNeedle = () =>
    !galleries() &&
    d().clears >= DEPTHS_ROUTES.piaf.clears &&
    d().aiguille !== "delivered" &&
    d().aiguille !== "lesson" &&
    AIGUILLE.evidence.every(([key]) => campaign().inventory.includes(key))
  const relic = (id: DepthsGear) => t(...DEPTHS_RELICS[id].name)
  const effect = (id: DepthsGear, rank = d().relics[id]) => effectText(id, rank, props.fr)
  const [galleries, showGalleries] = createSignal(!last().site && !!last().alcove)
  const pages = createMemo(() =>
    routes.filter((id) =>
      remote() === undefined
        ? !DEPTHS_ROUTES[id].site && !!DEPTHS_ROUTES[id].alcove === galleries()
        : id === destination(),
    ),
  )
  const loadout = createMemo(() =>
    relics.filter(
      (id) => d().relics[id] > 0 || !DEPTHS_ROUTES[routes.find((r) => DEPTHS_ROUTES[r].prize === id)!].alcove,
    ),
  )
  return (
    <UI.Group class="depths-entrance" data-gallery={destination()}>
      <Show when={destination()}>{(id) => <SurveyPrint route={id()} />}</Show>
      <UI.Header>
        <UI.Group class="depths-caption">
          <Icon name="route" />
          {site() ? t(...site()!.location) : t("Bresme caves · Side route", "Grottes de la Bresme · Détour")}
        </UI.Group>
        <UI.Heading>
          {destination()
            ? t(...DEPTHS_ROUTES[destination()!].title)
            : galleries()
              ? t("Marchand’s survey", "Le relevé de Marchand")
              : t("The drowned bells", "Les cloches noyées")}
        </UI.Heading>
        <UI.Paragraph aria-live="polite">
          {destination() && !relevant()
            ? t(...site()!.lead)
            : !relevant()
              ? t(...DEPTHS_REPORT.none)
              : d().result === "bank" && destination()
                ? t("Back on the trail.", "Retour sur la piste.")
                : d().result === "bank" && local()
                  ? t("Back at the passage.", "Retour au passage.")
                  : d().result === "withdraw" && local()
                    ? t("Back at the passage, empty-handed.", "De retour au passage, les mains vides.")
                    : d().result === "bank" && last().alcove
                      ? t("Back at the Studio.", "Retour au Studio.")
                      : t(...DEPTHS_REPORT[d().result])}
          <Show when={relevant() && d().result === "bank"}>
            <Show when={d().lastNotes > 0}>
              {" "}
              +{d().lastNotes}{" "}
              {d().lastNotes === 1
                ? t("field note", "note de terrain")
                : t("field notes", "notes de terrain")}{" "}
              ·
            </Show>{" "}
            +{d().lastHaul} {t("memories", "souvenirs")}
            <Show when={d().lastSupplies > 0}>
              {" "}
              · +{d().lastSupplies} {t("supplies", "vivres")}
            </Show>
          </Show>
          <Show when={relevant() && d().result === "scar"}>
            <UI.Hint data-depths-wounds="">
              {d().lastWounds > 0
                ? t(
                    `The deeper fall left ${d().lastWounds} field wound${d().lastWounds === 1 ? "" : "s"}.`,
                    `La chute profonde laisse ${d().lastWounds} blessure${d().lastWounds === 1 ? "" : "s"} de terrain.`,
                  )
                : t(
                    "The deeper fall found no room for another field wound.",
                    "La chute profonde n’a pas pu ajouter de blessure de terrain.",
                  )}
            </UI.Hint>
          </Show>
          <Show when={relevant() && d().lastSubject}>
            {(id) => (
              <>
                {" "}
                · {t(...DEPTHS_SIGNS[id()].name)} {d().archive[id()]}/3
              </>
            )}
          </Show>
          <Show when={relevant() && d().lastPrize}>
            {(item) => (
              <>
                {" "}
                · {relic(item())} {d().relics[item()]} / 3
              </>
            )}
          </Show>
        </UI.Paragraph>
        <Show when={relevant() && d().lastPrize}>
          {(item) => (
            <Show
              when={d().equipped !== item()}
              fallback={
                <UI.Hint class="depths-worn">
                  <Icon name="save" size={15} />
                  {t("Equipped", "Équipé")} · {effect(item())}
                </UI.Hint>
              }
            >
              <UI.Button
                type="button"
                class="depths-equip"
                data-depths="equip"
                disabled={!here()}
                aria-label={t("Equip ", "Équiper ") + relic(item()) + " · " + effect(item())}
                onClick={() => props.send({ equip: item() })}
              >
                <DepthsMark name={item()} size={20} /> {t("Equip", "Équiper")} · {effect(item())}
              </UI.Button>
            </Show>
          )}
        </Show>
      </UI.Header>
      <UI.Group class="depths-lists">
        <UI.Section>
          <Show
            when={!site()}
            fallback={
              <UI.Group class="depths-stakes">
                <UI.Group class="depths-caption">
                  <Icon name="warning" />
                  {t(...DEPTHS_ROUTES[destination()!].short)}
                </UI.Group>
                <UI.Paragraph>{t(...site()!.stake)}</UI.Paragraph>
                <UI.Paragraph>
                  {ready()
                    ? t("Retreat or defeat loses this haul.", "Fuite ou défaite, butin perdu.")
                    : t("Solve the local riddle and bring ", "Résous l’énigme et apporte ") +
                      t(...site()!.name)}
                </UI.Paragraph>
              </UI.Group>
            }
          >
            <Show when={local()}>
              {(stop) => (
                <UI.Button class="depths-btn" data-duty-contact={stop()} onClick={props.meet}>
                  <Icon name="route" /> {BRESME_DUTIES[stop()].name} · {t(...BRESME_DUTIES[stop()].place)}
                </UI.Button>
              )}
            </Show>
            <Show when={d().clears > 0}>
              <UI.Group class="depths-pages" role="group" aria-label={t("Cave maps", "Plans des grottes")}>
                <UI.Button
                  class="depths-btn"
                  data-depths="works"
                  aria-pressed={!galleries()}
                  onClick={() => showGalleries(false)}
                >
                  <DepthsMark name="gate" size={18} />
                  {t("Bell works", "Ateliers")}
                </UI.Button>
                <UI.Button
                  class="depths-btn"
                  data-depths="galleries"
                  aria-pressed={galleries()}
                  onClick={() => showGalleries(true)}
                >
                  <DepthsMark name="chalk" size={18} />
                  <UI.Inline>
                    {t("Galleries", "Galeries")}
                    <Show when={showNeedle()}>
                      <UI.Hint data-needle-lead="">Aiguille</UI.Hint>
                    </Show>
                  </UI.Inline>
                </UI.Button>
              </UI.Group>
            </Show>
            <Show when={galleries()}>
              <Aiguille game={props.game} fr={props.fr} send={props.send} />
            </Show>
            <Show when={!d().clears || !ready()}>
              <UI.Group class="depths-caption">
                {ready()
                  ? t("Choose your descent", "Choisis ta descente")
                  : t("Descent locked", "Descente verrouillée")}
              </UI.Group>
            </Show>
            <UI.Paragraph class="depths-rule">
              {ready()
                ? galleries()
                  ? t(
                      "Seek the gold mark for a relic. Retreat or defeat loses the haul.",
                      "Suis la marque d’or pour une relique. Fuite ou défaite, butin perdu.",
                    )
                  : t(
                      "Retreat or defeat loses your haul.",
                      "En cas de fuite ou de défaite, tu perds le butin.",
                    )
                : here()
                  ? t(
                      "Protect the first three hexes on the Bresme road. Rest at the Studio if you need to recover.",
                      "Protège les trois premières cases de la route de la Bresme. Au besoin, repose-toi au Studio.",
                    )
                  : t(
                      "Welcome the crew and return to Studio Echo before entering.",
                      "Accueille l’équipe et rentre au Studio pour entrer.",
                    )}
            </UI.Paragraph>
          </Show>
          <For each={pages()}>
            {(id) => {
              const route = DEPTHS_ROUTES[id]
              const missingMap = () => id === "echo" && !d().relics.chalk
              const open = () => d().clears >= route.clears && !missingMap()
              return (
                <UI.Button
                  class="depths-row"
                  data-depths={id}
                  title={t(...route.short)}
                  disabled={!ready() || !open()}
                  onClick={() => props.send({ enter: id })}
                >
                  <DepthsMark name={route.prize} size={29} />
                  <UI.Inline>
                    <UI.Strong>
                      {route.site ? t("Accept the risk", "Accepter le risque") : t(...route.title)}
                    </UI.Strong>
                    <UI.Hint>
                      {open()
                        ? d().relics[route.prize] === 3
                          ? relic(route.prize) + " · " + t("Max rank", "Rang max.")
                          : relic(route.prize) + " · " + effect(route.prize, d().relics[route.prize] + 1)
                        : missingMap()
                          ? t(
                              "5 clears and chalk from Deep Refuge",
                              "5 niveaux et la craie du Refuge profond",
                            )
                          : t(
                              `Clear ${route.clears} floor${route.clears > 1 ? "s" : ""} to unlock`,
                              `Termine ${route.clears} niveau${route.clears > 1 ? "x" : ""} pour débloquer`,
                            )}
                    </UI.Hint>
                  </UI.Inline>
                  <Show
                    when={open()}
                    fallback={
                      <UI.Inline>
                        {Math.min(d().clears, route.clears)}/{route.clears}
                      </UI.Inline>
                    }
                  >
                    <Show when={ready()}>
                      <Icon name="arrow" />
                    </Show>
                  </Show>
                </UI.Button>
              )
            }}
          </For>
        </UI.Section>
        <Show when={!site() || relics.some((id) => d().relics[id])}>
          <UI.Section>
            <UI.Group class="depths-caption depths-wide">
              {t("Equip one relic", "Équipe une relique")}
            </UI.Group>
            <UI.Button
              type="button"
              class="depths-pocket"
              aria-expanded={inventory()}
              onClick={() => toggleInventory(!inventory())}
            >
              <DepthsMark name={d().equipped ?? "mallet"} size={20} />
              <UI.Inline>
                {t("Relics", "Reliques")} ·{" "}
                {d().equipped
                  ? relic(d().equipped!) + " · " + effect(d().equipped!)
                  : t("None equipped", "Aucune équipée")}
              </UI.Inline>
              <Icon name="arrow" size={16} />
            </UI.Button>
            <UI.Group class="depths-loadout" classList={{ "is-shown": inventory() }}>
              <For each={loadout()}>
                {(id) => {
                  const rank = () => d().relics[id]
                  const active = () => d().equipped === id
                  return (
                    <UI.Button
                      class="depths-row"
                      data-gear={id}
                      disabled={!here() || !rank()}
                      aria-pressed={active()}
                      onClick={() => props.send({ equip: id })}
                    >
                      <DepthsMark name={id} size={27} />
                      <UI.Inline>
                        <UI.Strong>{relic(id)}</UI.Strong>
                        <UI.Hint>
                          {rank()
                            ? `${effect(id)} · ${rank()}/3`
                            : t("Bring home a haul from ", "Rapporte un butin de ") +
                              t(...DEPTHS_ROUTES[routes.find((r) => DEPTHS_ROUTES[r].prize === id)!].title)}
                        </UI.Hint>
                      </UI.Inline>
                      <Show when={active()}>
                        <Icon name="save" />
                      </Show>
                    </UI.Button>
                  )
                }}
              </For>
            </UI.Group>
          </UI.Section>
        </Show>
        <Show when={!site()}>
          <DutyLog {...props} />
        </Show>
        <WildLog {...props} />
        <FieldArchive {...props} ready={here()} />
        <UI.Group class="depths-record">
          <Icon name="memory" size={16} /> {t("Cleared", "Terminés")} {d().clears} ·{" "}
          {t("Best depth", "Record")} {d().best}
        </UI.Group>
      </UI.Group>
    </UI.Group>
  )
}

type ExpeditionProps = Props & { run: DepthsRun }

function warden(
  run: DepthsRun,
): "gate" | "tribunal" | "lion" | "leopard" | "hare" | "ratroach" | "bat" | "reverb" {
  if (run.wild) {
    switch (run.wild.site.family) {
      case "burrow":
        return "hare"
      case "pipes":
        return "ratroach"
      case "roots":
        return "bat"
      default:
        return "reverb"
    }
  }
  switch (run.route) {
    case "quay":
      return "tribunal"
    case "faluns":
      return "leopard"
    case "beauval":
      return "lion"
    default:
      return "gate"
  }
}

function stone(run: DepthsRun, tile: DepthsTile, fr: boolean) {
  const t = (en: string, frText: string) => (fr ? frText : en)
  if (run.wild && tile === "gate") return t(...WILD_ROOMS[run.wild.site.family].warden)
  if (run.wild && tile === "niche") return wildName(run.wild.site.family, fr)
  if (run.wild?.site.family === "burrow" && tile === "rat") return t("Red rabbit", "Lapin rouge")
  const room = DEPTHS_ROUTES[run.route].alcove
  if (tile === "gate" && room) return t(...room.warden)
  if (tile === "niche") return t(...DEPTHS_RELICS[run.prize].name)
  const name = t(...DEPTHS_TILES[tile])
  if (isHazard(tile)) return name + " −" + Math.max(0, run.depth + hazards[tile] - run.guardBonus)
  return tile === "spring" ? name + " +" + (run.trace?.spring ?? 10) : name
}

function Legend(props: ExpeditionProps) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const legend = createMemo(() =>
    (["fork", "gate", "cache", "trap", "glass", "spores", "rubble", "spring"] as const).filter(
      (tile) => !isHazard(tile) || r().board.includes(tile),
    ),
  )

  return (
    <UI.Group class="depths-guide">
      <UI.Paragraph>
        {r().find === "hidden"
          ? t(
              "Choose a lit stone or seek the gold mark. Auto heads for the gate.",
              "Choisis une dalle éclairée ou suis la marque d’or. L’auto file à la porte.",
            )
          : t(
              "Choose a lit stone. You’ll dodge visible snares on short detours.",
              "Choisis une dalle éclairée. Un court détour peut éviter un piège visible.",
            )}
      </UI.Paragraph>
      <UI.Group class="depths-key">
        <For each={legend()}>
          {(id) => (
            <UI.Inline classList={{ "is-danger": id === "gate" || isHazard(id) }}>
              <DepthsMark name={id === "gate" ? warden(r()) : id} size={16} />
              {id === "gate" ? t("Gate", "Porte") : stone(r(), id, props.fr)}
            </UI.Inline>
          )}
        </For>
      </UI.Group>
    </UI.Group>
  )
}

function TrackButton(props: ExpeditionProps & { compact?: boolean }) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  return (
    <UI.Button
      class="depths-tracks"
      data-depths={props.compact ? "tracks-short" : "tracks"}
      title={t(...DEPTHS_SIGNS[r().trace!.subject].name)}
      onClick={() => props.send({ trace: "open" })}
    >
      <DepthsMark name="tracks" size={18} />
      {r().position === r().trace?.at ? t("Tracks", "Pistes") : t("Return to tracks", "Revenir aux pistes")}
    </UI.Button>
  )
}

function Board(props: ExpeditionProps & { message: string }) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const manual = () => !r().fight && !r().auto && r().note !== "clear" && r().find !== "decide"
  const tracks = () => manual() && r().depth === 1 && r().trace?.phase === "clue"
  const directions: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }
  function navigate(e: KeyboardEvent) {
    const delta = directions[e.key]
    if (!delta || !manual()) return
    e.preventDefault()
    const pos = r().position
    if ((delta === 1 && pos % 9 === 8) || (delta === -1 && pos % 9 === 0)) return
    const to = pos + delta
    if (r().seen[to] && r().board[to] !== "wall") props.send({ move: to })
  }
  return (
    <UI.Section class="depths-chart">
      <UI.Header class="depths-heading">
        <UI.Group class="depths-caption">
          {t("Depth", "Niveau")} {number(r().depth)}
          <UI.Inline>№ {r().seed.toString(16).padStart(8, "0")}</UI.Inline>
        </UI.Group>
        <Show when={tracks()}>
          <TrackButton {...props} />
        </Show>
        <UI.Heading class="depths-name">
          {r().wild ? t(...WILD_ROOMS[r().wild!.site.family].title) : t(...DEPTHS_ROUTES[r().route].title)}
        </UI.Heading>
        <Show when={r().fight}>
          <UI.Paragraph class="depths-beat" aria-live="polite">
            {props.message}
          </UI.Paragraph>
        </Show>
        <UI.Heading class="depths-aim">
          <DepthsMark name={r().fork ? warden(r()) : "fork"} size={20} />
          {r().fork
            ? r().route === "quay"
              ? t("Go to court", "Rejoins le tribunal")
              : t("Face the warden", "Affronte le gardien")
            : t("Find the fork", "Trouve le diapason")}
        </UI.Heading>
      </UI.Header>
      <UI.Group
        class="depths-board"
        role="group"
        tabindex={manual() ? 0 : -1}
        onKeyDown={navigate}
        aria-label={t(
          "Cave floor. Use arrow keys or choose a lit tile.",
          "Galerie. Utilise les flèches ou choisis une dalle éclairée.",
        )}
      >
        <Index each={r().board}>
          {(tile, i) => {
            const seen = () => r().seen[i]
            const hero = () => r().position === i
            const signal = () => tile() === "fork" || tile() === "gate" || tile() === "niche"
            const name = () => (hero() ? t("Hero", "Héros") : stone(r(), tile(), props.fr))
            const icon = () => {
              const kind = tile()
              if (tracks() && r().trace?.at === i) return "tracks" as const
              if (kind === "niche") return r().wild?.site.family ?? r().prize
              if (kind === "rat" && r().wild?.site.family === "burrow") return "hare" as const
              if (kind === "gate") return warden(r())
              return kind === "wall" || kind === "floor" || kind === "open" ? null : kind
            }
            return (
              <UI.Button
                type="button"
                class="depths-cell"
                classList={{
                  "is-stone": seen() && tile() !== "wall",
                  "is-wall": seen() && tile() === "wall",
                  "is-hero": hero(),
                  "is-ping": !seen() && signal(),
                  "is-foe":
                    isHazard(tile()) ||
                    ["rat", "bat", "ratroach", "reverb", "gate", "lemur", "panda", "audit"].includes(tile()),
                  "is-find": tile() === "niche",
                }}
                disabled={!manual() || !seen() || tile() === "wall" || hero()}
                tabindex={tile() === "floor" ? -1 : undefined}
                title={seen() || signal() ? name() : undefined}
                aria-label={
                  seen() || signal()
                    ? name() + " · " + ((i % 9) + 1) + ", " + (Math.floor(i / 9) + 1)
                    : undefined
                }
                aria-hidden={!seen() && !signal()}
                data-cell={i}
                onClick={(event) => {
                  event.currentTarget.parentElement?.focus({ preventScroll: true })
                  props.send({ move: i })
                }}
              >
                <Show when={!hero() && (seen() || signal())}>
                  <Show
                    when={icon()}
                    fallback={
                      <Show when={r().trail[i]}>
                        <DepthsMark name="trail" />
                      </Show>
                    }
                  >
                    {(name) => <DepthsMark name={name()} />}
                  </Show>
                </Show>
              </UI.Button>
            )
          }}
        </Index>
        <UI.Inline class="depths-piece" style={geometry.dungeon(r().position)}>
          <DepthsMark name="hero" />
        </UI.Inline>
      </UI.Group>
    </UI.Section>
  )
}

// Match Run::technique and Run::turn. The worker resolves the turn, including
// the focus cap and the cancellation of a defeated foe’s counterattack.
function Technique(props: {
  action: "strike" | "guard" | "burst"
  run: DepthsRun
  incoming: number
  fr: boolean
  send: Props["send"]
}) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const hearing = () => props.run.route === "quay"
  const parry = props.action === "guard"
  const burst = props.action === "burst"
  const full = () => props.run.focus === 3
  const disabled = () => (parry && full()) || (burst && !full())
  const damage = () =>
    parry
      ? DEPTHS_TECHNIQUES.guardDamage + props.run.riposteBonus
      : burst
        ? props.run.attack * DEPTHS_TECHNIQUES.burstMultiplier + DEPTHS_TECHNIQUES.burstDamage + props.run.burstBonus
        : props.run.attack
  const finish = () => damage() >= props.run.fight!.hp
  const block = () => (parry ? DEPTHS_TECHNIQUES.guardBlock + props.run.guardBonus : 0)
  const cost = () => (finish() ? 0 : Math.max(0, props.incoming - block()))
  const danger = () => cost() >= props.run.hp
  const focus = () => {
    if (burst && full() && props.run.wild) return t("−3 focus · +2 noise", "−3 élan · +2 bruit")
    if (burst) return full() ? t("−3 focus", "−3 élan") : t("Needs 3 focus", "3 élan requis")
    if (full()) return parry ? t("Focus full", "Élan max.") : ""
    const gain = parry ? DEPTHS_TECHNIQUES.guardFocus : DEPTHS_TECHNIQUES.strikeFocus
    return "+" + Math.min(gain, 3 - props.run.focus) + t(" focus", " élan")
  }
  const result = () => {
    if (finish()) return hearing() ? t("Case closed", "Affaire classée") : t("Finisher", "Coup fatal")
    if (danger()) return t("Defeat", "Défaite")
    if (cost() === 0) return hearing() ? t("Composed", "Calme") : t("No HP lost", "Aucune perte")
    return "−" + cost() + (hearing() ? t(" nerve", " calme") : t(" HP", " PV"))
  }
  return (
    <UI.Button
      class="depths-btn"
      classList={{ "is-lethal": !disabled() && finish(), "is-risk": !disabled() && danger() }}
      data-depths={props.action}
      disabled={disabled()}
      onClick={() => props.send(props.action)}
    >
      {hearing()
        ? burst
          ? t("Evidence", "Preuve")
          : parry
            ? t("Object", "Objection")
            : t("Testify", "Témoigner")
        : burst
          ? "Crescendo"
          : parry
            ? t("Parry", "Parade")
            : t("Strike", "Frappe")}
      <UI.Hint>
        {damage()}{" "}
        {hearing() ? (damage() === 1 ? "point" : "points") : t("damage", damage() === 1 ? "dégât" : "dégâts")}
        <Show when={focus()}> · {focus()}</Show>
      </UI.Hint>
      <Show when={!disabled()}>
        <UI.Strong classList={{ "has-cost": cost() > 0 }}>{result()}</UI.Strong>
      </Show>
    </UI.Button>
  )
}

function Expedition(props: ExpeditionProps) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const d = () => props.game.campaign!.depths
  const armor = () => (d().equipped === "cloak" ? d().relics.cloak : 0)
  const hearing = () => r().route === "quay"
  const metric = () => (hearing() ? t("nerve", "calme") : t("HP", "PV"))
  const room = () => DEPTHS_ROUTES[r().route].alcove
  const wild = () => r().wild
  const terrain = () => WILD_ROOMS[wild()!.site.family]
  const prize = () => (wild() ? wildName(wild()!.site.family, props.fr) : t(...DEPTHS_RELICS[r().prize].name))
  const rank = () => Math.min(3, d().relics[r().prize] + r().depth)
  const deciding = () => r().find === "decide"
  const promised = () => r().route === "piaf" && d().aiguille === "promised"
  const bounty = () => Math.max(0, Math.min(7, 999 - props.game.campaign!.town.supplies))
  const reward = () => {
    if (wild()) {
      if (r().find === "packed") return prize() + (wild()!.site.spare ? t(" · spare", " · double") : "")
      if (r().find === "hidden") return t("Tool left behind", "Outil laissé sur place")
      if (r().find === "spent") return t("Tool used", "Outil utilisé")
      return t("Bring back the haul", "Rapporter le butin")
    }
    if (r().find === "hidden") return t("Relic left behind", "Relique laissée sur place")
    if (r().find === "spent" && hearing()) {
      const room = Math.max(0, 65535 - (props.game.campaign!.horizon?.notes ?? 0))
      const n = Math.min(3, room)
      return t(`Filed · ${n} field notes`, `Déposé · ${n} notes de terrain`)
    }
    if (r().find === "spent")
      return r().route === "piaf"
        ? t(`Voucher · +${bounty()} supplies`, `Bon · +${bounty()} vivres`)
        : t("Relic used", "Relique utilisée")
    return prize() + " · " + t("rank", "rang") + " " + rank() + "/3"
  }
  const [leaving, confirm] = createSignal(false)
  const send = (cmd: DepthsCommand) => {
    confirm(false)
    props.send(cmd)
  }
  const note = () => {
    const note = r().note
    if (wild()) {
      if (note === "arrive") return r().depth === 1 ? t(...terrain().opening) : t(...terrain().deep)
      if (note === "spent")
        return t(
          "Noise gone. I slip past one more sentry.",
          "Le bruit cesse. Je peux éviter une sentinelle de plus.",
        )
      if (note === "clear") return t(...terrain().clear)
      if (note === "packed") return t("In the pack", "Dans la besace") + " · " + prize()
    }
    const spring = r().trace?.spring ?? 10
    if (note === "spring")
      return hearing()
        ? t(`A recess restores up to ${spring} nerve.`, `Pause. Jusqu’à ${spring} points de calme récupérés.`)
        : t(`Cold water. Recover up to ${spring} HP.`, `Eau fraîche. Récupère jusqu’à ${spring} PV.`)
    const special = room()
    if (hearing()) {
      switch (note) {
        case "ambush":
          return t("The clerk calls me to the stand.", "Le greffier m’appelle à la barre.")
        case "fork":
          return t("The fork keeps time for the factions.", "Le diapason donne la mesure aux factions.")
        case "kill":
          return t("My statement goes on the record.", "Ma déposition entre au dossier.")
        case "heal":
          return t("A tonic steadies my nerves.", "Un tonique pour mes nerfs.")
        case "strike":
        case "guard":
        case "burst":
          return t(
            `Testimony · ${r().dealt} points, −${r().taken} nerve.`,
            `Déposition · ${r().dealt} points, −${r().taken} de calme.`,
          )
      }
    }
    if (special && (note === "spent" || note === "clear")) return t(...special[note])
    if (note === "arrive" && special && r().depth > 1)
      return t(
        "Below the last mark, the rock has shifted. Follow the fork.",
        "Sous le dernier repère, la roche a bougé. Suis le diapason.",
      )
    const text = note === "arrive" ? t(...DEPTHS_ROUTES[r().route].opening) : t(...DEPTHS_NOTES[note])
    if (isHazard(note))
      return (
        text +
        ` −${r().taken} ${t("HP", "PV")}` +
        (note === "spores" && r().taken ? t(" · Focus lost", " · Élan perdu") : "")
      )
    if (["strike", "guard", "burst"].includes(note))
      return (
        text +
        t(
          ` · dealt ${r().dealt}, took ${r().taken}.`,
          ` · ${r().dealt} infligé${r().dealt > 1 ? "s" : ""}, ${r().taken} subi${r().taken > 1 ? "s" : ""}.`,
        )
      )
    return text
  }
  return (
    <UI.Group
      class="depths-run"
      data-gallery={r().route}
      data-country={wild()?.site.family}
      classList={{
        "is-fighting": !!r().fight,
        "is-cleared": r().note === "clear" || deciding(),
        "is-auto": r().auto,
      }}
    >
      <Board {...props} message={note()} send={send} />
      <UI.Section class="depths-journal">
        <UI.Group class="depths-status">
          <UI.Inline>
            <DepthsMark name="hero" size={20} />{" "}
            <UI.Inline class="depths-wide">{t("Hero", "Héros")}</UI.Inline>
          </UI.Inline>
          <UI.Inline>
            {r().hp} / {r().maxHp} {metric()}
          </UI.Inline>
        </UI.Group>
        <UI.Group class="depths-meter">
          <UI.Accent style={geometry.progress(r().hp, r().maxHp)} />
        </UI.Group>
        <UI.Group class="depths-stats">
          <UI.Inline role="img" aria-label={t("Memories", "Souvenirs") + " " + r().haul}>
            <Icon name="memory" size={16} />
            {r().haul}
          </UI.Inline>
          <UI.Inline>
            <Show
              when={r().fight || r().auto}
              fallback={
                <>
                  <DepthsMark name="fork" size={17} />
                  <UI.Inline role="img" aria-label={t(...DEPTHS_TILES.fork) + (r().fork ? " 1/1" : " 0/1")}>
                    {r().fork ? "1/1" : "0/1"}
                  </UI.Inline>
                </>
              }
            >
              <DepthsMark name="flask" size={17} />
              <UI.Inline role="img" aria-label={t("Tonics", "Toniques") + " " + r().tonics}>
                {r().tonics}
              </UI.Inline>
            </Show>
          </UI.Inline>
          <UI.Inline>
            {t("Focus", "Élan")} {r().focus}/3
          </UI.Inline>
        </UI.Group>
        <Show when={wild() && !deciding() && r().note !== "clear"}>
          <WildMeter wild={wild()!} fr={props.fr} gate={r().fight?.kind === "gate"} />
        </Show>
        <Show
          when={r().note !== "clear"}
          fallback={
            <UI.Group class="depths-finish">
              <UI.Heading>{t("The gate opens", "La porte s’ouvre")}</UI.Heading>
              <UI.Paragraph>{note()}</UI.Paragraph>
              <Show when={promised() && r().find === "spent"}>
                <UI.Hint data-needle-receipt="">
                  {t(...AIGUILLE.final)} {t(...AIGUILLE.bonus)}
                </UI.Hint>
              </Show>
              <UI.Button class="depths-btn is-primary" data-depths="bank" onClick={() => send("bank")}>
                <Icon name="memory" />
                <UI.Inline>
                  {t("Bank", "Rapporter")} {r().haul} {t("memories", "souvenirs")}
                  <UI.Hint>{reward()}</UI.Hint>
                  <UI.Hint>
                    {t("+1 fragment to bring to the Studio", "+1 fragment à rapporter au Studio")}
                  </UI.Hint>
                  <Show when={!!r().trace?.pages && r().duty}>
                    {(stop) => (
                      <UI.Hint>
                        {BRESME_DUTIES[stop()].name} · {t(...BRESME_DUTIES[stop()].service)}
                      </UI.Hint>
                    )}
                  </Show>
                  <Show when={r().trace?.pages}>
                    {(pages) => (
                      <UI.Hint>
                        {t(...DEPTHS_SIGNS[r().trace!.subject].name)} ·{" "}
                        {Math.min(3, (d().archive[r().trace!.subject] ?? 0) + pages())}/3
                        <Show
                          when={
                            !d().archive[r().trace!.subject] &&
                            (props.game.campaign!.horizon?.notes ?? 0) <
                              (hearing() && r().find === "spent" ? 65532 : 65535)
                          }
                        >
                          {" · "}
                          {t("+1 field note", "+1 note de terrain")}
                        </Show>
                      </UI.Hint>
                    )}
                  </Show>
                </UI.Inline>
              </UI.Button>
              <UI.Paragraph class="depths-risk">
                <Show when={wild()}>{t(...terrain().deep)} </Show>
                {hearing()
                  ? t(
                      "Next hearing +1 point, +10 nerve. More pressure and richer rewards. Defeat loses the pack and adds an Echo Scar.",
                      "Audience suivante, +1 point et +10 de calme. Pression et gains accrus. En cas de défaite, besace perdue et cicatrice d’écho.",
                    )
                  : t(
                      "Next stage +1 attack, +10 HP, richer loot. Stronger foes. Defeat costs the pack and leaves an Echo Scar.",
                      "Étape suivante, +1 en attaque, +10 PV, plus de butin. Ennemis renforcés. Défaite = perte du butin et cicatrice d’écho.",
                    )}
                {" "}
                {t(
                  "A defeat below also adds 1 field wound for each 10 HP lost. A first-floor loss and a voluntary retreat stay safe.",
                  "Une défaite plus bas ajoute aussi 1 blessure de terrain par tranche de 10 PV perdus. Une défaite au premier niveau et une retraite volontaire restent sans effet.",
                )}
              </UI.Paragraph>
              <UI.Button class="depths-btn is-risk" data-depths="deeper" onClick={() => send("deeper")}>
                <Icon name="warning" />
                {t("Risk the pack", "Risquer la besace")} · {t("Depth", "Niveau")} {r().depth + 1}
              </UI.Button>
            </UI.Group>
          }
        >
          <Show when={deciding()}>
            <UI.Group class="depths-find" role="group" aria-label={prize()}>
              <UI.Heading aria-live="polite">
                <UI.Inline>
                  <DepthsMark name={wild()?.site.family ?? r().prize} size={38} />
                </UI.Inline>
                {prize()}
              </UI.Heading>
              <UI.Paragraph>
                {wild() ? t(...terrain().story) : promised() ? t(...AIGUILLE.spare) : t(...room()!.story)}
              </UI.Paragraph>
              <Show when={promised()}>
                <UI.Hint data-needle-choice="">{t(...AIGUILLE.bonus)}</UI.Hint>
              </Show>
              <UI.Button class="depths-btn is-primary" data-depths="pack" onClick={() => send("pack")}>
                <UI.Strong>{t("Pack for the return", "Garder pour le retour")}</UI.Strong>
                <UI.Hint>
                  {wild()
                    ? wild()!.site.spare
                      ? t("+2 memories if banked", "+2 souvenirs au retour")
                      : t(...terrain().bonus)
                    : d().relics[r().prize] === 3
                      ? t("Already at max rank", "Déjà au rang maximum")
                      : t("If banked", "Si rapporté") +
                        " · " +
                        effectText(r().prize, rank(), props.fr) +
                        " · " +
                        rank() +
                        "/3"}
                </UI.Hint>
              </UI.Button>
              <UI.Button class="depths-btn" data-depths="use" onClick={() => send("use")}>
                <UI.Strong>
                  {wild()
                    ? t(
                        "Reset noise, pass 1 sentry, heal 12 HP",
                        "Annuler le bruit, éviter une sentinelle, +12 PV",
                      )
                    : promised()
                      ? t("Pledge this spare", "Promettre cette pointe")
                      : t(...room()!.use)}
                </UI.Strong>
                <UI.Hint>
                  {promised()
                    ? t("Upon return", "Au retour") + " · +" + bounty() + t(" supplies", " vivres")
                    : t("Uses up this find", "Consomme cette trouvaille")}
                </UI.Hint>
              </UI.Button>
            </UI.Group>
          </Show>
          <Show when={!deciding()}>
            <Show
              when={r().fight}
              fallback={
                <UI.Group class="depths-goal">
                  <UI.Heading>
                    {r().seeking
                      ? t("Seeking ", "En quête de ") + prize()
                      : r().fork
                        ? r().route === "quay"
                          ? t("Go to court", "Rejoins le tribunal")
                          : t("Face the warden", "Affronte le gardien")
                        : t("Find the fork", "Trouve le diapason")}
                  </UI.Heading>
                </UI.Group>
              }
            >
              {(fight) => (
                <UI.Group class="depths-enemy">
                  <UI.Group class="depths-status">
                    <UI.Inline>
                      <DepthsMark
                        name={
                          fight().kind === "rat" && wild()?.site.family === "burrow"
                            ? "hare"
                            : fight().kind === "gate"
                              ? warden(r())
                              : fight().kind
                        }
                      />{" "}
                      {stone(r(), fight().kind, props.fr)}
                    </UI.Inline>
                    <UI.Inline>
                      {fight().hp} / {fight().maxHp}
                    </UI.Inline>
                  </UI.Group>
                  <UI.Group class="depths-meter">
                    <UI.Accent style={geometry.progress(fight().hp, fight().maxHp)} />
                  </UI.Group>
                  <UI.Paragraph classList={{ "depths-lethal": fight().incoming - armor() >= r().hp }}>
                    {t("Turn", "Tour")} {fight().round + 1} ·{" "}
                    {hearing() ? t("Pressure", "Pression") : t("Incoming", "Dégâts prévus")}{" "}
                    {Math.max(0, fight().incoming - armor())}
                    <Show when={armor() > 0}>
                      <UI.Inline class="depths-block">
                        {" "}
                        · {hearing() ? t("Defence", "Défense") : t("Armour", "Armure")} {armor()}
                      </UI.Inline>
                    </Show>
                  </UI.Paragraph>
                  <Show when={!r().auto}>
                    <UI.Group class="depths-attacks">
                      <For each={["strike", "guard", "burst"] as const}>
                        {(action) => (
                          <Technique
                            action={action}
                            run={r()}
                            incoming={Math.max(0, fight().incoming - armor())}
                            fr={props.fr}
                            send={send}
                          />
                        )}
                      </For>
                    </UI.Group>
                  </Show>
                </UI.Group>
              )}
            </Show>
            <UI.Paragraph
              class="depths-note"
              classList={{
                "depths-wide": r().note === "ambush" || r().note === "sound",
              }}
              aria-live="polite"
            >
              {note()}
            </UI.Paragraph>
            <Show when={r().auto}>
              <UI.Paragraph class="depths-auto" role="status">
                {r().seeking
                  ? t("Stops at the gold mark. Pauses offline.", "Arrêt à la marque d’or. Pause hors ligne.")
                  : t("Auto stops at the gate and pauses offline.", "Arrêt à la porte. Pause hors ligne.")}
              </UI.Paragraph>
            </Show>
          </Show>
          <UI.Group class="depths-controls">
            <Show when={!deciding()}>
              <Show when={r().find === "hidden" && !r().fight && !r().auto}>
                <UI.Button class="depths-btn" data-depths="seek" title={prize()} onClick={() => send("seek")}>
                  <DepthsMark name={wild()?.site.family ?? r().prize} size={20} />
                  {wild() ? t("Seek tool", "Chercher l’outil") : t("Seek relic", "Chercher l’objet")}
                </UI.Button>
              </Show>
              <UI.Button
                class="depths-btn"
                classList={{ "is-primary": r().auto || !r().fight }}
                aria-pressed={r().auto}
                data-depths="auto"
                onClick={() => send(r().auto ? "manual" : "auto")}
              >
                <Icon name={r().auto ? "hero" : "route"} size={17} />
                {r().auto
                  ? t("Manual", "Manuel")
                  : r().find === "hidden"
                    ? t("Auto · gate", "Auto · porte")
                    : t("Auto floor", "Auto")}
              </UI.Button>
              <Show when={!!wild()?.cover && !!wild()?.noise && !r().fight && !r().auto}>
                <UI.Button class="depths-btn" data-depths="hide" onClick={() => send("hide")}>
                  {t("Hide", "Se cacher")} ×{wild()!.cover} · −{Math.min(wild()!.noise, 3)}
                </UI.Button>
              </Show>
              <Show when={!r().fight && !r().auto && !r().seen.every(Boolean)}>
                <UI.Button
                  class="depths-btn"
                  data-depths="sound"
                  disabled={props.game.resources.chorus < (r().trace?.sounding ?? 3)}
                  onClick={() => send("sound")}
                >
                  <Icon name="chorus" size={18} />
                  {t("Map", "Carte")} · {r().trace?.sounding ?? 3} {t("Chorus", "Chœur")}
                  <Show when={wild()}> {t("+2 noise", "+2 bruit")}</Show>
                </UI.Button>
              </Show>
              <Show when={!r().auto && r().hp < r().maxHp && r().tonics > 0}>
                <UI.Button class="depths-btn" data-depths="heal" onClick={() => send("heal")}>
                  <DepthsMark name="flask" size={17} />
                  {hearing() ? t("Rest", "Pause") : t("Heal", "Soin")} +
                  {Math.min(DEPTHS_TECHNIQUES.tonicHealing, r().maxHp - r().hp)}{" "}
                  {metric()}
                </UI.Button>
              </Show>
            </Show>
            <Show
              when={leaving()}
              fallback={
                <UI.Button
                  class="depths-withdraw"
                  data-depths="withdraw"
                  onClick={() => {
                    if (r().auto) send("manual")
                    confirm(true)
                  }}
                >
                  <Icon name="back" size={15} />
                  {t("Withdraw", "Fuir")}
                </UI.Button>
              }
            >
              <UI.Group class="depths-confirm">
                <UI.Button
                  class="depths-withdraw"
                  data-depths="confirm-withdraw"
                  onClick={() => send("withdraw")}
                >
                  {t("Leave pack behind", "Abandonner la besace")}
                </UI.Button>
                <UI.Button class="depths-withdraw" data-depths="stay" onClick={() => confirm(false)}>
                  {t("Stay", "Rester")}
                </UI.Button>
              </UI.Group>
            </Show>
          </UI.Group>
        </Show>
      </UI.Section>
      <Show when={!r().fight && r().note !== "clear" && !r().auto && !deciding()}>
        <Show when={r().depth === 1 && r().trace?.phase === "clue"}>
          <TrackButton {...props} compact send={send} />
        </Show>
        <Legend {...props} />
      </Show>
    </UI.Group>
  )
}

function openTrace(run: DepthsRun) {
  const track = run.trace
  return track && ["inspect", "contest", "report"].includes(track.phase) ? track : null
}

export function DepthsPanel(props: Props) {
  let panel!: HTMLDivElement
  const [maps, showMaps] = createSignal(false)
  const duty = () => !maps() && localStop(props.game)
  const phase = createMemo(() => {
    const run = props.game.campaign?.depths.run
    if (!run) return duty() ? "duty" : "entrance"
    if (openTrace(run)) return openTrace(run)!.phase
    if (run.note === "clear" || run.find === "decide") return "choice"
    if (run.auto) return "auto"
    return run.fight ? "fight" : "walk"
  })
  // A lower route on the survey may have been scrolled into view. Return to the
  // new scene once, without pulling a reader upwards on every worker tick.
  createEffect(() => {
    phase()
    const body = panel.closest(".within")
    if (body) body.scrollTop = 0
  })
  return (
    <UI.Group class="depths" ref={panel}>
      <Show
        when={props.game.campaign?.depths.run}
        fallback={
          <Show
            when={props.game.horizon?.wilderness?.surveyed && props.game.horizon.wilderness}
            fallback={
              <Show when={duty()} fallback={<Entrance {...props} meet={() => showMaps(false)} />}>
                {(stop) => <DutyCard {...props} stop={stop()} maps={() => showMaps(true)} />}
              </Show>
            }
          >
            {(site) => <WildEntrance {...props} site={site()} />}
          </Show>
        }
      >
        {(run) => (
          <Show when={openTrace(run())} fallback={<Expedition {...props} run={run()} />}>
            {(trace) => <TracePanel {...props} run={run()} trace={trace()} />}
          </Show>
        )}
      </Show>
    </UI.Group>
  )
}
