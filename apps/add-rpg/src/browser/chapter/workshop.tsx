import { Index, Show } from "solid-js"
import type {
  MasteringCommand,
  KitCommand,
  SimulationSnapshot,
  WorkshopOffer,
  WorkshopMachine,
  WorkshopCommand,
  WorkshopDuty,
  WorkshopRoom,
  WorkshopPlan,
  WorkshopQuote,
  StationSpecializationPath,
} from "@aedventure/add-runtime-client"
import { Shelves } from "./equipment"
import * as UI from "./design/elements"
import "./design/workshop.css"

type Pair = [string, string]
const ratings: Pair[] = [
  ["Frontier", "Frontière"],
  ["Depth", "Profondeur"],
  ["Time", "Durée"],
  ["Activity", "Activité"],
  ["Mastering", "Matriçage"],
  ["Fragments", "Fragments"],
  ["Stability", "Stabilité"],
]
const rooms: Record<WorkshopRoom, Pair> = {
  bench: ["Workbench", "Établi"],
  chamber: ["Resonance chamber", "Chambre de résonance"],
  booth: ["Research booth", "Cabine de recherche"],
  console: ["Mixing desk", "Console de mixage"],
  circle: ["Crystal circle", "Cercle du Cristal"],
}
const tasks: Record<WorkshopPlan, [...Pair, ...Pair]> = {
  buildBench: [
    "Build the workbench",
    "Monter l’établi",
    "Make tools and condensers",
    "Outillage et condensateurs",
  ],
  buildConsole: [
    "Rewire the mixing desk",
    "Recâbler la console",
    "Balance the three parts",
    "Équilibrer les trois voix",
  ],
  buildBooth: [
    "Restore the listening booth",
    "Rénover la cabine",
    "Study the bands · Studio sight +1 while powered",
    "Étudier les voix · vue du Studio +1 sous tension",
  ],
  bunks: [
    "Add five bunks",
    "Monter cinq couchettes",
    "Room for five more residents",
    "De la place pour cinq habitants",
  ],
  plumbing: [
    "Repair the cistern",
    "Réparer la citerne",
    "Faster refill · same track as condensers",
    "Remplissage plus rapide · niveau commun aux condensateurs",
  ],
  staging: ["Expedition yard", "Cour de départ", "Field polish +1", "Polissage du champ +1"],
  relay: [
    "Raise a loudspeaker",
    "Monter un haut-parleur",
    "Reduce crew upkeep · shared with routing",
    "Réduit l’entretien · niveau commun au routage",
  ],
  calibrate: [
    "Calibrate the field",
    "Calibrer le champ",
    "Widen the powered Bubble",
    "Élargit la Bulle sous tension",
  ],
  balance: [
    "Balance the signal",
    "Équilibrer le signal",
    "More Harmonics and fewer brownouts",
    "Plus d’Harmoniques et moins de baisses de tension",
  ],
  tools: ["Sharpen tools", "Affûter les outils", "Shorter construction time", "Chantiers plus courts"],
  condenser: [
    "Fit a condenser",
    "Poser un condensateur",
    "Refill the cistern faster",
    "Remplissage plus rapide de la citerne",
  ],
  routing: [
    "Route the Chorus",
    "Router le Chœur",
    "Power more beds at no upkeep",
    "Alimente plus de lits sans surcoût",
  ],
  study: [
    "Study a harmonic",
    "Étudier une harmonique",
    "Reach the next tier with less output",
    "Atteindre le prochain palier avec moins de production",
  ],
  overtone: ["Overtone", "Partiel grave", "+6% Bassline output", "+6 % de production de Basses"],
  carrier: ["Carrier", "Porteuse", "+6% Chorus output", "+6 % de production du Chœur"],
  lattice: ["Lattice", "Treillis", "+6% Harmonics output", "+6 % de production d’Harmoniques"],
  attune: [
    "Field attunement",
    "Accord du champ",
    "Faster expeditions · more salvage every two levels",
    "Expéditions plus courtes · plus de butin tous les deux niveaux",
  ],
}
const supplies: Record<string, Pair> = {
  "resource.stone": ["stone", "pierre"],
  "resource.water": ["L", "L"],
  echo_shards: ["shards", "éclats"],
  signal_scrap: ["signal", "signal"],
  harmonic_residue: ["residue", "résidus"],
}
const modes: Record<StationSpecializationPath, Pair> = {
  balanced: ["Standard", "Équilibre"],
  field: ["Expeditions −12% time", "Expéditions −12 % de temps"],
  conversion: ["Resonance −20% time", "Résonance −20 % de temps"],
  extraction: ["Expedition materials +1", "Matériaux d’expédition +1"],
}
const blocked: Record<NonNullable<WorkshopQuote["limit"]>, Pair> = {
  away: ["Return to the Studio", "Revenir au Studio"],
  busy: ["In use", "Occupé"],
  dark: ["No power", "Hors tension"],
  stock: ["Short of supplies", "Stock insuffisant"],
  done: ["Complete", "Terminé"],
}

export default function Workshop(p: {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: WorkshopCommand) => void
  master: (cmd: MasteringCommand) => void
  kit: (cmd: KitCommand) => void
}) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const label = (pair: Pair) => t(...pair)
  const o = (): WorkshopOffer => p.game.workshop!
  const mats = () => p.game.resonance.materials
  const r = () => p.game.resources
  const f = (v: number, places = 0) => Math.floor(v * 10 ** places) / 10 ** places
  const job = () => o().jobs.find((j) => j.remaining != null && !j.room)
  const running = () => o().jobs.filter((j) => j.remaining != null)
  const active = () =>
    o().duty === "stone"
      ? t("Clearing rubble", "Déblaiement")
      : o().duty === "water"
        ? t("Drawing water", "Puisage")
        : t("At the Crystal", "Au Cristal")
  const eta = (q: WorkshopQuote) =>
    q.limit === "dark" || (!q.room && !o().present)
      ? t("Paused", "En pause")
      : Math.ceil(q.remaining ?? q.time) + " s"
  const short = (q: WorkshopQuote) => t(tasks[q.plan][0], tasks[q.plan][1])
  const stock = (key: string) =>
    key === "resource.stone"
      ? r().stone
      : key === "resource.water"
        ? r().water
        : key === "signal_scrap"
          ? mats().signalScrap
          : key === "echo_shards"
            ? mats().echoShards
            : mats().harmonicResidue
  const price = (q: WorkshopQuote) =>
    q.price
      .map(([key, n]) => (stock(key) < n ? f(stock(key)) + "/" : "") + n + " " + label(supplies[key]))
      .join(" · ")
  const duty = (duty: WorkshopDuty) => p.send({ duty })
  const jobs = (room: WorkshopRoom | null) => (
    <Index each={o().jobs.filter((j) => j.room === room)}>
      {(q) => (
        <UI.Action
          data-plan={q().plan}
          disabled={q().limit != null}
          onClick={() => p.send({ make: q().plan })}
        >
          <UI.Inline>
            <UI.Strong>
              {short(q())}
              {q().level != null ? " · " + q().level : ""}
            </UI.Strong>
            <UI.Hint>{t(tasks[q().plan][2], tasks[q().plan][3])}</UI.Hint>
            <Show when={q().limit !== "done" && q().remaining == null}>
              <UI.Hint>
                {price(q())} · {Math.ceil(q().time)} s
              </UI.Hint>
            </Show>
            <Show when={q().remaining != null || q().limit}>
              <UI.Hint class="shop-limit">
                {q().remaining != null ? eta(q()) : label(blocked[q().limit!])}
              </UI.Hint>
            </Show>
          </UI.Inline>
        </UI.Action>
      )}
    </Index>
  )
  const Machine = (props: { m: WorkshopMachine }) => {
    const m = () => props.m
    const name = () => label(rooms[m().room])
    return (
      <UI.Disclosure class="shop-room" data-room={m().room}>
        <UI.Summary>
          <UI.Strong>{name()}</UI.Strong>
          <UI.Inline>
            {m().powered
              ? m().cost
                ? m().cost + "/s"
                : t("On", "Actif")
              : m().on
                ? t("Power cut", "Délestage")
                : t("Off", "Arrêt")}
          </UI.Inline>
        </UI.Summary>
        <UI.Group class="shop-list">
          <Show when={m().switch}>
            <UI.Button
              disabled={!o().present}
              data-switch={m().room}
              onClick={() => p.send({ power: { room: m().room, on: !m().on } })}
            >
              {m().on ? t("Disconnect", "Débrancher") : t("Connect", "Brancher")} · {m().cost}{" "}
              {t("Chorus/s", "Chœur/s")}
            </UI.Button>
          </Show>
          <Show when={m().on && !m().powered}>
            <UI.Note>
              {t(
                "Short of Chorus. Disconnect another station to resume work.",
                "Le Chœur manque. Débranche un poste pour reprendre le travail.",
              )}
            </UI.Note>
          </Show>
          <Show when={m().room === "bench"}>
            <Shelves game={p.game} fr={p.fr} send={p.kit} />
          </Show>
          {jobs(m().room)}
          <UI.Group class="shop-path">
            <UI.Strong>{t("Specialisation", "Spécialisation")}</UI.Strong>
            <Index each={m().paths}>
              {(path) => (
                <UI.Button
                  data-path={path()}
                  aria-pressed={m().path === path()}
                  disabled={!o().present || path() === m().path}
                  onClick={() => p.send({ path: { room: m().room, path: path() } })}
                >
                  {label(modes[path()])}
                </UI.Button>
              )}
            </Index>
          </UI.Group>
        </UI.Group>
      </UI.Disclosure>
    )
  }
  return (
    <UI.Disclosure class="shop" data-workshop="">
      <UI.Summary>
        <UI.Strong>{t("Workshop", "Atelier")}</UI.Strong>
        <UI.Inline>{!o().present ? t("Away", "En route") : job() ? eta(job()!) : active()}</UI.Inline>
      </UI.Summary>
      <UI.Group class="shop-body">
        <UI.Paragraph>
          {t(
            "The brass plate says ‘staff only’. We took a vote. I’m staff.",
            "La plaque indique « réservé au personnel ». On a voté. Je suis le personnel.",
          )}
        </UI.Paragraph>
        <UI.Strong>
          {f(r().stone)}/{r().stoneCap} {t("stone", "pierre")} · {f(r().water, 1)}/{r().waterCap} L
        </UI.Strong>
        <Index each={running()}>
          {(q) => (
            <UI.Note>
              {short(q())} · {eta(q())}
            </UI.Note>
          )}
        </Index>
        <Show
          when={o().present}
          fallback={
            <UI.Note>
              {t("Return to Studio Echo to issue orders.", "Reviens au Studio Echo pour donner des ordres.")}
            </UI.Note>
          }
        >
          <Show when={!job()}>
            <UI.Group class="shop-duty">
              <UI.Button
                data-duty="stone"
                aria-pressed={o().duty === "stone"}
                disabled={o().duty === "stone"}
                onClick={() => duty("stone")}
              >
                {t("Scavenge", "Déblayer")}
              </UI.Button>
              <UI.Button
                data-duty="water"
                aria-pressed={o().duty === "water"}
                disabled={o().duty === "water" || !o().canDraw}
                onClick={() => duty("water")}
              >
                {t("Draw water", "Puiser")}
              </UI.Button>
              <Show when={o().duty !== "band"}>
                <UI.Button data-duty="band" onClick={() => duty("band")}>
                  {t("Back to the Crystal", "Retour au Cristal")}
                </UI.Button>
              </Show>
            </UI.Group>
            <UI.Hint>
              {t(
                "By hand while online. Construction returns you to your part afterwards.",
                "À la main, en ligne. Après le chantier, tu reprends ta voix.",
              )}
            </UI.Hint>
          </Show>
        </Show>
        <Show when={p.game.tuning}>
          {(q) => (
            <>
              <Index each={q().shells}>
                {(room) => (
                  <UI.Action
                    data-reattune={room()}
                    disabled={!q().open || r().chorus < q().shellPrice}
                    onClick={() => p.master({ restore: room() })}
                  >
                    <UI.Inline>
                      <UI.Strong>
                        {t("Reconnect", "Réaccorder")} · {label(rooms[room()])}
                      </UI.Strong>
                      <UI.Hint>
                        {q().shellPrice}{" "}
                        {t(
                          "Chorus · restore the station at level zero",
                          "Chœur · rétablir le poste au niveau zéro",
                        )}
                      </UI.Hint>
                    </UI.Inline>
                  </UI.Action>
                )}
              </Index>
              <UI.Disclosure class="shop-room" data-room="mastering">
                <UI.Summary>
                  <UI.Strong>{t("Next tuning", "Prochain accord")}</UI.Strong>
                  <UI.Inline>
                    ×{q().current.toFixed(2)} → ×{q().next.toFixed(2)}
                  </UI.Inline>
                </UI.Summary>
                <UI.Group class="shop-list">
                  <UI.Note>
                    {t(
                      "Retuning after Bresme ends this cycle. A short run can lower Resonance. This estimate compares your last two runs.",
                      "Réaccorder après Bresme termine le cycle. Un cycle court peut réduire la Résonance. Cette estimation compare les deux derniers cycles.",
                    )}
                  </UI.Note>
                  <UI.Hint>
                    {t("Peak ring", "Anneau maximal")} {q().peak} · {t("Depth", "Profondeur")} {q().depth} ·{" "}
                    {Math.floor(q().attendance / 60)}/{Math.floor(q().elapsed / 60)}{" "}
                    {t("min active", "min actives")}
                  </UI.Hint>
                  <UI.Hint>
                    {t("Inherited Fair choices", "Choix de la Foire transmis")} · {q().fairTraditions}
                  </UI.Hint>
                  <UI.Group class="shop-weights">
                    <Index each={ratings}>
                      {(name, i) => (
                        <UI.Inline>
                          {label(name())} ×{q().weights[i].toFixed(2)}
                        </UI.Inline>
                      )}
                    </Index>
                  </UI.Group>
                  <UI.Strong>
                    {t("Harmonics", "Harmoniques")} · {f(r().harmonics, 1)}
                  </UI.Strong>
                  <UI.Action
                    data-mastering="master"
                    disabled={!q().open || r().harmonics < q().masterPrice}
                    onClick={() => p.master("master")}
                  >
                    <UI.Inline>
                      <UI.Strong>
                        {t("Cut a master", "Graver une matrice")} · {q().masterPrice}{" "}
                        {t("Harmonics", "Harmoniques")}
                      </UI.Strong>
                      <UI.Hint>
                        {q().investment}{" "}
                        {t(
                          "cut this cycle. Raises the next Resonance.",
                          "ce cycle. Augmente la prochaine Résonance.",
                        )}
                      </UI.Hint>
                    </UI.Inline>
                  </UI.Action>
                  <UI.Strong>
                    {t("Fragments at Studio", "Fragments au Studio")} · {q().fragments}
                  </UI.Strong>
                  <UI.Note>
                    {t(
                      "Bank a descent and bring the fragment home. Keep it for Resonance or polish it into permanent refinement. The bonus can drop until you find more.",
                      "Rapporte un fragment après chaque descente réussie. Garde-le pour la Résonance ou polis-le pour un affinage permanent. Le bonus peut baisser jusqu’à la prochaine trouvaille.",
                    )}
                  </UI.Note>
                  <UI.Action
                    data-mastering="refine"
                    disabled={!q().open || q().fragments < q().refinePrice}
                    onClick={() => p.master("refine")}
                  >
                    <UI.Inline>
                      <UI.Strong>
                        {t("Polish", "Polir")} · {q().refinePrice} fragments
                      </UI.Strong>
                      <UI.Hint>
                        {t("Refinement", "Affinage")} {q().refinement} → {q().refinement + 1}
                      </UI.Hint>
                    </UI.Inline>
                  </UI.Action>
                </UI.Group>
              </UI.Disclosure>
            </>
          )}
        </Show>
        <UI.Disclosure class="shop-room" data-room="build">
          <UI.Summary>
            <UI.Strong>{t("Construction", "Chantiers")}</UI.Strong>
          </UI.Summary>
          <UI.Group class="shop-list">{jobs(null)}</UI.Group>
        </UI.Disclosure>
        <UI.Hint>
          {t("Chorus", "Chœur")} · {f(r().chorus, 1)} · {f(p.game.power.chorusGenerationPerSecond, 2)}/s{" "}
          {t("in", "produit")} · {f(p.game.power.requestedUpkeepPerSecond, 2)}/s {t("needed", "requis")}
        </UI.Hint>
        <UI.Hint>
          {t("From expeditions", "Des expéditions")} · {mats().echoShards} {label(supplies.echo_shards)} ·{" "}
          {mats().signalScrap} {label(supplies.signal_scrap)} · {mats().harmonicResidue}{" "}
          {label(supplies.harmonic_residue)}
        </UI.Hint>
        <Index each={o().rooms}>{(m) => <Machine m={m()} />}</Index>
      </UI.Group>
    </UI.Disclosure>
  )
}
