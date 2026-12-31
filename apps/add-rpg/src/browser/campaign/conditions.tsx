import { Show } from "solid-js"
import type { SimulationSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

const seasons = {
  spring: ["Spring", "Printemps"], summer: ["Summer", "Été"],
  autumn: ["Autumn", "Automne"], winter: ["Winter", "Hiver"],
}
const conditions = {
  clear: ["Clear", "Ciel dégagé"], rain: ["Rain", "Pluie"], downpour: ["Heavy rain", "Forte pluie"],
  fog: ["Fog", "Brouillard"], wind: ["Wind", "Vent"], heat: ["Heat", "Canicule"],
  frost: ["Frost", "Gel"], snow: ["Snow", "Neige"], storm: ["Storm", "Orage"],
}

export function Conditions(p: { game: SimulationSnapshot; fr: boolean }) {
  const local = (pair: string[]) => pair[p.fr ? 1 : 0]
  return (
    <Show when={p.game.horizon?.forecast}>
      {(f) => (
        <UI.Disclosure>
          <UI.Summary>
            {local(seasons[f().season])} · {f().hour} h · {local(conditions[f().weather])}
          </UI.Summary>
          <UI.Hint>
            {p.fr ? "Année" : "Year"} {f().year} · {p.fr ? "Jour" : "Day"} {f().day} ·{" "}
            {f().daylight ? local(["Daylight", "Plein jour"]) : local(["Night", "Nuit"])}
          </UI.Hint>
          <UI.Paragraph>
            {p.fr ? "Prévision locale dans" : "Local forecast in"} {Math.ceil(f().changesIn)} s · {local(conditions[f().next])}
          </UI.Paragraph>
          <UI.Hint>
            {p.fr
              ? "La durée de la récolte est fixée au départ. La qualité dépend du temps à la fin du travail. Le voyage fait aussi avancer les saisons."
              : "Harvest time is fixed at the start. Grade depends on the weather at completion. Travel also advances the seasons."}
          </UI.Hint>
        </UI.Disclosure>
      )}
    </Show>
  )
}
