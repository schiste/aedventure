import { createSignal, Index, Show } from "solid-js"
import {
  REGION_ACTIONS,
  REGION_EVENTS,
  REGION_HOLDERS,
  REGION_PLACES,
  REGION_POLICIES,
  REGION_SOURCES,
  type RegionAction,
  type RegionCommand,
  type RegionPolicy,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Atlas } from "./region-atlas"
import "./region.css"

const policies: RegionPolicy[] = ["hold", "trade", "expand", "march"]
const panes = ["site", "orders", "journal"] as const

function Arrow() {
  return (
    <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor">
      <path d="M1 11 10 2M3 2H10V9" stroke-width="1.5" />
    </svg>
  )
}

export function RegionPanel(p: {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: RegionCommand) => void
}) {
  const c = () => p.game.chapter!
  const region = () => c().region
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const loc = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const [picked, pick] = createSignal(
    region().target ?? (c().decision === "seize" || c().decision === "charter" ? 1 : 2),
  )
  const [pane, open] = createSignal<(typeof panes)[number]>("site")
  const [plan, preview] = createSignal(region().policy)
  const [giveAway, confirmCharter] = createSignal(false)
  const site = () => region().sites[picked()]
  const place = () => REGION_PLACES[picked()]
  const select = (index: number) => {
    confirmCharter(false)
    pick(index)
    open("site")
  }
  const supplies = () => c().town.supplies
  const pack = (n: number) => n + " " + t(n === 1 ? "pack" : "packs", "colis")
  const memory = (n: number) =>
    n + " " + t(n === 1 ? "memory" : "memories", n === 1 ? "souvenir" : "souvenirs")
  const vote = () =>
    t(
      "Repair the hayloft and finish the council vote to open trade and build relays. The first wagon carries 4 packs.",
      "Répare le grenier puis termine le vote pour ouvrir le commerce et bâtir des relais. Le premier chariot apporte 4 colis.",
    )
  const quantity = () => (site().holder === "relay" ? site().rank : 1)
  const product = () =>
    ({
      none: "",
      supplies: pack(quantity()),
      chorus: 2 * quantity() + t(" Chorus", " Chœur"),
      bass: 4 * quantity() + t(" Bassline", " Basses"),
    })[site().goods]
  const neighbours = () =>
    region()
      .routes.filter((r) => r.includes(picked()))
      .map(([a, b]) => (a === picked() ? b : a))
  const status = () => (site().charted ? loc(REGION_HOLDERS[site().holder]) : t("Uncharted", "À relever"))
  const disabled = () =>
    plan() !== "hold" && (!region().founded || !c().automation || (plan() === "march" && c().memory < 1))
  const rest = () =>
    t(
      "Watch pauses orders while away. Gather permits trade and expansion. Patrol also permits war.",
      "En ton absence, la Veille suspend les ordres. La Collecte permet commerce et expansion. La Patrouille autorise aussi la guerre.",
    )
  const next = () =>
    region().target === null ? t("All routes", "Toutes les routes") : REGION_PLACES[region().target!].name
  const log = () => region().dispatches
  const notes = () =>
    ({
      studio: t(
        "Every route starts here. Select a neighbouring landmark to trace a road.",
        "Toute route part d’ici. Choisis un point voisin pour tracer un trajet.",
      ),
      free: !site().charted
        ? site().offers.length
          ? t(
              "The old atlas marks a stop here. Trace the route to reveal its story and the next crossings.",
              "L’ancien atlas indique une halte. Trace le trajet pour révéler son histoire et les prochains passages.",
            )
          : t(
              "Chart a neighbouring site to reach this stop.",
              "Relève un site voisin pour atteindre cette halte.",
            )
        : t(
            "Connect this site to the Studio through friendly relays or allies.",
            "Relie ce site au Studio par des relais ou des alliés.",
          ),
      relay: t(
        "Each wall adds one level of output and absorbs one attack. Autonomy makes the relay an independent trading partner.",
        "Chaque rempart ajoute un niveau de production et absorbe une attaque. Un relais autonome devient un partenaire commercial indépendant.",
      ),
      ally: t(
        "These voices left the Studio. Each convoy earns their trust. At rank 3 they send twice as many memories.",
        "Ces voix viennent du Studio. Chaque convoi gagne leur confiance. Au rang 3, elles envoient deux fois plus de souvenirs.",
      ),
      rebel: t(
        "Former Studio voices hold this road. Each envoy removes one rank of resistance. At zero they become allies. March unlocks siege instead.",
        "D’anciennes voix du Studio tiennent cette route. Chaque négociation enlève un rang de résistance. À zéro, elles deviennent alliées. La Marche permet le siège.",
      ),
    })[site().holder]
  const modeName = (name: (typeof panes)[number]) =>
    ({
      site: t("Site", "Lieu"),
      orders: t("Orders", "Ordres"),
      journal: t("Dispatches", "Dépêches"),
    })[name]
  const tabs = (name: (typeof panes)[number]) => {
    open(name)
    if (name === "orders") preview(region().policy)
    confirmCharter(false)
  }
  return (
    <section class="rg" aria-label={t("Touraine atlas", "Atlas de Touraine")}>
      <div class="rg-layout">
        <div>
          <Atlas region={region()} fr={p.fr} selected={picked()} select={select} />
          <div class="rg-legend">
            {(["studio", "relay", "ally", "rebel"] as const).map((holder) => (
              <span data-holder={holder}>{loc(REGION_HOLDERS[holder])}</span>
            ))}
            <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">
              © OpenStreetMap contributors · ODbL <Arrow />
            </a>
          </div>
          <div class="rg-strip">
            <span>{pack(supplies())}</span>
            <span>{memory(c().memory)}</span>
            <span>
              {Math.floor(p.game.resources.bassline)} {t("Bassline", "Basses")}
            </span>
            <Show when={region().founded}>
              <span>
                {t("Turn", "Tour")} {region().turn} · {Math.ceil(60 - region().progress)}s
              </span>
            </Show>
          </div>
        </div>
        <div class="rg-desk">
          <nav class="rg-tabs" aria-label={t("Map tools", "Outils de la carte")}>
            {panes.map((name) => (
              <button type="button" aria-pressed={pane() === name} onClick={() => tabs(name)}>
                {modeName(name)}
              </button>
            ))}
          </nav>
          <Show when={pane() === "site"}>
            <div class="rg-heading">
              <div>
                <span class="rg-label" data-holder={site().holder}>
                  {status()}
                  {site().rank > 0 ? " · " + site().rank + "/3" : ""}
                </span>
                <h2>{place().name}</h2>
              </div>
              <div class="rg-cycle">
                <button
                  type="button"
                  aria-label={t("Previous site", "Lieu précédent")}
                  onClick={() => select((picked() + REGION_PLACES.length - 1) % REGION_PLACES.length)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label={t("Next site", "Lieu suivant")}
                  onClick={() => select((picked() + 1) % REGION_PLACES.length)}
                >
                  ›
                </button>
              </div>
            </div>
            <Show when={site().holder === "ally" || site().holder === "rebel"}>
              <strong>{loc(place().faction)}</strong>
            </Show>
            <Show when={site().charted}>
              <p class="rg-note">{loc(place().discovery)}</p>
              <Show when={site().holder === "relay" || site().holder === "free"}>
                <div class="rg-yield">
                  <span>{t("Relay yield", "Rendement")}</span>
                  <strong>
                    +{product()} / {t("turn", "tour")}
                  </strong>
                </div>
              </Show>
            </Show>
            <Show when={site().charted && picked() !== 0 && region().founded && !site().adjacent}>
              <p class="rg-warning">
                {t(
                  "Supply line broken. Restore a friendly route to the Studio.",
                  "Liaison coupée. Rétablis un trajet allié jusqu’au Studio.",
                )}
              </p>
            </Show>
            <Show
              when={site().holder !== "free" || !site().charted || (region().founded && !site().adjacent)}
            >
              <p>{notes()}</p>
            </Show>
            <Index each={site().offers}>
              {(offer) => {
                const key = () => Object.keys(offer().command)[0] as RegionAction
                const cost = () =>
                  offer().supplies
                    ? pack(offer().supplies)
                    : offer().bass
                      ? offer().bass + t(" Bassline", " Basses")
                      : ""
                const act = () => {
                  if (key() === "charter" && !giveAway()) {
                    confirmCharter(true)
                    return
                  }
                  p.send(offer().command)
                  confirmCharter(false)
                }
                return (
                  <button
                    type="button"
                    class="rg-act"
                    data-operation={key()}
                    classList={{
                      secondary: key() === "charter" && !giveAway(),
                      danger: key() === "strike" || (key() === "charter" && giveAway()),
                    }}
                    disabled={supplies() < offer().supplies || p.game.resources.bassline < offer().bass}
                    onClick={act}
                  >
                    <span>
                      {key() === "charter" && giveAway()
                        ? t("Confirm independence", "Confirmer l’autonomie")
                        : loc(REGION_ACTIONS[key()])}
                      <Show when={offer().memory > 0}>
                        <small>+{memory(offer().memory)}</small>
                      </Show>
                    </span>
                    <span>{cost() || "→"}</span>
                  </button>
                )
              }}
            </Index>
            <Show when={giveAway()}>
              <p class="rg-warning">
                {t(
                  "The relay and its income pass to an ally for this cycle.",
                  "Le relais et sa production passent à un allié pour ce cycle.",
                )}
              </p>
            </Show>
            <Show when={!region().founded}>
              <p>{vote()}</p>
            </Show>
            <Show when={region().founded && site().offers.some((o) => o.supplies > supplies())}>
              <p>
                {t(
                  "Make packs at the settlement depot or build supply relays in Ambillou, La Membrolle and Savonnières.",
                  "Prépare des colis au dépôt ou bâtis des relais à Ambillou, La Membrolle et Savonnières.",
                )}
              </p>
            </Show>
            <div class="rg-neighbours">
              <Index each={neighbours()}>
                {(id) => (
                  <button type="button" onClick={() => select(id())}>
                    <Arrow /> {REGION_PLACES[id()].name}
                  </button>
                )}
              </Index>
            </div>
            <div class="rg-link">
              <a
                target="_blank"
                rel="noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${place().lat}&mlon=${place().lon}#map=15/${place().lat}/${place().lon}`}
              >
                {place().town} <Arrow />
                <small>
                  {place().lat.toFixed(5)}° N · {place().lon.toFixed(5)}° E
                </small>
              </a>
              <Show when={REGION_SOURCES[picked()]}>
                {(v) => (
                  <a target="_blank" rel="noreferrer" href={"https://www.wikidata.org/wiki/" + v().wikidata}>
                    Wikidata <Arrow />
                  </a>
                )}
              </Show>
            </div>
            <a
              class="rg-source"
              target="_blank"
              rel="noreferrer"
              href={"https://fr.wikipedia.org/wiki/" + REGION_SOURCES[picked()].article}
            >
              {t("Before the Silence", "Avant le Silence")} ·{" "}
              {REGION_SOURCES[picked()].article.split("_(")[0].replaceAll("_", " ")}
              <br />
              {t("Commune elevation", "Altitude de la commune")} {REGION_SOURCES[picked()].height} m ·
              Wikipédia <Arrow />
            </a>
          </Show>
          <Show when={pane() === "orders"}>
            <div class="rg-heading">
              <div>
                <span class="rg-label">{t("Current orders", "Ordres en cours")}</span>
                <h2>{loc(REGION_POLICIES[region().policy].title)}</h2>
              </div>
              <Show when={region().policy !== "hold"}>
                <button
                  type="button"
                  class="rg-stop"
                  onClick={() => {
                    p.send({ policy: "hold" })
                    preview("hold")
                  }}
                >
                  {t("Stand down", "Suspendre")}
                </button>
              </Show>
            </div>
            <div class="rg-plans">
              {policies.map((id) => (
                <button type="button" aria-pressed={plan() === id} onClick={() => preview(id)}>
                  {loc(REGION_POLICIES[id].title)}
                </button>
              ))}
            </div>
            <p>{loc(REGION_POLICIES[plan()].detail)}</p>
            <Show when={plan() === "march"}>
              <p class="rg-warning">
                {t(
                  "Every third March turn removes one wall from your weakest relay. A bare relay rebels, even if packs run out. Patrol keeps this risk active offline.",
                  "Tous les trois tours de Marche, le relais le plus faible perd un rempart. Sans mur, il se révolte, même sans colis. Ce risque continue hors ligne en Patrouille.",
                )}{" "}
                {region().pressure}/3
              </p>
            </Show>
            <Show when={plan() === "march" && region().founded}>
              <label class="rg-budget">
                {t("Stand down after attacks while away", "Suspendre après les attaques hors ligne")}
                <select
                  aria-label={t("Offline attack limit", "Limite d’attaques hors ligne")}
                  value={region().budget}
                  onChange={(e) => p.send({ budget: Number(e.currentTarget.value) })}
                >
                  {[1, 3, 10, 0].map((n) => (
                    <option value={n}>{n || t("Unlimited", "Sans limite")}</option>
                  ))}
                </select>
              </label>
              <small>
                {region().budget === 0
                  ? t(
                      "All relays can defect. The Studio stays safe.",
                      "Tous les relais peuvent se révolter. Le Studio reste protégé.",
                    )
                  : t(
                      "Maximum wall or relay losses in one absence",
                      "Pertes maximales de murs ou de relais par absence",
                    ) +
                    " · " +
                    region().budget}
              </small>
            </Show>
            <Show when={!region().founded}>
              <p>{vote()}</p>
            </Show>
            <Show when={region().founded}>
              <div class="rg-settings">
                <label>
                  {t("Target", "Cible")}
                  <select
                    value={region().target ?? ""}
                    onChange={(e) =>
                      p.send({ target: e.currentTarget.value === "" ? null : Number(e.currentTarget.value) })
                    }
                  >
                    <option value="">{t("All routes", "Toutes les routes")}</option>
                    {REGION_PLACES.slice(1).map((v, i) => (
                      <option value={i + 1}>{v.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Keep", "Garder")}
                  <select
                    value={region().reserve}
                    onChange={(e) => p.send({ reserve: Number(e.currentTarget.value) })}
                  >
                    {[0, 4, 12, 24].map((n) => (
                      <option value={n}>{pack(n)}</option>
                    ))}
                  </select>
                </label>
              </div>
              <small>
                {t(
                  "Orders wait if the target or spare packs are unavailable.",
                  "Les ordres attendent une cible et des colis disponibles.",
                )}
              </small>
              <Show when={!c().automation}>
                <p>
                  {t(
                    "Build a flywheel to automate the routes.",
                    "Construis un volant d’inertie pour automatiser les routes.",
                  )}
                </p>
              </Show>
              <Show when={plan() === "march" && c().memory < 1}>
                <p>{t("Recover one memory first.", "Rapporte d’abord un souvenir.")}</p>
              </Show>
              <Show when={plan() !== region().policy}>
                <button
                  type="button"
                  class="rg-act"
                  classList={{ danger: plan() === "march" }}
                  disabled={disabled()}
                  onClick={() => p.send({ policy: plan() })}
                >
                  {plan() === "march"
                    ? t("Accept the risk and march", "Accepter le risque et marcher")
                    : t("Issue orders", "Donner les ordres")}{" "}
                  <span>→</span>
                </button>
              </Show>
            </Show>
            <p>{rest()}</p>
          </Show>
          <Show when={pane() === "journal"}>
            <div class="rg-heading">
              <div>
                <span class="rg-label">{next()}</span>
                <h2>{modeName("journal")}</h2>
              </div>
            </div>
            <Show when={log().length === 0}>
              <p>{t("Chart a site to start the route book.", "Relève un lieu pour commencer le carnet.")}</p>
            </Show>
            <Index each={log()}>
              {(entry) => (
                <button type="button" class="rg-entry" onClick={() => select(entry().site)}>
                  <em>{entry().turn}</em>
                  <span>
                    {REGION_PLACES[entry().site].name}
                    <small>{loc(REGION_EVENTS[entry().event])}</small>
                  </span>
                </button>
              )}
            </Index>
            <p>
              {t(
                "The modern map locates the villages. Relays, alliances and paths are imagined. The journey to Bresme still takes six hexes.",
                "La carte actuelle situe les communes. Les relais, alliances et trajets sont fictifs. Le chemin de la Bresme compte toujours six cases.",
              )}
            </p>
          </Show>
        </div>
      </div>
    </section>
  )
}
