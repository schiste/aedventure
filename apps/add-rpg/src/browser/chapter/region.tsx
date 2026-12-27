import { createSignal, Index, onCleanup, Show } from "solid-js"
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
import { HEX_KM } from "./world-hex"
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
  const wide = window.matchMedia("(min-width: 761px)")
  const [desktop, setDesktop] = createSignal(wide.matches)
  const resize = () => setDesktop(wide.matches)
  wide.addEventListener("change", resize)
  onCleanup(() => wide.removeEventListener("change", resize))
  const c = () => p.game.chapter!
  const region = () => c().region
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const loc = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const [picked, pick] = createSignal(
    region().target ?? region().dispatches.find((d) => d.event === "pact" || d.event === "mutiny")?.site ?? 2,
  )
  const [pane, open] = createSignal<(typeof panes)[number]>("site")
  const inlineOrder = () =>
    pane() === "orders" && !desktop() && region().founded && region().policy === "hold"
  const [plan, preview] = createSignal(region().policy)
  // Target and reserve are live commands shared by every plan. A preview
  // must never redirect a convoy or lift the cap on a running campaign.
  const settingsLocked = () =>
    region().policy === "march" || (region().policy !== "hold" && region().policy !== plan())
  const standDown = () => {
    p.send({ policy: "hold" })
    preview("hold")
  }
  // Online production runs at full speed. Watch and Gather can move the
  // turn boundary without advancing pressure, so recompute on every return.
  const attackIn = () => Math.ceil((3 - region().pressure) * 60 - region().progress)
  const absence = () =>
    ({
      patrol: t("Patrol", "Patrouilles"),
      gather: t("Gather", "Collecte"),
      watch: t("Watch", "Veille"),
    })[c().orders]
  const [giveAway, confirmCharter] = createSignal(false)
  const site = () => region().sites[picked()]
  const place = () => REGION_PLACES[picked()]
  const select = (index: number) => {
    confirmCharter(false)
    pick(index)
    open("site")
  }
  const hex = () => {
    const cell = site().cell
    return cell == null ? undefined : p.game.hexes[cell]
  }
  // The field's exposed alternative is a preview only. Only a protected
  // path in the worker's site projection can carry ordinary villagers.
  const path = () => {
    const { cell, protected: shelter, path } = site()
    return shelter || cell == null ? path : (p.game.fieldPlans?.[cell]?.path ?? [])
  }
  const position = () => {
    const h = hex()
    if (!h) return t("Beyond this map", "Au-delà de la carte")
    const distance = path().length ? path().length - 1 : h.distance
    const exposed = path()
      .slice(1)
      .filter((i) => p.game.hexes[i]?.state !== "stabilized").length
    const protection = site().protected
      ? t("protected", "à l’abri")
      : path().length
        ? exposed + t(" exposed", " à découvert")
        : t("no route", "aucun trajet")
    return "(" + h.q + ", " + h.r + ") · " + distance + " hex · " + distance * HEX_KM + " km · " + protection
  }
  const access = () => {
    if (!hex())
      return t(
        "Tours is beyond the edge of this world. No outpost or order can reach it yet.",
        "Tours se trouve au-delà de cette carte. Aucun poste ni ordre ne peut encore l’atteindre.",
      )
    if (!site().protected)
      return t(
        "No continuous shelter. Grow the Bubble toward this hex or place a field relay. Survey, supply and trade wait for a protected route.",
        "Aucun chemin protégé. Étends la Bulle vers cet hexagone ou pose un relais sur la carte. Relevés, ravitaillement et commerce attendent un trajet sûr.",
      )
    return ""
  }
  const supplies = () => c().town.supplies
  const pack = (n: number) => n + " " + t(n === 1 ? "pack" : "packs", "colis")
  const memory = (n: number) =>
    n + " " + t(n === 1 ? "memory" : "memories", n === 1 ? "souvenir" : "souvenirs")
  const vote = () =>
    t(
      "Repair the hayloft and vote to unlock trade, relays and 4 packs.",
      "Répare le grenier et vote pour débloquer le commerce, les relais et 4 colis.",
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
  const status = () =>
    (site().charted ? loc(REGION_HOLDERS[site().holder]) : t("Uncharted", "À relever")) +
    ([3, 8, 10].includes(picked()) ? t(" · Approach", " · Accès") : "")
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
  const discovered = () => log()[0]?.event === "chart" && log()[0].site === picked()
  const unsuitableTarget = () => {
    const target = region().target
    if (target === null || plan() === "hold") return ""
    const stop = region().sites[target]
    if (!stop.protected)
      return t(
        "Supply is paused until a protected route returns.",
        "Le ravitaillement attend le rétablissement du trajet protégé.",
      )
    if (plan() === "march" && !(stop.holder === "rebel" && stop.adjacent))
      return t("No siege here. Your relays are still exposed.", "Pas de siège ici. Relais exposés.")
    if (
      plan() === "expand" &&
      !stop.offers.some(({ command }) => "settle" in command || "fortify" in command)
    )
      return t("Choose a site ready to settle or fortify.", "Choisis un site à bâtir ou à fortifier.")
    if (plan() === "trade" && !stop.offers.some(({ command }) => "exchange" in command))
      return t("Choose an ally connected to the Studio.", "Choisis un allié relié au Studio.")
    return ""
  }
  const notes = () =>
    ({
      studio: t(
        "The Bubble starts here. Pale green hexes protect people and supplies.",
        "La Bulle part d’ici. Les hexagones vert clair protègent habitants et réserves.",
      ),
      free: t(
        (region().founded ? "A relay" : "After the vote, a relay") +
          " here yields +" +
          product() +
          " per turn.",
        (region().founded ? "Un relais" : "Après le vote, un relais") +
          " ici rapporte +" +
          product() +
          " par tour.",
      ),
      relay: t(
        "A wall boosts yield and stops one attack. Autonomy trades this income for an ally.",
        "Un mur augmente le rendement et bloque une attaque. Avec l’autonomie, tu cèdes la production pour gagner un allié.",
      ),
      ally: t(
        "Trade builds trust. At rank 3 this branch doubles its return.",
        "Le commerce renforce la confiance. Au rang 3, les alliés doublent leur don.",
      ),
      rebel: t(
        "Each envoy removes one rank. At zero the rebels join you. March unlocks siege.",
        "Chaque négociation retire un rang. À zéro, les rebelles rallient le Studio. La Marche ouvre le siège.",
      ),
    })[site().holder]
  const modeName = (name: (typeof panes)[number]) =>
    ({
      site: t("Map", "Carte"),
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
      <div class="rg-layout" data-pane={pane()}>
        <nav class="rg-tabs" aria-label={t("Map tools", "Outils de la carte")}>
          {panes.map((name) => (
            <button type="button" aria-pressed={pane() === name} onClick={() => tabs(name)}>
              {modeName(name)}
            </button>
          ))}
        </nav>
        <div class="rg-board">
          <Atlas
            region={region()}
            fr={p.fr}
            selected={picked()}
            select={select}
            hexes={p.game.hexes}
            path={path()}
          />
          <div class="rg-legend">
            {(["studio", "relay", "ally", "rebel"] as const).map((holder) => (
              <span data-holder={holder}>{loc(REGION_HOLDERS[holder])}</span>
            ))}
            <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">
              © OpenStreetMap contributors · ODbL <Arrow />
            </a>
          </div>
          <Show when={region().founded}>
            <div class="rg-strip">
              <span>{pack(supplies())}</span>
              <Show when={inlineOrder()} fallback={<span>{memory(c().memory)}</span>}>
                <span>
                  {t("Live", "En cours")} · {loc(REGION_POLICIES[region().policy].title)}
                </span>
              </Show>
              <Show
                when={region().policy === "march" && pane() !== "orders"}
                fallback={
                  <span>
                    {t("Turn", "Tour")} {region().turn} · {Math.ceil(60 - region().progress)}s
                  </span>
                }
              >
                <button type="button" class="rg-stop rg-recall" onClick={standDown}>
                  {t("Attack in ", "Attaque dans ")}
                  {attackIn()} s · {t("Stop March", "Stop")}
                </button>
              </Show>
            </div>
          </Show>
        </div>
        <div class="rg-desk">
          <Show when={pane() === "site"}>
            <div class="rg-heading">
              <div aria-live="polite" aria-atomic="true">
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

            <p class="rg-distance" data-region-distance>
              {position()}
            </p>
            <Show when={access()}>
              {(reason) => (
                <p class="rg-warning" data-region-lock>
                  {reason()}
                </p>
              )}
            </Show>
            <Show
              when={
                site().protected && site().charted && (site().holder === "relay" || site().holder === "free")
              }
            >
              <div class="rg-yield">
                <span>{t("Relay yield", "Rendement")}</span>
                <strong>
                  +{product()} / {t("turn", "tour")}
                </strong>
              </div>
            </Show>
            <Show
              when={
                site().protected && site().charted && picked() !== 0 && region().founded && !site().adjacent
              }
            >
              <p class="rg-warning">
                {t(
                  "No trading partner. Establish a relay or alliance with one of these partners first.",
                  "Aucun partenaire. Obtiens un relais ou une alliance chez un de ces partenaires.",
                )}
              </p>
              <div class="rg-neighbours">
                <Index each={neighbours()}>
                  {(id) => (
                    <button type="button" onClick={() => select(id())}>
                      {REGION_PLACES[id()].name}
                    </button>
                  )}
                </Index>
              </div>
            </Show>
            <Show when={giveAway()}>
              <p class="rg-warning">
                {t(
                  "The relay and its income pass to an ally for this cycle.",
                  "Le relais et sa production passent à un allié pour ce cycle.",
                )}
              </p>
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
                const waiting = () => p.game.resources.bassline < offer().bass
                const remaining = () => supplies() - offer().supplies
                const crossesReserve = () =>
                  offer().supplies > 0 && remaining() >= 0 && remaining() < region().reserve
                const act = () => {
                  if (key() === "charter" && !giveAway()) {
                    confirmCharter(true)
                    return
                  }
                  p.send(offer().command)
                  confirmCharter(false)
                }
                return (
                  <>
                    <button
                      type="button"
                      class="rg-act"
                      data-operation={key()}
                      classList={{
                        secondary: key() === "charter" && !giveAway(),
                        danger: key() === "strike" || (key() === "charter" && giveAway()),
                      }}
                      aria-describedby={waiting() || crossesReserve() ? "rg-cost-" + key() : undefined}
                      disabled={remaining() < 0 || waiting()}
                      onClick={act}
                    >
                      <span>
                        {key() === "charter" && giveAway()
                          ? t("Confirm independence", "Confirmer l’autonomie")
                          : key() === "survey"
                            ? t("Chart ", "Cartographier ") + place().name
                            : loc(REGION_ACTIONS[key()])}
                        <Show when={offer().memory > 0}>
                          <small>+{memory(offer().memory)}</small>
                        </Show>
                      </span>
                      <span>{cost() || "→"}</span>
                    </button>
                    <Show when={waiting()}>
                      <p class="rg-hint" id={"rg-cost-" + key()}>
                        {t(
                          "Wait for Bassline to refill or play a phrase at Studio Echo.",
                          "Attends que les Basses remontent ou joue une phrase au Studio Echo.",
                        )}
                      </p>
                    </Show>
                    <Show when={crossesReserve()}>
                      <p class="rg-warning" id={"rg-cost-" + key()}>
                        {t(
                          "This leaves " +
                            pack(remaining()) +
                            ", below your reserve of " +
                            region().reserve +
                            ".",
                          "Il restera " +
                            pack(remaining()) +
                            ", sous ta réserve de " +
                            region().reserve +
                            ".",
                        )}
                      </p>
                    </Show>
                  </>
                )
              }}
            </Index>
            <Show when={site().protected && (site().holder !== "free" || !site().charted)}>
              <p>{notes()}</p>
            </Show>
            <Show when={discovered()}>
              <p class="rg-note" role="status">
                {loc(place().discovery)}
              </p>
            </Show>
            <Show when={!region().founded && site().charted}>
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
            <details class="rg-notes" open={desktop()}>
              <summary>
                {t("Trading partners & field notes", "Partenaires et carnet")} · {place().name}
              </summary>
              <div class="rg-neighbours">
                <Index each={neighbours()}>
                  {(id) => (
                    <button type="button" onClick={() => select(id())}>
                      <Arrow /> {REGION_PLACES[id()].name}
                    </button>
                  )}
                </Index>
              </div>

              <Show when={site().holder === "ally" || site().holder === "rebel"}>
                <strong>{loc(place().faction)}</strong>
              </Show>
              <Show when={site().charted && !discovered()}>
                <p class="rg-note">{loc(place().discovery)}</p>
              </Show>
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
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={"https://www.wikidata.org/wiki/" + v().wikidata}
                    >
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
            </details>
          </Show>
          <Show when={pane() === "orders"}>
            <Show when={!inlineOrder()}>
              <div class="rg-heading">
                <div>
                  <span class="rg-label">{t("Current orders", "Ordres en cours")}</span>
                  <h2>{loc(REGION_POLICIES[region().policy].title)}</h2>
                </div>
                <Show when={region().policy !== "hold"}>
                  <button type="button" class="rg-stop" onClick={standDown}>
                    {t("Stand down", "Suspendre")}
                  </button>
                </Show>
              </div>
            </Show>
            <div class="rg-plans">
              {policies.map((id) => (
                <button type="button" aria-pressed={plan() === id} onClick={() => preview(id)}>
                  {loc(REGION_POLICIES[id].title)}
                </button>
              ))}
            </div>
            <Show when={region().policy === "march" && plan() !== "march"}>
              <p class="rg-warning">
                {t("March is live. Attack in ", "Marche active. Attaque dans ")}
                {attackIn()} s.{" "}
                {t("Stand down to stop attacks.", "Suspends la Marche pour arrêter les attaques.")}
              </p>
            </Show>
            <p>
              {plan() === "march" && region().target !== null
                ? t(
                    "Siege costs 4 packs. A fixed target stops patrols.",
                    "Cible fixe · siège à 4 colis, sans ronde.",
                  )
                : loc(REGION_POLICIES[plan()].detail)}
            </p>
            <Show when={plan() === "hold" && region().pressure > 0}>
              <small class="rg-hint">
                {t("Pressure stays at ", "Pression maintenue à ")}
                {region().pressure}/3. {t("March resumes from here.", "La Marche reprendra ici.")}
              </small>
            </Show>
            <Show when={plan() === "trade" || plan() === "expand"}>
              <small class="rg-hint" data-away={c().orders}>
                {absence()} ·{" "}
                {c().orders === "watch"
                  ? t("Paused while away. Resumes on return.", "En pause hors ligne. Reprise au retour.")
                  : t("Spends above reserve while away.", "Dépenses hors ligne au-delà de la réserve.")}
              </small>
            </Show>
            <p class="rg-distance">
              {t(
                "Convoys require a continuous path inside the Bubble. A chart alone cannot supply a relay.",
                "Chaque convoi exige un chemin continu dans la Bulle. Un relevé seul ne ravitaille pas un relais.",
              )}
            </p>
            <Show when={plan() === "march"}>
              <p class="rg-warning" data-away={c().orders}>
                <b>
                  {t("Online attack in ", "En ligne, attaque dans ")}
                  {attackIn()} s · {region().pressure}/3.
                </b>{" "}
                {t(
                  "Every 3 turns the weakest supplied relay loses a wall or rebels if unguarded, even at 0 packs.",
                  "Tous les 3 tours, le relais ravitaillé le plus faible perd un mur ou se révolte sans mur, même à 0 colis.",
                )}{" "}
                {absence()} ·{" "}
                {c().orders === "patrol"
                  ? t("War continues offline.", "Guerre maintenue hors ligne.")
                  : t("War pauses offline and resumes on return.", "Trêve hors ligne, reprise au retour.")}
              </p>
            </Show>
            <Show when={plan() === "march" && region().founded}>
              <label class="rg-budget">
                <span>
                  {t("Offline attack limit", "Limite par absence")}
                  <Show when={region().budget > 0}>
                    <small>{t("Then stand down", "Puis arrêt de la Marche")}</small>
                  </Show>
                </span>
                <select
                  aria-label={t("Offline attack limit", "Limite d’attaques hors ligne")}
                  disabled={settingsLocked()}
                  value={region().budget}
                  onChange={(e) => p.send({ budget: Number(e.currentTarget.value) })}
                >
                  {[1, 3, 10, 0].map((n) => (
                    <option value={n}>{n || t("Unlimited", "Sans limite")}</option>
                  ))}
                </select>
              </label>
              <Show when={region().budget === 0}>
                <small class="rg-hint">
                  {t(
                    "All relays can defect. The Studio stays safe.",
                    "Tous les relais peuvent se révolter. Le Studio reste protégé.",
                  )}
                </small>
              </Show>
            </Show>
            <Show when={!region().founded}>
              <p>{vote()}</p>
            </Show>
            <Show when={region().founded}>
              <Show when={plan() !== "hold"}>
                <div class="rg-settings">
                  <label>
                    {t("Live target", "Cible active")}
                    <select
                      disabled={settingsLocked()}
                      value={region().target ?? ""}
                      onChange={(e) =>
                        p.send({
                          target: e.currentTarget.value === "" ? null : Number(e.currentTarget.value),
                        })
                      }
                    >
                      <option value="">{t("All routes", "Toutes les routes")}</option>
                      {REGION_PLACES.slice(1).map((v, i) => (
                        <option value={i + 1} disabled={region().sites[i + 1].cell == null}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Reserve", "Réserve")}
                    <select
                      disabled={settingsLocked()}
                      value={region().reserve}
                      onChange={(e) => p.send({ reserve: Number(e.currentTarget.value) })}
                    >
                      {[0, 4, 12, 24].map((n) => (
                        <option value={n}>{pack(n)}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <Show when={settingsLocked()}>
                  <small class="rg-hint rg-locked">
                    {t(
                      "Stand down before changing these settings.",
                      "Suspends les ordres avant de modifier ces réglages.",
                    )}
                  </small>
                </Show>
                <Show when={unsuitableTarget()}>{(issue) => <small class="rg-hint">{issue()}</small>}</Show>
              </Show>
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
            <details class="rg-notes">
              <summary>{t("How offline orders work", "Ordres hors ligne")}</summary>
              <p>{rest()}</p>
              <p>
                {t(
                  "Only Patrol allows March to attack offline. The limit resets per absence. Online attacks have no cap and can resume immediately on return. A target restricts spending. The reserve protects packs from automatic purchases. Neither prevents an attack.",
                  "Seules les Patrouilles autorisent la Marche hors ligne. La limite vaut pour une absence. En ligne, les attaques sont illimitées et peuvent reprendre dès ton retour. La cible limite les achats. La réserve protège les colis des achats automatiques. Ni l’une ni l’autre ne bloque les attaques.",
                )}
              </p>
            </details>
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
