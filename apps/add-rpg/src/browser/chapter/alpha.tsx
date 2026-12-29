import { For, Show } from "solid-js"
import type { FieldRecorder, RecorderCommand } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"

// The two chronologies overlap. The journal and the later account do not
// support the same claims. See lore/data/claims.json and events.json.
const leaves = [
  [
    [
      "14 October 2034. The Silence. On another slip, same day, the order to evacuate. A date stamp is a very poor clock.",
      "14 octobre 2034. Le Silence. Sur un autre feuillet, le même jour, l’ordre d’évacuer. Un tampon dateur fait une bien mauvaise horloge.",
    ],
    ["File both under Day Zero", "Classer les deux au Jour zéro"],
    ["The evacuation caused the Silence", "L’évacuation a provoqué le Silence"],
    [
      "Two events on one date tell me nothing about the cause.",
      "Deux événements à la même date ne me disent rien de la cause.",
    ],
  ],
  [
    [
      "Ardèche. Families moving from half past five. First arrivals at half past six. Marc reached the caves that evening. Henri describes the drums kept going.",
      "Ardèche. Des familles en route dès cinq heures et demie. Premières arrivées à six heures et demie. Marc atteint les grottes le soir. Henri raconte les tambours qui continuent.",
    ],
    ["Keep only the earliest hour", "Ne garder que la première heure"],
    ["Keep departures and arrivals separate", "Distinguer départs et arrivées"],
    [
      "I can set out at five and arrive at six. Especially with this bag.",
      "Je peux partir à cinq heures et arriver à six. Surtout avec ce sac.",
    ],
  ],
  [
    [
      "Mponeng Deep. The chronicle places people underground when the order came. I can’t find a first sound test in the account.",
      "Mponeng Deep. La chronique situe des gens sous terre au moment de l’ordre. Je ne trouve aucune trace d’un premier essai sonore.",
    ],
    ["Copy Henri’s drums into both accounts", "Reporter les tambours d’Henri sur les deux fiches"],
    ["Leave the first test blank", "Laisser le premier essai en blanc"],
    [
      "Henri’s page belongs to Ardèche. The blank belongs to Mponeng.",
      "La page d’Henri vient d’Ardèche. Le blanc appartient à Mponeng.",
    ],
  ],
] as const

export function Alpha(p: { d: FieldRecorder; fr: boolean; send: (cmd: RecorderCommand) => void }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const story = () => leaves[p.d.alpha]
  const canCompare = () =>
    p.d.records.length >= 3 && p.d.records.some((r) => r.covered) && p.d.records.some((r) => !r.covered)
  return (
    <Show when={p.d.records.length}>
      <UI.Disclosure class="skill-page" data-alpha="">
        <UI.Summary>
          <Icon name="story" />
          {t("Activation Protocol Alpha", "Protocole d’activation Alpha")} · {p.d.alpha}/3
        </UI.Summary>
        <Show
          when={canCompare()}
          fallback={
            <UI.Note>
              {t(
                "Compare three takes at the Studio. Include one inside the Bubble and one beyond it.",
                "Rapproche trois prises au Studio, dont une dans la Bulle et une au-delà.",
              )}
            </UI.Note>
          }
        >
          <For each={leaves.slice(0, p.d.alpha)}>
            {(leaf) => <UI.Story>{leaf[0][Number(p.fr)]}</UI.Story>}
          </For>
          <Show
            when={story()}
            fallback={
              <UI.Note role="status">
                {t(
                  "Three slips filed · +3 notes. The reports mention continuous sound. Neither page tells us how loud it had to be.",
                  "Trois fiches classées · +3 notes. Les récits évoquent le son continu. Aucune page ne précise le volume nécessaire.",
                )}
              </UI.Note>
            }
          >
            {(leaf) => (
              <>
                <UI.Story>{leaf()[0][Number(p.fr)]}</UI.Story>
                <Show
                  when={p.d.ready}
                  fallback={
                    <UI.Note>
                      {t(
                        "Return to the Studio to file these pages.",
                        "Reviens au Studio pour classer ces fiches.",
                      )}
                    </UI.Note>
                  }
                >
                  <For each={[0, 1]}>
                    {(answer) => (
                      <UI.Button
                        data-alpha-pick={answer}
                        onClick={() => p.send({ compare: { leaf: p.d.alpha, answer } })}
                      >
                        {leaf()[answer + 1][Number(p.fr)]}
                      </UI.Button>
                    )}
                  </For>
                  <Show when={p.d.correction}>
                    <UI.Note role="status">{leaf()[3][Number(p.fr)]}</UI.Note>
                  </Show>
                </Show>
              </>
            )}
          </Show>
        </Show>
      </UI.Disclosure>
    </Show>
  )
}
