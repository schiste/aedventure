import { Show } from "solid-js"
import type { SimulationSnapshot, WildFamily } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"

// Keep the map cue independent from the lazy dungeon UI and artwork.
const signs: Record<WildFamily, [string, string]> = {
  burrow: ["Three little stamps travel under the furrow.", "Trois petits coups courent sous le sillon."],
  roots: ["One oak whistles through its roots.", "Un chêne siffle par les racines."],
  pipes: ["A drain cover tips its hat.", "Une bouche d’égout me tire son chapeau."],
  quarry: [
    "A crack in the hillside exhales white dust.",
    "Une faille à flanc de colline souffle de la poussière blanche.",
  ],
  reed: ["The rushes tick in still air.", "Les joncs font tic-tac sans un souffle de vent."],
  cove: ["A wet stair slips into the shore.", "Un escalier mouillé s’enfonce dans la grève."],
  press: ["It smells of cork between the vines.", "Ça sent le bouchon entre les vignes."],
  ferry: ["A bell rope trails from the riverbank.", "Une corde de cloche traîne sur la berge."],
  span: ["A ripple runs under the road.", "Un remous file sous la chaussée."],
  relay: ["Someone swept the verge. From below.", "Quelqu’un a balayé le bas-côté. Par en dessous."],
}
type Props = { game: SimulationSnapshot; fr: boolean; open: () => void }
export function WildernessLink(p: Props) {
  return (
    <Show when={p.game.horizon?.wilderness}>
      {(site) => (
        <Show
          when={site().surveyed}
          fallback={
            <UI.Note>
              {signs[site().family][Number(p.fr)]}{" "}
              {p.fr ? "Enquêter pour suivre la piste." : "Survey to follow the sign."}
            </UI.Note>
          }
        >
          <UI.PlaceLink data-wilderness={site().at} onClick={p.open}>
            <Icon name="depths" size={18} />
            <UI.Inline>
              {p.fr ? "Examiner le passage" : "Inspect the passage"}
              <UI.Hint>{signs[site().family][Number(p.fr)]}</UI.Hint>
            </UI.Inline>
            <Icon name="arrow" size={16} />
          </UI.PlaceLink>
        </Show>
      )}
    </Show>
  )
}
