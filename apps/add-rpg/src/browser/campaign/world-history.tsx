import { personName } from "./person-name"
import { Conditions } from "./conditions"
import { REGION_EVENTS, REGION_PLACES, REGION_POLICIES, type SimulationSnapshot } from "@aedventure/add-runtime-client"
import { Index, Show, createSignal } from "solid-js"
import * as UI from "./design/elements"

type Campaign = NonNullable<SimulationSnapshot["campaign"]>
type Entry = NonNullable<Campaign["world"]>["events"][number]

export function WorldHistory(p: { game: SimulationSnapshot; fr: boolean; receipt?: boolean }) {
  const archive = () => p.game.campaign?.world?.archive ?? []
  const [limit, setLimit] = createSignal(12)
  const events = () => p.game.campaign?.world?.events ?? []
  const tr = (en: string, fr: string) => p.fr ? fr : en
  function explain(outcome: Entry["outcome"]) {
    if (typeof outcome === "string") {
      return {
        survey: tr("Survey completed", "Étude terminée"),
        report: tr("Guide’s report received", "Rapport du guide reçu"),
        challenge: tr("Colony disturbed", "Colonie perturbée"),
        victory: tr("Victory", "Victoire"),
        retreat: tr("Retreat", "Retraite"),
        rescue: tr("Rescue", "Sauvetage"),
        succession: tr("New generation", "Nouvelle génération"),
        patrol: tr("Patrol completed", "Patrouille terminée"),
      }[outcome]
    }
    if ("exchange" in outcome) return tr("Bresme’s roll call reached the Studio", "L’appel de Bresme rejoint le Studio") + " · Cycle " + outcome.exchange
    if ("retuned" in outcome) return tr("Retuned", "Nouvel accord") + " · Cycle " + outcome.retuned
    if ("recording" in outcome) {
      const [reel, side, cycle] = outcome.recording
      return tr("Recording ", "Bande ") + reel + (side ? " B" : " A") + " · Cycle " + cycle
    }
    if ("council" in outcome) {
      const [choice, cycle] = outcome.council
      const choices = { stay: tr("Stay", "Rester"), charter: tr("Charter", "Charte"), seize: tr("Seize", "Prendre le contrôle") }
      return tr("Council", "Conseil") + " · " + choices[choice] + " · Cycle " + cycle
    }
    if ("harvest" in outcome) {
      const { base, terms, result } = outcome.harvest
      const names = {
        specialist: tr("specialist", "spécialiste"),
        terrain: tr("terrain", "terrain"),
        regional: tr("region", "région"),
        report: tr("guide’s report", "rapport du guide"),
        weather: tr("weather", "météo"),
        season: tr("season", "saison"),
        daylight: tr("daylight", "lumière du jour"),
      }
      const parts = terms.map(([source, n]) => `${n > 0 ? "+" : ""}${n} ${names[source]}`)
      return [tr("Harvest", "Récolte"), base, ...parts, "→", result].join(" ")
    }
    if ("rest" in outcome) return tr("Wounds healed", "Blessures soignées") + " · " + outcome.rest
    if ("return" in outcome) return tr("Expedition returned · wounds", "Expédition de retour · blessures") + " " + outcome.return
    if ("hearing" in outcome) return tr("Hearing", "Audience") + " № " + outcome.hearing
    const [action, packs] = outcome.region
    const label = REGION_EVENTS[action]?.[+p.fr] ?? tr("Region", "Région")
    return packs ? label + " · −" + packs + tr(" supplies", " provisions") : label
  }
  function line(e: Entry) {
    const exchange = typeof e.outcome === "object" && "exchange" in e.outcome
    const resident = e.participants.find(a => typeof a === "object" && "resident" in a)
    const siteActor = e.participants.find(a => typeof a === "object" && "settlement" in a)
    const worker = e.participants.find(a => typeof a === "object" && "worker" in a)
    const gear = exchange && e.participants.find(a => typeof a === "object" && "gear" in a)
    const cell = e.participants.find(a => typeof a === "object" && ("cell" in a || "colony" in a))
    const site = cell && typeof cell === "object" && ("cell" in cell ? cell.cell : "colony" in cell ? cell.colony : null)
    return [
      "#" + e.id,
      p.receipt && "+" + Math.floor(e.at - (p.game.campaign?.absence?.start ?? 0)) + tr(" game min", " min de jeu"),
      explain(e.outcome),
      siteActor && typeof siteActor === "object" && "settlement" in siteActor && REGION_PLACES[siteActor.settlement[1]]?.name,
      resident && typeof resident === "object" && "resident" in resident && personName(p.game.campaign!.town, resident.resident, p.fr),
      worker && typeof worker === "object" && "worker" in worker && personName(p.game.campaign!.town,
        [worker.worker[0] + p.game.campaign!.town.notebook.elders.length, worker.worker[1]], p.fr),
      gear && typeof gear === "object" && "gear" in gear && tr("Loan #", "Prêt nº ") + (gear.gear + 1),
      typeof site === "number" && tr("Cell ", "Case ") + site,
      e.cause && tr("from #", "suite au nº ") + e.cause,
    ].filter(Boolean).join(" · ")
  }
  if (p.receipt) {
    const terms = () => p.game.campaign?.absence?.mandate
    // Archived milestones precede the bounded live tail. Only walk back
    // through this absence, even after many years of history.
    const recent = () => {
      const after = terms()?.[2] ?? Infinity
      const rows = events().filter(e => e.id > after).reverse()
      for (let i = archive().length - 1; i >= 0 && archive()[i].id > after; i--) {
        rows.push(archive()[i])
      }
      return rows
    }
    return <Show when={terms()}>{order => <>
      <Show when={p.game.campaign?.decision}>
        <UI.Note>{tr("Regional orders on departure", "Ordres régionaux au départ")} · {REGION_POLICIES[order()[1]].title[+p.fr]}</UI.Note>
      </Show>
      <Show when={recent().length && recent()[0].id - order()[2] > recent().length}>
        <UI.Note>{tr("Older routine entries have faded. Milestones remain.", "Les anciennes notes de routine se sont effacées. Les faits marquants restent.")}</UI.Note>
      </Show>
      <Index each={recent()}>{event =>
        <UI.Paragraph data-return-event={event().id}>{line(event())}</UI.Paragraph>
      }</Index>
    </>}</Show>
  }
  return (
    <>
      <Conditions game={p.game} fr={p.fr} />
      <Show when={events().length}>
        <UI.Disclosure class="note">
          <UI.Summary>{tr("Recent events", "Événements récents")}</UI.Summary>
          <Index each={events().slice().reverse()}>
            {(event) => <UI.Paragraph>{line(event())}</UI.Paragraph>}
          </Index>
        </UI.Disclosure>
      </Show>
      <Show when={archive().length}>
        <UI.Disclosure class="note">
          <UI.Summary>{tr("Earlier milestones", "Événements marquants passés")} · {archive().length}</UI.Summary>
          <Index each={archive().slice(-limit()).reverse()}>
            {(event) => <UI.Paragraph>{line(event())}</UI.Paragraph>}
          </Index>
          <Show when={limit() < archive().length}>
            <UI.TextButton onClick={() => setLimit(n => n + 12)}>{tr("Show older entries", "Voir les entrées précédentes")}</UI.TextButton>
          </Show>
        </UI.Disclosure>
      </Show>
    </>
  )
}
