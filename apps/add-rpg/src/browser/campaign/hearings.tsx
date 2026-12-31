import { createSignal, For, Show } from "solid-js"
import { HEARINGS, type HearingChoice, type SimulationSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

export function HearingsPanel(p: {
  game: SimulationSnapshot
  fr: boolean
  send: (choice: HearingChoice) => void
}) {
  const campaign = () => p.game.campaign!
  const book = () => campaign().hearings!
  const lang = () => Number(p.fr)
  const t = (en: string, fr: string) => p.fr ? fr : en
  const [selected, select] = createSignal<number>()
  const receipt = (id: number) => book().receipts.find(r => r.choice.case === id)
  const current = () => selected() ?? book().available[0]?.case ?? book().receipts.at(-1)?.choice.case ?? 0
  const row = () => HEARINGS[current()]
  const offer = () => book().available.find(o => o.case === current())
  const earlier = () => {
    const parent = row().parent
    return parent === null ? undefined : receipt(parent)
  }
  return (
    <UI.Disclosure class="tw-visitors" data-hearings="">
      <UI.Summary>
        {t("Studio hearings", "Audiences du Studio")} · {book().available.length}
      </UI.Summary>
      <UI.Hint>{t("Choose a testimony. Closing this book commits nothing. Related letters arrive after a shift.",
        "Choisis un récit. Fermer le livre ne t’engage à rien. Les réponses arrivent après un quart.")}</UI.Hint>
      <UI.Group class="tw-testimony">
        <For each={book().available}>{o =>
          <UI.Button aria-pressed={current() === o.case} onClick={() => select(o.case)}>
            {HEARINGS[o.case].title[lang()]}
          </UI.Button>}
        </For>
        <Show when={row()}>
          <UI.Heading>{row().title[lang()]}</UI.Heading>
          <Show when={earlier()}>{r =>
            <UI.Hint>{HEARINGS[r().choice.case].aftermath[Number(r().choice.second)][lang()]}</UI.Hint>}
          </Show>
          <UI.Story>{row().scene[lang()]}</UI.Story>
          <Show when={receipt(current())}>{r =>
            <UI.Group role="status">
              <UI.Strong>{row().choices[Number(r().choice.second)][lang()]} · {t("Cycle", "Cycle")} {r().choice.cycle}</UI.Strong>
              <UI.Story>{row().aftermath[Number(r().choice.second)][lang()]}</UI.Story>
            </UI.Group>}
          </Show>
          <Show when={offer()}>{o =>
            <Show when={book().ready} fallback={<UI.Note>{t("Return to the Studio with free hands.", "Reviens au Studio les mains libres.")}</UI.Note>}>
              <UI.Hint>{t("Packs at home", "Colis au Studio")} · {campaign().town.supplies}</UI.Hint>
              <Show when={o().cost < row().supplies}>
                <UI.Hint>{t("The last delegation lent its cart. Save one pack.", "La dernière délégation a prêté sa charrette. Un colis économisé.")}</UI.Hint>
              </Show>
              <Show when={row().id === "mandate"}>
                <UI.Note>{t("Sharing reduces allied trade and envoy costs by one pack across cycles.", "Partager économise un colis par échange allié ou mission diplomatique, même après un Accord.")}</UI.Note>
              </Show>
              <For each={[false,true]}>{second =>
                <UI.Button data-hearing-answer={Number(second)} disabled={!second && campaign().town.supplies < o().cost}
                  onClick={() => {
                    select(o().case)
                    p.send({case:o().case,second,cycle:campaign().cycle})
                  }}>
                  <UI.Strong>{row().choices[Number(second)][lang()]}</UI.Strong>
                  <UI.Hint>{second ? t("Free · +1 town note (max 240)", "Gratuit · +1 note du village (max. 240)")
                    : t(`−${o().cost} packs · +2 trust (max 100)`, `−${o().cost} colis · +2 confiance (max. 100)`)}</UI.Hint>
                </UI.Button>}
              </For>
            </Show>}
          </Show>
        </Show>
      </UI.Group>
      <UI.Disclosure>
        <UI.Summary>{t("Signed accounts", "Récits signés")} · {book().receipts.length}</UI.Summary>
        <For each={book().receipts}>{r =>
          <UI.Button onClick={() => select(r.choice.case)}>{HEARINGS[r.choice.case]?.title[lang()]} · {r.choice.cycle}</UI.Button>}
        </For>
      </UI.Disclosure>
      <UI.Disclosure>
        <UI.Summary>{t("Leads", "Pistes")}</UI.Summary>
        <For each={HEARINGS}>{(story,i) =>
          <Show when={!receipt(i()) && !book().available.some(o=>o.case===i()) && (story.parent === null || receipt(story.parent))}>
            <UI.Note>{story.lead[lang()]}</UI.Note>
          </Show>}
        </For>
      </UI.Disclosure>
    </UI.Disclosure>
  )
}
