import * as UI from "./design/elements"
import { createEffect, createMemo, createSignal, Index, on, Show } from "solid-js"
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
import { Icon } from "./glyph"
import { BranchPanel, DeliveryReport } from "./region-branches"
import { GovernorPanel } from "./region-governor"
import { NetworkPanel } from "./region-network"
import "./design/region.css"

const policies: RegionPolicy[] = ["hold", "trade", "expand", "march"]

function Arrow() {
  return (
    <UI.Drawing
      aria-hidden="true"
      width="11"
      height="11"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
    >
      <UI.Path d="M1 11 10 2M3 2H10V9" stroke-width="1.5" />
    </UI.Drawing>
  )
}

export function RegionPanel(p: {
  game: SimulationSnapshot
  fr: boolean
  site: number
  onSite: (id: number) => void
  onSurvey: () => void
  orders?: boolean
  send: (cmd: RegionCommand) => void
}) {
  const c = () => p.game.campaign!
  const region = () => c().region
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const loc = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const picked = createMemo(() => p.site)
  const [plan, preview] = createSignal(region().policy)
  // A fresh worker snapshot must not dismiss a convoy preview. Only an
  // actual transition into or out of a named delegation changes the plan.
  const delegated = createMemo(() => region().delegation?.stop === null)
  const label = () =>
    delegated() ? t("Deliveries", "Livraisons") : loc(REGION_POLICIES[region().policy].title)
  createEffect(on(delegated, () => preview(region().policy)))
  // Target and reserve are live commands shared by every plan. A preview
  // must never redirect a convoy or lift the cap on a running campaign.
  const holdsOffice = () => region().sites[0].authority === "hero"
  const settingsLocked = () =>
    !holdsOffice() ||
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
  let orders!: HTMLDetailsElement
  let journal!: HTMLDetailsElement
  let notesPanel!: HTMLDetailsElement
  // Keep the map selection authoritative. Changing hexes must never carry
  // over a pending charter or an unissued order from a different site.
  createEffect(
    on([picked, createMemo(() => p.orders)], () => {
      confirmCharter(false)
      preview(region().policy)
      orders.open = !!p.orders
      journal.open = false
      notesPanel.open = false
    }),
  )
  // Only react to an actual disclosure gesture. Never scroll on a tick,
  // and keep the live stand-down button in view during a March review.
  const reveal = (details: HTMLDetailsElement) => {
    if (details.open) details.scrollIntoView({ block: "nearest" })
  }
  const select = (index: number) => {
    if (region().sites[index]?.cell == null) return
    journal.open = false
    notesPanel.open = false
    p.onSite(index)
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
    return (
      distance +
      t(distance === 1 ? " hex" : " hexes", distance === 1 ? " case" : " cases") +
      " · " +
      distance * HEX_KM +
      " km · " +
      protection
    )
  }
  const access = () => {
    if (!holdsOffice())
      return t(
        "You can still explore. The Studio council now issues regional orders.",
        "Tu peux toujours explorer. Le conseil du Studio donne désormais les ordres régionaux.",
      )
    if (site().holder === "relay" && site().authority !== "hero")
      return t("This relay has its own commander.", "Ce relais a son propre commandement.")
    if (!hex())
      return t(
        "Tours is beyond the edge of this world. No outpost or order can reach it yet.",
        "Tours se trouve au-delà de cette carte. Aucun poste ni ordre ne peut encore l’atteindre.",
      )
    if (!site().protected)
      return t(
        "Grow the Bubble or build a field relay. Villagers need continuous shelter to survey, trade and deliver supplies.",
        "Étends la Bulle ou pose un relais. Les habitants ont besoin d’un trajet protégé pour explorer, commercer et ravitailler ce lieu.",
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
  const quantity = () => {
    const g = region().governor
    return site().holder === "relay"
      ? site().rank + (g?.site === picked() ? g.bonus : 0) + Number(region().network?.places[picked()]?.studied ?? false)
      : 1
  }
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
    !holdsOffice() ||
    plan() !== "hold" && (!region().founded || !c().automation || (plan() === "march" && c().memory < 1))
  const rest = () =>
    t(
      "Watch pauses orders while away. Gather permits trade and expansion. Patrol also permits war.",
      "En ton absence, la Veille suspend les ordres. La Collecte permet commerce et expansion. La Patrouille autorise aussi la guerre.",
    )
  const next = () =>
    region().target === null ? t("All routes", "Toutes les routes") : REGION_PLACES[region().target!].name
  const log = () => region().dispatches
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
  return (
    <UI.Section class="rg" data-region-site={picked()} aria-label={place().name}>
      <UI.Group class="rg-heading" aria-live="polite" aria-atomic="true">
        <UI.Inline class="rg-label" data-holder={site().holder}>
          {status()}
          {site().rank > 0 ? " · " + site().rank + "/3" : ""}
        </UI.Inline>
        <UI.Inline class="rg-distance" data-region-distance>
          {position()}
        </UI.Inline>
      </UI.Group>
      <Show when={region().founded}>
        <UI.Group class="rg-strip">
          <UI.Inline>{pack(supplies())}</UI.Inline>
          <UI.Inline>{memory(c().memory)}</UI.Inline>
          <UI.Inline>
            {t("Turn", "Tour")} {region().turn} · {Math.ceil(60 - region().progress)}s
          </UI.Inline>
        </UI.Group>
        <Show when={region().policy !== "hold"}>
          <UI.Button
            type="button"
            class="rg-stop"
            classList={{ "rg-recall": region().policy === "march" }}
            onClick={standDown}
          >
            <UI.Inline>{label()}</UI.Inline>
            <Show when={region().policy === "march"}>
              <UI.Inline>
                {t("Attack in ", "Attaque dans ")}
                {attackIn()} s
              </UI.Inline>
            </Show>
            <UI.Bold>{t("Stand down", "Suspendre")}</UI.Bold>
          </UI.Button>
        </Show>
      </Show>
      <Show when={region().delegation}>
        <DeliveryReport game={p.game} fr={p.fr} site={picked()} send={p.send} select={select} />
      </Show>
      <Show when={region().pending?.length}>
        <UI.Paragraph class="rg-warning">
          {t("A new settlement needs a protected border.", "Une colonie attend une frontière sous la Bulle.")}
        </UI.Paragraph>
      </Show>
      <Show when={site().charted}>
        <UI.Paragraph class="rg-note" role="status">
          {loc(place().discovery)}
        </UI.Paragraph>
      </Show>
      <Show
        when={site().branch?.letter}
        fallback={
          <Show when={site().holder === "ally" || site().holder === "rebel"}>
            <UI.Strong>{loc(place().faction)}</UI.Strong>
          </Show>
        }
      >
        <BranchPanel game={p.game} fr={p.fr} site={picked()} send={p.send} select={select} />
      </Show>
      <Show when={access()}>
        {(reason) => (
          <UI.Paragraph class="rg-warning" data-region-lock>
            {reason()}
          </UI.Paragraph>
        )}
      </Show>
      <Show
        when={site().protected && site().charted && (site().holder === "relay" || site().holder === "free")}
      >
        <UI.Group class="rg-yield">
          <UI.Inline>{t("Relay yield", "Rendement")}</UI.Inline>
          <UI.Strong>
            +{product()} / {t("turn", "tour")}
          </UI.Strong>
        </UI.Group>
      </Show>
      <Show
        when={site().protected && site().charted && picked() !== 0 && region().founded && !site().adjacent}
      >
        <UI.Paragraph class="rg-warning">
          {t(
            "No trading partner. Establish a relay or alliance with one of these partners first.",
            "Aucun partenaire. Obtiens un relais ou une alliance chez un de ces partenaires.",
          )}
        </UI.Paragraph>
        <UI.Group class="rg-neighbours">
          <Index each={neighbours()}>
            {(id) => (
              <UI.Button
                type="button"
                disabled={region().sites[id()].cell == null}
                onClick={() => select(id())}
              >
                {REGION_PLACES[id()].name}
              </UI.Button>
            )}
          </Index>
        </UI.Group>
      </Show>
      <GovernorPanel game={p.game} fr={p.fr} site={picked()} send={p.send} select={select} />
      <NetworkPanel game={p.game} fr={p.fr} site={picked()} send={p.send} select={select} />
      <Show when={giveAway()}>
        <UI.Paragraph class="rg-warning">
          {t(
            "The ally takes command and keeps the income. You can still trade. Expansion orders here stop.",
            "L’allié prend le commandement et garde les revenus. Le commerce reste possible. L’expansion ici s’arrête.",
          )}
        </UI.Paragraph>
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
              <UI.Button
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
                <UI.Inline>
                  {key() === "charter" && giveAway()
                    ? t("Confirm independence", "Confirmer l’autonomie")
                    : key() === "charter" && region().governor?.site === picked() && region().governor?.stage === "petition"
                      ? t("Support their independence", "Soutenir leur indépendance")
                      : key() === "survey"
                      ? t("Chart ", "Cartographier ") + place().name
                      : loc(REGION_ACTIONS[key()])}
                  <Show when={offer().memory > 0}>
                    <UI.Hint>+{memory(offer().memory)}</UI.Hint>
                  </Show>
                </UI.Inline>
                <UI.Inline>{cost() || "→"}</UI.Inline>
              </UI.Button>
              <Show when={waiting()}>
                <UI.Paragraph class="rg-hint" id={"rg-cost-" + key()}>
                  {t(
                    "Wait for Bassline to refill or beat the drum at Studio Echo.",
                    "Attends que les Basses remontent ou bats du tambour au Studio Echo.",
                  )}
                </UI.Paragraph>
              </Show>
              <Show when={crossesReserve()}>
                <UI.Paragraph class="rg-warning" id={"rg-cost-" + key()}>
                  {t(
                    "This leaves " + pack(remaining()) + ", below your reserve of " + region().reserve + ".",
                    "Il restera " + pack(remaining()) + ", sous ta réserve de " + region().reserve + ".",
                  )}
                </UI.Paragraph>
              </Show>
            </>
          )
        }}
      </Index>
      <Show when={picked() > 1 && hex()}>
        <UI.PlaceLink type="button" data-local="survey" onClick={p.onSurvey}>
          <Icon name="route" />
          {t("Scout this hex", "Explorer cette case")}
          <Icon name="arrow" />
        </UI.PlaceLink>
      </Show>
      <Show when={site().protected && (site().holder !== "free" || !site().charted)}>
        <UI.Paragraph>{notes()}</UI.Paragraph>
      </Show>
      <Show when={region().mandate && (site().holder === "ally" || site().holder === "rebel")}>
        <UI.Hint>
          {t(
            "Shared evidence is a household tradition here: exchanges cost 2 packs and envoys 1, each one pack less.",
            "Le partage des témoignages est une tradition familiale : les échanges coûtent 2 colis et les négociations 1, un colis de moins chacun.",
          )}
        </UI.Hint>
      </Show>
      <Show when={!region().founded && site().charted}>
        <UI.Paragraph>{vote()}</UI.Paragraph>
      </Show>
      <Show when={region().founded && site().offers.some((o) => o.supplies > supplies())}>
        <UI.Paragraph>
          {t(
            "Make packs at the settlement depot or build supply relays in Ambillou, La Membrolle and Savonnières.",
            "Prépare des colis au dépôt ou bâtis des relais à Ambillou, La Membrolle et Savonnières.",
          )}
        </UI.Paragraph>
      </Show>
      <UI.Disclosure
        class="rg-notes"
        data-courier="partners"
        ref={notesPanel}
        onToggle={() => reveal(notesPanel)}
      >
        <UI.Summary>
          {t("Trading partners & field notes", "Partenaires et carnet")} · {place().name}
          <Show when={region().founded && neighbours().some((i) => !!region().sites[i].branch)}>
            <UI.Hint class="rg-hint">
              {t("Letters from nearby settlements", "Lettres des colonies voisines")}
            </UI.Hint>
          </Show>
        </UI.Summary>
        <UI.Group class="rg-neighbours">
          <Index each={neighbours()}>
            {(id) => (
              <UI.Button
                type="button"
                data-partner={id()}
                disabled={region().sites[id()].cell == null}
                onClick={() => select(id())}
              >
                <Arrow /> {REGION_PLACES[id()].name}
                <Show when={region().sites[id()].branch}>
                  {(b) => (
                    <UI.Hint>
                      {loc(REGION_PLACES[id()].faction)} · {b().credit}/3
                    </UI.Hint>
                  )}
                </Show>
              </UI.Button>
            )}
          </Index>
        </UI.Group>

        <UI.Group class="rg-link">
          <UI.Link
            target="_blank"
            rel="noreferrer"
            href={`https://www.openstreetmap.org/?mlat=${place().lat}&mlon=${place().lon}#map=15/${place().lat}/${place().lon}`}
          >
            {place().town} <Arrow />
            <UI.Hint>
              {place().lat.toFixed(5)}° N · {place().lon.toFixed(5)}° E
            </UI.Hint>
          </UI.Link>
          <Show when={REGION_SOURCES[picked()]}>
            {(v) => (
              <UI.Link
                target="_blank"
                rel="noreferrer"
                href={"https://www.wikidata.org/wiki/" + v().wikidata}
              >
                Wikidata <Arrow />
              </UI.Link>
            )}
          </Show>
        </UI.Group>
        <UI.Link
          class="rg-source"
          target="_blank"
          rel="noreferrer"
          href={"https://fr.wikipedia.org/wiki/" + REGION_SOURCES[picked()].article}
        >
          {t("Before the Silence", "Avant le Silence")} ·{" "}
          {REGION_SOURCES[picked()].article.split("_(")[0].replaceAll("_", " ")}
          <UI.Break />
          {t("Commune elevation", "Altitude de la commune")} {REGION_SOURCES[picked()].height} m · Wikipédia{" "}
          <Arrow />
        </UI.Link>
      </UI.Disclosure>
      <UI.Disclosure
        class="rg-notes rg-orders"
        hidden={!region().founded && !p.orders}
        ref={orders}
        onToggle={() => {
          if (orders.open) {
            if (!p.orders) reveal(orders)
            confirmCharter(false)
            preview(region().policy)
          }
        }}
      >
        <UI.Summary>
          {t("Convoy orders", "Ordres des convois")} · {label()}
        </UI.Summary>
        <Show
          when={!delegated()}
          fallback={
            <UI.Paragraph>
              {t(
                "Stand down to redirect the caravan. Unsent parcels stay at the Studio.",
                "Suspends les livraisons pour rediriger le convoi. Les colis en attente restent au Studio.",
              )}
            </UI.Paragraph>
          }
        >
          <UI.Group class="rg-plans">
            {policies.map((id) => (
              <UI.Button type="button" aria-pressed={plan() === id} onClick={() => preview(id)}>
                {loc(REGION_POLICIES[id].title)}
              </UI.Button>
            ))}
          </UI.Group>
          <Show when={region().policy === "march" && plan() !== "march"}>
            <UI.Paragraph class="rg-warning">
              {t("March is live. Attack in ", "Marche active. Attaque dans ")}
              {attackIn()} s.{" "}
              {t("Stand down to stop attacks.", "Suspends la Marche pour arrêter les attaques.")}
            </UI.Paragraph>
          </Show>
          <UI.Paragraph>
            {plan() === "march" && region().target !== null
              ? t(
                  "Siege costs 4 packs. A fixed target stops patrols.",
                  "Cible fixe · siège à 4 colis, sans ronde.",
                )
              : loc(REGION_POLICIES[plan()].detail)}
          </UI.Paragraph>
          <Show when={plan() === "hold" && region().pressure > 0}>
            <UI.Hint class="rg-hint">
              {t("Pressure stays at ", "Pression maintenue à ")}
              {region().pressure}/3. {t("March resumes from here.", "La Marche reprendra ici.")}
            </UI.Hint>
          </Show>
          <Show when={plan() === "trade" || plan() === "expand"}>
            <UI.Hint class="rg-hint" data-away={c().orders}>
              {absence()} ·{" "}
              {c().orders === "watch"
                ? t("Paused while away. Resumes on return.", "En pause hors ligne. Reprise au retour.")
                : t("Spends above reserve while away.", "Dépenses hors ligne au-delà de la réserve.")}
            </UI.Hint>
          </Show>
          <UI.Paragraph class="rg-distance">
            {t(
              "Convoys require a continuous path inside the Bubble. A chart alone cannot supply a relay.",
              "Chaque convoi exige un chemin continu dans la Bulle. Un relevé seul ne ravitaille pas un relais.",
            )}
          </UI.Paragraph>
          <Show when={plan() === "march"}>
            <UI.Paragraph class="rg-warning" data-away={c().orders}>
              <UI.Bold>
                {t("Online attack in ", "En ligne, attaque dans ")}
                {attackIn()} s · {region().pressure}/3.
              </UI.Bold>{" "}
              {t(
                "Every 3 turns the weakest supplied relay loses a wall or rebels if unguarded, even at 0 packs.",
                "Tous les 3 tours, le relais ravitaillé le plus faible perd un mur ou se révolte sans mur, même à 0 colis.",
              )}{" "}
              {absence()} ·{" "}
              {c().orders === "patrol"
                ? t("War continues offline.", "Guerre maintenue hors ligne.")
                : t("War pauses offline and resumes on return.", "Trêve hors ligne, reprise au retour.")}
            </UI.Paragraph>
          </Show>
          <Show when={plan() === "march" && region().founded}>
            <UI.Label class="rg-budget">
              <UI.Inline>
                {t("Offline attack limit", "Limite par absence")}
                <Show when={region().budget > 0}>
                  <UI.Hint>{t("Then stand down", "Puis arrêt de la Marche")}</UI.Hint>
                </Show>
              </UI.Inline>
              <UI.Select
                aria-label={t("Offline attack limit", "Limite d’attaques hors ligne")}
                disabled={settingsLocked()}
                value={region().budget}
                onChange={(e) => p.send({ budget: Number(e.currentTarget.value) })}
              >
                {[1, 3, 10, 0].map((n) => (
                  <UI.Option value={n}>{n || t("Unlimited", "Sans limite")}</UI.Option>
                ))}
              </UI.Select>
            </UI.Label>
            <Show when={region().budget === 0}>
              <UI.Hint class="rg-hint">
                {t(
                  "All relays can defect. The Studio stays safe.",
                  "Tous les relais peuvent se révolter. Le Studio reste protégé.",
                )}
              </UI.Hint>
            </Show>
          </Show>
          <Show when={!region().founded}>
            <UI.Paragraph>{vote()}</UI.Paragraph>
          </Show>
          <Show when={region().founded}>
            <Show when={plan() !== "hold"}>
              <UI.Group class="rg-settings">
                <UI.Label>
                  {t("Live target", "Cible active")}
                  <UI.Select
                    disabled={settingsLocked()}
                    value={region().target ?? ""}
                    onChange={(e) =>
                      p.send({
                        target: e.currentTarget.value === "" ? null : Number(e.currentTarget.value),
                      })
                    }
                  >
                    <UI.Option value="">{t("All routes", "Toutes les routes")}</UI.Option>
                    {REGION_PLACES.slice(1).map((v, i) => (
                      <UI.Option value={i + 1} disabled={region().sites[i + 1].cell == null}>
                        {v.name}
                      </UI.Option>
                    ))}
                  </UI.Select>
                </UI.Label>
                <UI.Label>
                  {t("Reserve", "Réserve")}
                  <UI.Select
                    disabled={settingsLocked()}
                    value={region().reserve}
                    onChange={(e) => p.send({ reserve: Number(e.currentTarget.value) })}
                  >
                    {[0, 4, 12, 24].map((n) => (
                      <UI.Option value={n}>{pack(n)}</UI.Option>
                    ))}
                  </UI.Select>
                </UI.Label>
              </UI.Group>
              <Show when={settingsLocked()}>
                <UI.Hint class="rg-hint rg-locked">
                  {t(
                    "Stand down before changing these settings.",
                    "Suspends les ordres avant de modifier ces réglages.",
                  )}
                </UI.Hint>
              </Show>
              <Show when={unsuitableTarget()}>{(issue) => <UI.Hint class="rg-hint">{issue()}</UI.Hint>}</Show>
            </Show>
            <Show when={!c().automation}>
              <UI.Paragraph>
                {t(
                  "Build a flywheel to automate the routes.",
                  "Construis un volant d’inertie pour automatiser les routes.",
                )}
              </UI.Paragraph>
            </Show>
            <Show when={plan() === "march" && c().memory < 1}>
              <UI.Paragraph>{t("Recover one memory first.", "Rapporte d’abord un souvenir.")}</UI.Paragraph>
            </Show>
            <Show when={plan() !== region().policy}>
              <UI.Button
                type="button"
                class="rg-act"
                classList={{ danger: plan() === "march" }}
                disabled={disabled()}
                onClick={() => p.send({ policy: plan() })}
              >
                {plan() === "march"
                  ? t("Accept the risk and march", "Accepter le risque et marcher")
                  : t("Issue orders", "Donner les ordres")}{" "}
                <UI.Inline>→</UI.Inline>
              </UI.Button>
            </Show>
          </Show>
        </Show>
        <UI.Disclosure class="rg-notes">
          <UI.Summary>{t("How offline orders work", "Ordres hors ligne")}</UI.Summary>
          <UI.Paragraph>{rest()}</UI.Paragraph>
          <UI.Paragraph>
            {t(
              "Only Patrol allows March to attack offline. The limit resets per absence. Online attacks have no cap and can resume immediately on return. A target restricts spending. The reserve protects packs from automatic purchases. Neither prevents an attack.",
              "Seules les Patrouilles autorisent la Marche hors ligne. La limite vaut pour une absence. En ligne, les attaques sont illimitées et peuvent reprendre dès ton retour. La cible limite les achats. La réserve protège les colis des achats automatiques. Ni l’une ni l’autre ne bloque les attaques.",
            )}
          </UI.Paragraph>
        </UI.Disclosure>
      </UI.Disclosure>
      <UI.Disclosure
        class="rg-notes rg-dispatches"
        ref={journal}
        hidden={!log().length}
        onToggle={() => reveal(journal)}
      >
        <UI.Summary>
          {t("Dispatches", "Dépêches")} · {log().length}
        </UI.Summary>
        <UI.Inline class="rg-label">{next()}</UI.Inline>
        <Index each={log()}>
          {(entry) => (
            <UI.Button
              type="button"
              class="rg-entry"
              disabled={region().sites[entry().site].cell == null}
              onClick={() => select(entry().site)}
            >
              <UI.Emphasis>{entry().turn}</UI.Emphasis>
              <UI.Inline>
                {REGION_PLACES[entry().site].name}
                <UI.Hint>{loc(REGION_EVENTS[entry().event])}</UI.Hint>
              </UI.Inline>
            </UI.Button>
          )}
        </Index>
        <UI.Paragraph>
          {t(
            "The modern map locates the villages. Relays, alliances and paths are imagined. The journey to Bresme still takes six hexes.",
            "La carte actuelle situe les communes. Les relais, alliances et trajets sont fictifs. Le chemin de la Bresme compte toujours six cases.",
          )}
        </UI.Paragraph>
      </UI.Disclosure>
      <UI.Link
        class="rg-credit"
        target="_blank"
        rel="noreferrer"
        href="https://www.openstreetmap.org/copyright"
      >
        © OpenStreetMap contributors · ODbL <Arrow />
      </UI.Link>
    </UI.Section>
  )
}
