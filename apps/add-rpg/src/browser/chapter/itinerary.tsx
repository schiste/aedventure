import { Show } from "solid-js"
import type { HorizonCommand, SimulationSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"

type Base = { game: SimulationSnapshot; fr: boolean }
type MapOrders = Base & { send: (command: HorizonCommand) => void }

export function Orders(p: MapOrders & { route: number[] }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const chart = () => p.game.horizon!
  const propose = () => {
    const path = p.route.slice(1, 7)
    const length = path.length
    while (path.length < 6) path.push(0)
    p.send({ itinerary: { preview: { at: chart().at, path, length } } })
  }
  return (
    <Show
      when={chart().canMarch}
      fallback={
        <UI.Note>
          {t(
            "Rest before setting an order. Keep an hour of protection in reserve.",
            "Repose-toi avant de programmer la marche. Garde une heure de protection en réserve.",
          )}
        </UI.Note>
      }
    >
      <UI.Button data-review-walk="" onClick={propose}>
        <Icon name="route" />
        {t("Plan a walk", "Préparer la marche")} · ≤ {Math.min(6, p.route.length - 1) * 3} km
      </UI.Button>
    </Show>
  )
}

const interludes = {
  spokes: [
    "A postwoman holds up a bicycle wheel. The spokes play the jingle of a supermarket that closed three centuries ago. She trades directions for lunch.",
    "Une factrice fait tourner une roue de vélo. Les rayons jouent la pub d’un supermarché fermé depuis trois siècles. Elle troque ses indications contre un déjeuner.",
  ],
  sack: [
    "A tin lunchbox swings on the gate. Inside, a ration and a note. « Eat before the end of civilisation. » I check my watch.",
    "Une gamelle pend au portail. Une ration et un mot. « À consommer avant la fin de la civilisation. » Je regarde ma montre.",
  ],
  wind: [
    "A gust turns the road sign. For twelve glorious seconds Paris is in the Atlantic. I turn it back.",
    "Une rafale retourne le panneau. Douze secondes de bonheur, Paris est dans l’Atlantique. Je le remets droit.",
  ],
}

export function March(p: MapOrders) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const c = () => p.game.chapter!
  const walk = () => c().horizon!.walk!
  const at = () => p.game.horizon!.at
  const count = () => walk().path.length
  const go = (night: boolean) => p.send({ itinerary: { go: { at: at(), night } } })
  const resume = (help: boolean) => p.send({ itinerary: { answer: { at: at(), help } } })
  const stop = () => p.send({ itinerary: "halt" })
  return (
    <UI.Group class="march" data-march={walk().pause ?? (walk().active ? "active" : "preview")}>
      <Show
        when={walk().active}
        fallback={
          <>
            <UI.Strong>
              {t("First stretch", "Prochaine étape")} · {count() * 3} km · {count()} h
            </UI.Strong>
            <UI.Paragraph>
              {t("On the road", "Sur la route")} · {walk().roads}/{count()} {t("crossings", "traversées")}
            </UI.Paragraph>
            <UI.Note>
              {t("Protection at arrival", "Protection à l’arrivée")} · {Math.floor((1 - walk().load) * 100)} %
            </UI.Note>
            <UI.Paragraph>
              {t(
                "I’ll stop at any encounter and keep an hour of protection to spare.",
                "Je m’arrêterai à chaque rencontre et garderai une heure de protection en réserve.",
              )}
            </UI.Paragraph>
            <UI.Primary data-start-walk="day" onClick={() => go(false)}>
              {t("Walk while the game is open", "Marcher tant que le jeu est ouvert")}
            </UI.Primary>
            <Show when={c().orders === "patrol"}>
              <UI.Button data-start-walk="night" onClick={() => go(true)}>
                {t("Walk even while away", "Continuer même hors ligne")}
              </UI.Button>
            </Show>
            <UI.TextButton data-cancel-order="" onClick={stop}>
              {t("Stay here", "Rester ici")}
            </UI.TextButton>
          </>
        }
      >
        <UI.Strong role="status">
          {t("Crossing", "Traversée")} {walk().index + 1}/{count()} · {walk().second ? t("1.5", "1,5") : 3} km
        </UI.Strong>
        <Show when={walk().pause}>
          {(event) => (
            <>
              <UI.Paragraph>{interludes[event()][Number(p.fr)]}</UI.Paragraph>
              <Show when={event() === "spokes"}>
                <UI.Primary data-road-aid="" disabled={!c().horizon?.packs} onClick={() => resume(true)}>
                  {t("Share · −1 pack, +2 notes", "Partager · −1 ration, +2 notes")}
                </UI.Primary>
              </Show>
              <Show when={event() === "sack"}>
                <UI.Primary data-road-aid="" onClick={() => resume(true)}>
                  {t("Take the ration · +1 pack", "Prendre la ration · +1")}
                </UI.Primary>
              </Show>
              <UI.Button data-road-pass="" onClick={() => resume(false)}>
                {t("Carry on · 30 min", "Poursuivre · 30 min")}
              </UI.Button>
            </>
          )}
        </Show>
        <Show
          when={!walk().halt}
          fallback={<UI.Note>{t("Stopping at the next hex.", "Arrêt à la prochaine case.")}</UI.Note>}
        >
          <UI.TextButton data-halt-order="" onClick={stop}>
            {t("Stop at the next hex", "Arrêt à la prochaine case")}
          </UI.TextButton>
        </Show>
      </Show>
    </UI.Group>
  )
}

const reasons = {
  waymark: ["Stretch completed", "Étape accomplie"],
  cancelled: ["Walk stopped", "Marche interrompue"],
  protection: ["Protection held in reserve", "Réserve de protection atteinte"],
  encounter: ["Encounter", "Rencontre"],
  gate: ["Blocked", "Passage bloqué"],
}
export function TravelReceipt(p: Base) {
  return (
    <Show when={p.game.chapter?.horizon?.receipt}>
      {(r) => (
        <UI.Note role="status" data-walk-receipt={r().reason}>
          {reasons[r().reason][Number(p.fr)]} · {r().count * 3} km
          {r().away > 0 ? " · " + r().away * 3 + (p.fr ? " km hors ligne" : " km offline") : null}
        </UI.Note>
      )}
    </Show>
  )
}
