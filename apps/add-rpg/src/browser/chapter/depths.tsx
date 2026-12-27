import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { For, Index, Show, createSignal } from "solid-js"
import {
  DEPTHS_NOTES,
  DEPTHS_RELICS,
  DEPTHS_REPORT,
  DEPTHS_ROUTES,
  DEPTHS_TILES,
  type DepthsCommand,
  type DepthsGear,
  type DepthsRoute,
  type DepthsRun,
  type DepthsTile,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import { DepthsMark } from "./depths-art"
import "./design/depths.css"

type Props = {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: DepthsCommand) => void
}

const routes = Object.keys(DEPTHS_ROUTES) as DepthsRoute[]
const relics = Object.keys(DEPTHS_RELICS) as DepthsGear[]
const legend = ["fork", "gate", "cache", "trap", "spring"] as const
const number = (n: number) => String(n).padStart(2, "0")

function Entrance(props: Props) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const chapter = () => props.game.chapter!
  const d = () => chapter().depths
  const here = () =>
    ["departure", "retreat", "home"].includes(chapter().scene) &&
    props.game.roster.heroAssigned &&
    props.game.heroSurvival.location === "studio" &&
    !props.game.activeCombat
  const ready = () => here() && props.game.bresmeAccess?.travelReady
  const [inventory, toggleInventory] = createSignal(false)
  const relic = (id: DepthsGear) => t(...DEPTHS_RELICS[id].name)
  const effect = (id: DepthsGear, rank = d().relics[id]) =>
    "+" + rank + " " + (id === "flask" && rank === 1 ? t("tonic", "tonique") : t(...DEPTHS_RELICS[id].effect))
  return (
    <UI.Group class="depths-entrance">
      <UI.Header>
        <UI.Group class="depths-caption">
          <Icon name="route" />
          {t("Bresme caves · Side route", "Grottes de la Bresme · Détour")}
        </UI.Group>
        <UI.Heading>{t("The drowned bells", "Les cloches noyées")}</UI.Heading>
        <UI.Paragraph aria-live="polite">
          {t(...DEPTHS_REPORT[d().result])}
          <Show when={d().lastPrize}>
            {(item) => (
              <>
                {" "}
                +{d().lastHaul} {t("memories", "souvenirs")} · {relic(item())} {d().relics[item()]} / 3
              </>
            )}
          </Show>
        </UI.Paragraph>
        <Show when={d().lastPrize}>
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
          <UI.Group class="depths-caption">
            {ready()
              ? t("Choose your descent", "Choisis ta descente")
              : t("Descent locked", "Descente verrouillée")}
          </UI.Group>
          <UI.Paragraph class="depths-rule">
            {ready()
              ? t("Retreat or defeat loses your haul.", "En cas de fuite ou de défaite, tu perds le butin.")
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
          <For each={routes}>
            {(id) => {
              const route = DEPTHS_ROUTES[id]
              const open = () => d().clears >= route.clears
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
                    <UI.Strong>{t(...route.title)}</UI.Strong>
                    <UI.Hint>
                      {open()
                        ? d().relics[route.prize] === 3
                          ? relic(route.prize) + " · " + t("Max rank", "Rang max.")
                          : relic(route.prize) + " · " + effect(route.prize, d().relics[route.prize] + 1)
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
                        {d().clears}/{route.clears}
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
        <UI.Section>
          <UI.Group class="depths-caption depths-wide">{t("Equip one relic", "Équipe une relique")}</UI.Group>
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
            <For each={relics}>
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
                          ? `+${rank()} ${t(...DEPTHS_RELICS[id].effect)} · ${rank()}/3`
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
        <UI.Group class="depths-record">
          <Icon name="memory" size={16} /> {t("Cleared", "Terminés")} {d().clears} ·{" "}
          {t("Best depth", "Record")} {d().best}
        </UI.Group>
      </UI.Group>
    </UI.Group>
  )
}

type ExpeditionProps = Props & { run: DepthsRun }

function Board(props: ExpeditionProps & { message: string }) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const tileName = (tile: DepthsTile) => t(...DEPTHS_TILES[tile])
  const manual = () => !r().fight && !r().auto && r().note !== "clear"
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
        <UI.Heading class="depths-name">{t(...DEPTHS_ROUTES[r().route].title)}</UI.Heading>
        <Show when={r().fight}>
          <UI.Paragraph class="depths-beat" aria-live="polite">
            {props.message}
          </UI.Paragraph>
        </Show>
        <UI.Heading class="depths-aim">
          <DepthsMark name={r().fork ? "gate" : "fork"} size={20} />
          {r().fork ? t("Face the warden", "Affronte le gardien") : t("Find the fork", "Trouve le diapason")}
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
            const signal = () => tile() === "fork" || tile() === "gate"
            const name = () => (hero() ? t("Hero", "Héros") : tileName(tile()))
            const icon = () => {
              const kind = tile()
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
                  "is-foe": ["rat", "bat", "trap", "gate"].includes(tile()),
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
      <UI.Group class="depths-key">
        <For each={legend}>
          {(id) => (
            <UI.Inline>
              <DepthsMark name={id} size={16} />
              {tileName(id)}
              {id === "trap" ? " −" + (r().depth + 2) : id === "spring" ? " +10" : ""}
            </UI.Inline>
          )}
        </For>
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
  const parry = props.action === "guard"
  const burst = props.action === "burst"
  const full = () => props.run.focus === 3
  const disabled = () => (parry && full()) || (burst && !full())
  const damage = () => (parry ? 1 : burst ? props.run.attack * 3 + 2 : props.run.attack)
  const finish = () => damage() >= props.run.fight!.hp
  const cost = () => (finish() ? 0 : Math.max(0, props.incoming - (parry ? 8 : 0)))
  const danger = () => cost() >= props.run.hp
  const focus = () => {
    if (burst) return full() ? t("−3 focus", "−3 élan") : t("Needs 3 focus", "3 élan requis")
    if (full()) return parry ? t("Focus full", "Élan max.") : ""
    return "+" + Math.min(parry ? 2 : 1, 3 - props.run.focus) + t(" focus", " élan")
  }
  const result = () => {
    if (finish()) return t("Finisher", "Coup fatal")
    if (danger()) return t("Defeat", "Défaite")
    if (cost() === 0) return t("No HP lost", "Aucune perte")
    return "−" + cost() + t(" HP", " PV")
  }
  return (
    <UI.Button
      class="depths-btn"
      classList={{ "is-lethal": !disabled() && finish(), "is-risk": !disabled() && danger() }}
      data-depths={props.action}
      disabled={disabled()}
      onClick={() => props.send(props.action)}
    >
      {burst ? "Crescendo" : parry ? t("Parry", "Parade") : t("Strike", "Frappe")}
      <UI.Hint>
        {damage()} {t("damage", damage() === 1 ? "dégât" : "dégâts")}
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
  const d = () => props.game.chapter!.depths
  const armor = () => (d().equipped === "cloak" ? d().relics.cloak : 0)
  const [leaving, confirm] = createSignal(false)
  const send = (cmd: DepthsCommand) => {
    confirm(false)
    props.send(cmd)
  }
  const note = () => {
    const note = r().note
    const text = note === "arrive" ? t(...DEPTHS_ROUTES[r().route].opening) : t(...DEPTHS_NOTES[note])
    if (note === "trap") return text + ` −${r().taken} ${t("HP", "PV")}`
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
      classList={{ "is-fighting": !!r().fight, "is-cleared": r().note === "clear", "is-auto": r().auto }}
    >
      <Board {...props} message={note()} send={send} />
      <UI.Section class="depths-journal">
        <UI.Group class="depths-status">
          <UI.Inline>
            <DepthsMark name="hero" size={20} />{" "}
            <UI.Inline class="depths-wide">{t("Hero", "Héros")}</UI.Inline>
          </UI.Inline>
          <UI.Inline>
            {r().hp} / {r().maxHp} {t("HP", "PV")}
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
        <Show
          when={r().note !== "clear"}
          fallback={
            <UI.Group class="depths-finish">
              <UI.Heading>{t("The gate opens", "La porte s’ouvre")}</UI.Heading>
              <UI.Paragraph>{note()}</UI.Paragraph>
              <UI.Button class="depths-btn is-primary" data-depths="bank" onClick={() => send("bank")}>
                <Icon name="memory" />
                <UI.Inline>
                  {t("Bank", "Rapporter")} {r().haul} {t("memories", "souvenirs")}
                  <UI.Hint>
                    {t(...DEPTHS_RELICS[r().prize].name)} · {t("rank", "rang")}{" "}
                    {Math.min(3, d().relics[r().prize] + r().depth)}/3
                  </UI.Hint>
                </UI.Inline>
              </UI.Button>
              <UI.Paragraph class="depths-risk">
                {t(
                  "Next floor +1 attack, +10 HP, richer loot. Stronger foes. Defeat costs the pack and leaves a permanent Echo Scar.",
                  "Plus bas, +1 en attaque, +10 PV, plus de butin. Ennemis renforcés. Défaite = perte du butin et cicatrice d’écho permanente.",
                )}
              </UI.Paragraph>
              <UI.Button class="depths-btn is-risk" data-depths="deeper" onClick={() => send("deeper")}>
                <Icon name="warning" />
                {t("Risk the pack", "Risquer la besace")} · {t("Depth", "Niveau")} {r().depth + 1}
              </UI.Button>
            </UI.Group>
          }
        >
          <Show
            when={r().fight}
            fallback={
              <UI.Group class="depths-goal">
                <UI.Heading>
                  {r().fork
                    ? t("Face the warden", "Affronte le gardien")
                    : t("Find the fork", "Trouve le diapason")}
                </UI.Heading>
                <Show when={!r().auto}>
                  <UI.Paragraph>
                    {t("Choose a lit stone.", "Choisis une dalle éclairée.")}
                    <UI.Inline class="depths-wide">
                      {t(
                        " Short detours avoid visible snares when possible.",
                        " Un court détour peut éviter un piège visible.",
                      )}
                    </UI.Inline>
                  </UI.Paragraph>
                </Show>
              </UI.Group>
            }
          >
            {(fight) => (
              <UI.Group class="depths-enemy">
                <UI.Group class="depths-status">
                  <UI.Inline>
                    <DepthsMark name={fight().kind} /> {t(...DEPTHS_TILES[fight().kind])}
                  </UI.Inline>
                  <UI.Inline>
                    {fight().hp} / {fight().maxHp}
                  </UI.Inline>
                </UI.Group>
                <UI.Group class="depths-meter">
                  <UI.Accent style={geometry.progress(fight().hp, fight().maxHp)} />
                </UI.Group>
                <UI.Paragraph classList={{ "depths-lethal": fight().incoming - armor() >= r().hp }}>
                  {t("Turn", "Tour")} {fight().round + 1} · {t("Incoming", "Dégâts prévus")}{" "}
                  {Math.max(0, fight().incoming - armor())}
                  <Show when={armor() > 0}>
                    <UI.Inline class="depths-block">
                      {" "}
                      · {t("Armour", "Armure")} {armor()}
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
              "depths-wide": r().note === "arrive" || r().note === "ambush" || r().note === "sound",
            }}
            aria-live="polite"
          >
            {note()}
          </UI.Paragraph>
          <Show when={r().auto}>
            <UI.Paragraph class="depths-auto" role="status">
              {t("Auto stops at the gate and pauses offline.", "Arrêt à la porte. Pause hors ligne.")}
            </UI.Paragraph>
          </Show>
          <UI.Group class="depths-controls">
            <UI.Button
              class="depths-btn"
              classList={{ "is-primary": r().auto || !r().fight }}
              aria-pressed={r().auto}
              data-depths="auto"
              onClick={() => send(r().auto ? "manual" : "auto")}
            >
              <Icon name={r().auto ? "hero" : "route"} size={17} />
              {r().auto ? t("Manual", "Manuel") : t("Auto floor", "Auto")}
            </UI.Button>
            <Show when={!r().fight && !r().auto && !r().seen.every(Boolean)}>
              <UI.Button
                class="depths-btn"
                data-depths="sound"
                disabled={props.game.resources.chorus < 3}
                onClick={() => send("sound")}
              >
                <Icon name="chorus" size={18} />
                {t("Map · 3 Chorus", "Carte · 3 Chœur")}
              </UI.Button>
            </Show>
            <Show when={!r().auto && r().hp < r().maxHp && r().tonics > 0}>
              <UI.Button class="depths-btn" data-depths="heal" onClick={() => send("heal")}>
                <DepthsMark name="flask" size={17} />
                {t("Heal", "Soin")} +{Math.min(14, r().maxHp - r().hp)} {t("HP", "PV")}
              </UI.Button>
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
    </UI.Group>
  )
}

export function DepthsPanel(props: Props) {
  return (
    <UI.Group class="depths">
      <Show when={props.game.chapter?.depths.run} fallback={<Entrance {...props} />}>
        {(run) => <Expedition {...props} run={run()} />}
      </Show>
    </UI.Group>
  )
}
