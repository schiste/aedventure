import { FRONTIER_WORLD } from "@aedventure/add-runtime-client"
import { Conditions } from "./conditions"
import { VenuePins, Soundcheck } from "./venues"
import { Show, Index, For, createEffect, createSignal } from "solid-js"
import {
  BELONGINGS,
  LIVE_ROOMS,
  WAYMARKS,
  FIELD_PUZZLES,
  ROAD_INCIDENTS,
  GROUND_NOTES,
  type FieldWork,
  type KitCommand,
  type HorizonCommand,
  type HorizonStep,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { WildernessLink } from "./depths-wilderness"
import { Dig } from "./remnants"
import { March, Orders, TravelReceipt } from "./itinerary"
import { Cache } from "./skirmish"
import { Investigations } from "./investigations"
import { Icon } from "./glyph"
import { range, indexOf } from "./terrain/atlas-grid"

const verbs = {
  trace: ["Investigating again", "Nouvelle enquête"],
  lift: ["Recovering the find", "Récupération"],
  investigate: ["Investigate", "Enquêter"],
  explore: ["Explore", "Explorer"],
  harvest: ["Gather", "Récolter"],
  rest: ["Rest", "Se reposer"],
} as const
const lessons = [
  [
    "sustain",
    "Sustain",
    "Endurance",
    "Longer protection and quicker rest",
    "Protection prolongée, repos plus rapide",
  ],
  ["tempo", "Tempo", "Tempo", "+8% search speed", "+8 % de vitesse de fouille"],
  ["theory", "Theory", "Théorie", "Clues, +1.5% to bonus output", "Indices, +1,5 % aux bonus"],
] as const
export function ExpeditionPanel(p: {
  marked?: number
  route: number[]
  sketch: number[]
  mark: (goal: number | null) => void
  game: SimulationSnapshot
  title: string
  names: string[]
  area: number
  fr: boolean
  target?: number
  district: boolean
  openDistrict: () => void
  selected: number
  aim: (section: number) => void
  addresses: ReadonlyMap<number, string>
  namesFor: (section: number) => string[]
  loading: boolean
  error: boolean
  retry: () => void
  kit: (cmd: KitCommand) => void
  local: () => void
  back: () => void
  send: (cmd: HorizonCommand) => void
  choose: (i: number) => void
  bearing: (i: number) => string
  move: (step: HorizonStep) => void
  targetName: () => string
  plan: () => void
  depths: () => void
}) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (label: readonly string[]) => label[Number(p.fr)]
  const story = () => p.game.campaign!
  const log = () => story().horizon
  const o = () => p.game.horizon
  const at = () => o()?.at ?? log()?.trail.at(-1) ?? 0
  const record = () => o()!.record
  const step = () => o()?.steps.find((s) => s.to === p.target)
  const item = () => WAYMARKS.get(at())
  const target = () => WAYMARKS.get(p.target!)
  const district = () => o()?.district
  const local = () => district()?.paths[p.selected]
  const found = () => record().finds.includes(p.selected)
  const following = () => p.marked != null && p.route.length > 1
  const charted = () => story().inventory.includes("item.postal_roll")
  const entry = () => story().field.position
  const homeStep = () =>
    log()?.trail.at(-2) ??
    (entry() == null ? undefined : indexOf(p.game.hexes[entry()!].q, p.game.hexes[entry()!].r))
  const duty = () => log()?.task
  const packs = () => log()?.packs ?? 0
  const [unfold, setUnfold] = createSignal<number>()
  createEffect(() => {
    if (unfold() != null && unfold() !== at()) setUnfold(undefined)
  })
  const send = (work: FieldWork) => {
    if (work === "trace" || work === "lift") setUnfold(at())
    p.send({ start: { at: at(), work } })
  }
  const resolved = () => (log()?.encounter === 2 ? 2 : 1)
  const danger = () => item()?.danger === 2 && record().solved
  const puzzle = () => (o()?.puzzle == null ? undefined : FIELD_PUZZLES[o()!.puzzle!])
  const yieldLabel = (work: FieldWork) => {
    if (work === "rest" && !o()?.work.find((j) => j.work === work)?.cost)
      return t("Free · Full protection", "Gratuit · Protection complète")
    if (work === "explore" && o()?.record && p.area === 3 && story().inventory.includes("item.red_deck"))
      return t("+1 pack · +2 notes", "+1 ration · +2 notes")
    if (work === "explore" && p.area === 4 && story().inventory.includes("item.georges_pick"))
      return t("+1 pack · +1 note · +1 scrap", "+1 ration · +1 note · +1 débris")
    if (work === "rest") return t("−1 pack · Full protection", "−1 ration · Protection complète")
    if (work === "investigate" || work === "explore") return t("+1 pack · +1 note", "+1 ration · +1 note")
    return (
      t("Stores left ", "Réserves restantes ") +
      o()?.stock +
      (work === "harvest"
        ? ` · ${t("grade", "qualité")} ${o()?.harvestGrade}/${o()?.harvestCap}`
        : "")
    )
  }
  return (
    <UI.Section class="atlas-card" data-expedition={at()}>
      <Show when={p.error}>
        <UI.TextButton onClick={p.retry}>
          {t("Map unavailable · Retry", "Carte indisponible · Réessayer")}
        </UI.TextButton>
      </Show>
      <Show when={story().depths.run}>
        <UI.Primary onClick={p.depths}>{t("Resume the descent", "Reprendre la descente")}</UI.Primary>
      </Show>
      <Show when={o()}>
        <Show when={p.target != null}>
          <Show
            when={step()}
            fallback={
              <>
                <Show
                  when={target() && p.sketch.length > 1}
                  fallback={
                    <UI.Paragraph>
                      {p.target != null && range(at(), p.target) > 1
                        ? t("At least ", "Au moins ") +
                          3 * range(at(), p.target) +
                          t(
                            " km from here. Follow the old roads, one hex at a time.",
                            " km d’ici. Suis les anciennes routes, case par case.",
                          )
                        : t("There is no way across on foot.", "Impossible de traverser à pied.")}
                    </UI.Paragraph>
                  }
                >
                  <UI.Paragraph>
                    {(p.sketch.length - 1) * 3} km · {p.sketch.length - 1} h ·{" "}
                    {t(
                      "Follow the roads. Set a pin to preview the next step.",
                      "Pose un repère pour voir la prochaine étape par la route.",
                    )}
                  </UI.Paragraph>
                  <UI.Primary data-mark={p.target} onClick={() => p.mark(p.target!)}>
                    <Icon name="pin" />
                    {t("Mark in the atlas", "Marquer sur l’atlas")}
                  </UI.Primary>
                </Show>
                <UI.TextButton onClick={p.back}>
                  {t("Back to my position", "Revenir à ma position")}
                </UI.TextButton>
              </>
            }
          >
            {(quote) => (
              <>
                <Show when={target()?.danger === 1 && story().inventory.includes("item.bane_plate")}>
                  <UI.Note>
                    {t(
                      "The plate trembles. Keep one pack for the crossing.",
                      "La plaque frémit. Garde une ration pour le passage.",
                    )}
                  </UI.Note>
                </Show>
                <UI.Paragraph>
                  {quote().road ? t("Road", "Route") : t("Cross-country", "Hors piste")}
                  {quote().river ? t(" · River crossing", " · Cours d’eau") : ""} ·{" "}
                  {t("On arrival ", "À l’arrivée ")}
                  {quote().allowed
                    ? Math.floor((1 - quote().load) * 100) + " %"
                    : quote().flooded ? t("bridge under water", "passerelle submergée") : t("no protection", "aucune protection")}
                </UI.Paragraph>
                <Show
                  when={quote().allowed}
                  fallback={
                    <UI.Note>
                      {quote().flooded ? t("Wait for the water to fall, repair the bridge or take another road.", "Attends la décrue, répare la passerelle ou prends une autre route.") : t(
                        "The static would take you. Rest or request rescue.",
                        "Les parasites te tueraient. Repose-toi ou appelle les secours.",
                      )}
                    </UI.Note>
                  }
                >
                  <Show
                    when={
                      target()?.danger === 2 &&
                      (story().inventory.includes("item.bane_plate") ||
                        story().inventory.includes("item.postal_roll"))
                    }
                  >
                    <UI.Note>
                      {t(
                        "Guarded site. Escort costs two packs. You can turn aside.",
                        "Site gardé. L’escorte coûte deux rations. Tu peux faire un détour.",
                      )}
                    </UI.Note>
                  </Show>
                  <Show
                    when={quote().limit}
                    fallback={
                      <UI.Primary data-atlas-step={quote().to} onClick={() => p.move(quote())}>
                        <UI.Strong>
                          {t("Walk", "Marcher")} · {p.bearing(quote().to)}
                        </UI.Strong>
                        <UI.Inline>3 km · 1 h</UI.Inline>
                      </UI.Primary>
                    }
                  >
                    <UI.Note>
                      {t(
                        "This uses your only recovery. The next limit is fatal.",
                        "Tu épuiseras ton unique répit. La prochaine limite sera fatale.",
                      )}
                    </UI.Note>
                    <UI.Risk data-atlas-step={quote().to} onClick={() => p.move(quote())}>
                      {t("Risk the crossing", "Tenter le passage")} · 3 km · 1 h
                    </UI.Risk>
                  </Show>
                </Show>
                <UI.TextButton data-atlas-cancel="" onClick={p.back}>
                  {t("Stay here", "Rester ici")}
                </UI.TextButton>
              </>
            )}
          </Show>
        </Show>
        <Show when={log()?.walk}>
          <March game={p.game} fr={p.fr} send={p.send} />
        </Show>
        <Show when={p.target == null && log() && !log()?.walk}>
          <TravelReceipt game={p.game} fr={p.fr} />
          <Conditions game={p.game} fr={p.fr} />
          <Show when={duty()}>
            {(task) => (
              <>
                <UI.Strong role="status">
                  {txt(verbs[task().work])} · {Math.ceil(task().left)} s
                </UI.Strong>
                <UI.Progress
                  aria-label={txt(verbs[task().work])}
                  value={task().total - task().left}
                  max={task().total}
                />
                <UI.TextButton onClick={() => p.send({ abandon: { at: at() } })}>
                  {t("Stop · No reward", "Interrompre · Aucun gain")}
                </UI.TextButton>
              </>
            )}
          </Show>
          <Show when={!duty() && (!p.district || log()?.encounter || at() === FRONTIER_WORLD.sites.approach)}>
            <Cache at={at()} game={p.game} fr={p.fr} send={p.kit} />
          </Show>
          <Show when={!story().equipment?.bout && log()?.encounter}>
            {(challenge) => (
              <>
                <UI.Paragraph>{txt(ROAD_INCIDENTS[challenge()])}</UI.Paragraph>
                <UI.Risk
                  data-atlas-accept=""
                  disabled={packs() < resolved()}
                  onClick={() => p.send({ resolve: { at: at(), face: true } })}
                >
                  {t("Proceed", "Poursuivre")} · −{resolved()}{" "}
                  {resolved() === 1 ? t("pack", "ration") : t("packs", "rations")}
                </UI.Risk>
                <UI.TextButton
                  data-atlas-bypass=""
                  onClick={() => p.send({ resolve: { at: at(), face: false } })}
                >
                  {t("Go around · No search this visit", "Contourner · Pas de fouille cette fois")}
                </UI.TextButton>
              </>
            )}
          </Show>
          <Show when={!duty() && !log()?.encounter}>
            <Show
              when={p.district && district()}
              fallback={
                <>
                  <Show when={following()}>
                    <UI.PlaceLink data-next-road={p.route[1]} onClick={() => p.choose(p.route[1])}>
                      <Icon name="route" />
                      {WAYMARKS.get(p.marked!)?.name ?? LIVE_ROOMS.get(p.marked!)?.name} ·{" "}
                      {(p.route.length - 1) * 3} km · {p.bearing(p.route[1])}
                      <Icon name="arrow" size={16} />
                    </UI.PlaceLink>
                  </Show>
                  <Show when={following() && !story().automation}>
                    <UI.Note>
                      {t(
                        "Fit a flywheel at the Studio to plan up to six crossings.",
                        "Installe le volant au Studio pour programmer jusqu’à six traversées.",
                      )}
                    </UI.Note>
                  </Show>
                  <Show when={following() && story().automation && story().orders !== "patrol"}>
                    <UI.Note>
                      {t(
                        "Offline walking needs Patrol in the flag menu. You choose it for each trip.",
                        "Pour marcher hors ligne, active la patrouille sous le drapeau. Tu décideras à chaque trajet.",
                      )}
                    </UI.Note>
                  </Show>
                  <Show when={following() && story().automation}>
                    <Orders game={p.game} fr={p.fr} send={p.send} route={p.route} />
                  </Show>
                  <Show when={log()?.diverted}>
                    <UI.Paragraph>
                      {t(
                        "I gave them a wide berth. I can try again another day.",
                        "J’ai fait un grand détour. Je reviendrai un autre jour.",
                      )}
                    </UI.Paragraph>
                  </Show>
                  <Show when={!log()?.diverted && !record().solved && p.area >= 0 && !puzzle()}>
                    <UI.Paragraph>{txt(GROUND_NOTES[p.area])}</UI.Paragraph>
                  </Show>
                  <Show when={item() && record().solved}>
                    <UI.Paragraph>{txt(item()!.page)}</UI.Paragraph>
                    <UI.Note>
                      {txt(BELONGINGS[item()!.item].name)} · {txt(BELONGINGS[item()!.item].detail)}
                    </UI.Note>
                  </Show>
                  <WildernessLink game={p.game} fr={p.fr} open={p.depths} />
                  <Show when={danger()}>
                    <UI.Primary data-outer-depths="" onClick={p.depths}>
                      <Icon name="depths" />
                      {at() === 9312
                        ? t("Visit Platform A", "Visiter le quai A")
                        : t("Scout the nest", "Observer le nid")}
                    </UI.Primary>
                  </Show>
                  <Show when={puzzle()}>
                    {(lines) => (
                      <>
                        <UI.Paragraph>{txt(lines()[0])}</UI.Paragraph>
                        <Show when={(log()?.theory ?? 0) > 0 || record().attempts >= 2}>
                          <UI.Note>{txt(lines()[4])}</UI.Note>
                        </Show>
                        <UI.Group class="atlas-answers">
                          <For each={[1, 2, 3]}>
                            {(n) => (
                              <UI.Button
                                data-answer={n - 1}
                                onClick={() => p.send({ answer: { at: at(), choice: n - 1 } })}
                              >
                                {txt(lines()[n])}
                              </UI.Button>
                            )}
                          </For>
                        </UI.Group>
                        <Show when={record().attempts}>
                          <UI.Note role="status">
                            {t("The catch held. Try again.", "Le loquet résiste. Réessaie.")} ·{" "}
                            {record().attempts}
                          </UI.Note>
                        </Show>
                      </>
                    )}
                  </Show>
                  <Show when={o()?.rescue}>
                    {(secs) => (
                      <UI.Risk data-atlas-rescue="" onClick={() => p.send({ rescue: { at: at() } })}>
                        {t("Stretcher to the border", "Brancard vers la frontière")} · {secs() / 60} h · +1{" "}
                        {t("scar", "cicatrice")}
                      </UI.Risk>
                    )}
                  </Show>
                  <Show when={!log()?.diverted && story().recorder}>
                    {(desk) => (
                      <Soundcheck d={desk()} at={at()} surveyed={record().surveyed} fr={p.fr} send={p.send} />
                    )}
                  </Show>
                  <Show when={o()?.find}>
                    <Dig game={p.game} fr={p.fr} send={send} expanded={unfold() === at()} />
                  </Show>
                  <Index each={o()?.work.filter((j) => j.work !== "lift" && j.work !== "trace") ?? []}>
                    {(job) => (
                      <UI.Action
                        data-work={job().work}
                        disabled={packs() < job().cost}
                        onClick={() => send(job().work)}
                      >
                        <UI.Inline>
                          <UI.Strong>{txt(verbs[job().work])}</UI.Strong>
                          <UI.Hint>{yieldLabel(job().work)}</UI.Hint>
                        </UI.Inline>
                        <UI.Inline>{Math.ceil(job().seconds)} s</UI.Inline>
                      </UI.Action>
                    )}
                  </Index>
                  <Show when={district()}>
                    <UI.PlaceLink data-local-survey="" onClick={p.openDistrict}>
                      <Icon name="map" />
                      {t("Walk the district", "Parcourir le quartier")} · 500 m
                    </UI.PlaceLink>
                  </Show>
                </>
              }
            >
              <Show when={p.loading}>
                <UI.Note>{t("Unfolding the plan…", "Je déplie le plan…")}</UI.Note>
              </Show>
              <Show when={!p.loading}>
                <Show when={at() === 11615}>
                  <UI.Note>
                    {t("Low tide · stay on the raised crossing.", "Marée basse · rester sur la passerelle.")}
                  </UI.Note>
                </Show>
                <UI.Paragraph>
                  {p.namesFor(p.selected).join(" · ") || t("Local ground", "Terrain")} ·{" "}
                  {district()?.water[p.selected]} % {t("water", "d’eau")}
                </UI.Paragraph>
                <Show
                  when={p.selected !== district()!.here}
                  fallback={
                    <Show when={district()!.sites.includes(p.selected)}>
                      <UI.Action
                        disabled={found()}
                        data-local-find={p.selected}
                        onClick={() => p.send({ search: { at: at(), section: p.selected } })}
                      >
                        {found()
                          ? t("Recorded", "Lieu recensé")
                          : t("Search · +1 note, +1 pack", "Fouiller · +1 note, +1 ration")}
                      </UI.Action>
                    </Show>
                  }
                >
                  <Show
                    when={local()?.allowed}
                    fallback={
                      <UI.Note>
                        {!local()
                          ? t("No dry path", "Aucun chemin à sec")
                          : t("Protection exhausted", "Protection épuisée")}
                      </UI.Note>
                    }
                  >
                    <UI.Primary data-local-walk={p.selected} onClick={p.local}>
                      {local()!.limit
                        ? t("Spend the only recovery", "Utiliser le seul répit")
                        : t("Walk", "Marcher")}{" "}
                      · {local()!.seconds * 50} m · {local()!.seconds} min
                    </UI.Primary>
                  </Show>
                </Show>
                <UI.Disclosure>
                  <UI.Summary>
                    {t("Known addresses", "Lieux connus")} · {p.addresses.size}
                  </UI.Summary>
                  <UI.Hint>
                    {t("Walk a dry section or follow a clue to find places.",
                       "Marche à pied sec ou suis un indice pour repérer les lieux.")}
                  </UI.Hint>
                  <UI.Group class="local-addresses">
                    <For each={Array.from(p.addresses.keys())}>
                      {(n) => (
                        <UI.Button
                          data-address={n}
                          onClick={(e) => {
                            p.aim(n)
                            e.currentTarget.closest("details")?.removeAttribute("open")
                          }}
                        >
                          {record().finds.includes(n) ? "✓ " : ""}
                          {p.namesFor(n)[0] ?? "#" + (1 + n)}
                          <UI.Hint>{p.addresses.get(n)}</UI.Hint>
                        </UI.Button>
                      )}
                    </For>
                  </UI.Group>
                </UI.Disclosure>
              </Show>
              <UI.TextButton onClick={p.back}>{t("Return to 3 km", "Retour à 3 km")}</UI.TextButton>
            </Show>
          </Show>
          <Show when={!story().equipment?.bout}>
            <UI.Disclosure class="atlas-ledger">
              <UI.Summary>
                {packs()} {packs() === 1 ? t("pack", "ration") : t("packs", "rations")} · {log()!.notes}{" "}
                {log()!.notes === 1 ? "note" : "notes"} · {t("Skills", "Talents")}
              </UI.Summary>
              <UI.Note>
                {t("Next lesson costs", "Prochain cours")} {o()?.levelCost} notes
              </UI.Note>
              <For each={lessons}>
                {(skill) => {
                  const rank = () => log()![skill[0] === "sustain" ? "stamina" : skill[0]]
                  return (
                    <UI.Action
                      data-lesson={skill[0]}
                      disabled={
                        !!duty() || !!log()?.encounter || rank() >= 65535 || log()!.notes < o()!.levelCost
                      }
                      onClick={() => p.send({ train: skill[0] })}
                    >
                      <UI.Inline>
                        {t(skill[1], skill[2])}
                        <UI.Hint>{t(skill[3], skill[4])}</UI.Hint>
                      </UI.Inline>
                      {rank()}
                    </UI.Action>
                  )
                }}
              </For>
            </UI.Disclosure>
          </Show>
          <Show when={!p.district && !duty() && !log()?.encounter}>
            <Investigations game={p.game} fr={p.fr} send={p.send} choose={p.choose} />
            <UI.Disclosure class="atlas-nav">
              <UI.Summary>
                {t("Routes from here", "Routes au départ")} · {o()?.steps.length}
              </UI.Summary>
              <Show when={homeStep() != null}>
                <UI.PlaceLink data-retrace={homeStep()} onClick={() => p.choose(homeStep()!)}>
                  <Icon name="back" />
                  {t("Retrace my steps", "Revenir sur mes pas")} · {log()!.trail.length * 3} km
                </UI.PlaceLink>
              </Show>
              <UI.Group class="atlas-exits">
                <Index each={o()?.steps ?? []}>
                  {(e) => (
                    <UI.Button data-depart={e().to} onClick={() => p.choose(e().to)}>
                      {p.bearing(e().to)} {e().road ? t("Road", "Route") : t("Path", "Piste")}
                    </UI.Button>
                  )}
                </Index>
              </UI.Group>
              <Show when={p.names.length > 0}>
                <UI.Note>{p.names.slice(0, 8).join(" · ")}</UI.Note>
              </Show>
            </UI.Disclosure>
            <Show when={charted()}>
              <Show when={story().recorder}>
                {(desk) => <VenuePins d={desk()} at={at()} fr={p.fr} mark={p.mark} marked={p.marked} />}
              </Show>
              <UI.Disclosure class="atlas-index">
                <UI.Summary>
                  {t("Places in the atlas", "Lieux de l’atlas")} · {WAYMARKS.size}
                </UI.Summary>
                <Show when={p.marked != null}>
                  <UI.TextButton onClick={() => p.mark(null)}>
                    {t("Remove the pin", "Retirer le repère")}
                  </UI.TextButton>
                </Show>
                <For
                  each={[...WAYMARKS.values()]
                    .filter((v) => v.cell !== at())
                    .sort((a, b) => range(a.cell, at()) - range(b.cell, at()))}
                >
                  {(v) => (
                    <UI.PlaceLink data-mark-site={v.cell} onClick={() => p.choose(v.cell)}>
                      <Icon
                        name={
                          log()?.records.some((r) => r.cell === v.cell && r.solved)
                            ? "save"
                            : v.danger === 2
                              ? "depths"
                              : "map"
                        }
                        size={17}
                      />
                      {v.name} · ≥{range(at(), v.cell) * 3} km
                    </UI.PlaceLink>
                  )}
                </For>
              </UI.Disclosure>
              <UI.PlaceLink data-post-chart="" onClick={p.plan}>
                <Icon name="map" />
                {t("Post road atlas", "Atlas des postes")}
              </UI.PlaceLink>
            </Show>
          </Show>
        </Show>
      </Show>
      <Show when={p.target == null}>
        <UI.Link class="source" href="/app/expedition/sources.txt" target="_blank" rel="noreferrer">
          © OpenStreetMap · IGN · Wikidata
        </UI.Link>
      </Show>
    </UI.Section>
  )
}
