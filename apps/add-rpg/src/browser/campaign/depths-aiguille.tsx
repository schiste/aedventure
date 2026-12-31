import { For, Match, Show, Switch, createSignal } from "solid-js"
import { AIGUILLE as text, type DepthsCommand, type SimulationSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { DepthsMark } from "./depths-art"

// The enlarged eye and hanging thread are the clue. The words supply the same
// evidence with the illustration hidden.
function Comparison() {
  return (
    <UI.Drawing viewBox="0 0 202 64" width={202} height={64} aria-hidden="true">
      <UI.Path d="M6 4 131 7 129 59 3 55 5 41 2 19Z" fill="var(--tone-wheat)" stroke="var(--tone-clay)" />
      <UI.Path
        d="M11 10 123 12 121 54 9 50Z M47 11 46 50M81 12 80 51"
        fill="none"
        stroke="var(--tone-clay)"
        stroke-dasharray="3 3"
      />
      <UI.Path
        d="M21 25 27 16 31 26 39 15M53 29 60 18 67 30 74 19M89 25 94 18 100 26 106 18"
        fill="none"
        stroke="var(--tone-clay)"
        stroke-width="2"
      />
      <UI.Circle cx="163" cy="33" r="29" fill="var(--tone-deep)" stroke="var(--tone-wheat)" />
      <For each={[16, 19, 23, 26]}>
        {(r) => <UI.Circle cx="163" cy="33" r={r} fill="none" stroke="var(--tone-clay)" />}
      </For>
      <UI.Circle cx="163" cy="33" r="11" fill="var(--tone-wheat)" />
      <UI.Circle cx="163" cy="33" r="2" fill="var(--tone-deep)" />
      <UI.Path
        d="m178 13 9 5-6 12-6 2-3-7Z M176 31l-4 9-1-11Z"
        fill="var(--tone-wheat)"
        stroke="var(--tone-deep)"
      />
      <UI.Path
        d="M26 44C14 47 15 35 26 37L119 33Z"
        fill="var(--tone-ivory)"
        stroke="var(--tone-deep)"
        stroke-width="1.5"
      />
      <UI.Path d="M22 41 32 40" fill="none" stroke="var(--tone-deep)" stroke-width="2" />
      <UI.Path
        d="M44 60C5 55 36 21 24 28Q18 32 26 41C33 50 54 48 52 57"
        fill="none"
        stroke="var(--tone-salmon)"
        stroke-width="2"
      />
    </UI.Drawing>
  )
}

type Props = {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: DepthsCommand) => void
}

export function Aiguille(p: Props) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (pair: readonly [string, string]) => pair[Number(p.fr)]
  const d = () => p.game.campaign!.depths
  const stage = () => d().aiguille
  const missing = () => text.evidence.filter(([key]) => !p.game.campaign!.inventory.includes(key))
  const complete = () => stage() === "delivered" || stage() === "lesson"
  const [confirm, ask] = createSignal(false)
  const status = () =>
    complete()
      ? t("Signed", "Signé")
      : stage() === "promised"
        ? t("Pending", "En cours")
        : 3 - missing().length + "/3"

  return (
    <Show when={missing().length < 3 || !!stage()}>
      <UI.Disclosure
        class="depths-archive depths-needle"
        data-aiguille={stage() ?? "unread"}
        onToggle={() => ask(false)}
      >
        <UI.Summary>
          <DepthsMark name="needle" size={22} />
          {txt(text.title)} · {status()}
        </UI.Summary>
        <UI.Group aria-live="polite">
          <Switch>
            <Match when={complete()}>
              <UI.Paragraph>{txt(stage() === "lesson" ? text.lesson : text.delivered)}</UI.Paragraph>
              <UI.Strong>{txt(stage() === "lesson" ? text.protection : text.bonus)}</UI.Strong>
            </Match>
            <Match when={missing().length > 0 || d().clears < 3}>
              <UI.Paragraph>
                {missing().length
                  ? t(
                      "Bring the missing evidence to the Studio.",
                      "Rapporte les indices manquants au Studio.",
                    )
                  : t("All three clues found.", "Les trois indices sont réunis.")}
              </UI.Paragraph>
              <For each={missing()}>{(row) => <UI.Strong>{txt(row[1])}</UI.Strong>}</For>
              <Show when={d().clears < 3}>
                <UI.Paragraph>
                  {t("Clear 3 floors to open Salle Piaf.", "Termine 3 niveaux pour ouvrir la salle Piaf.")}
                </UI.Paragraph>
              </Show>
            </Match>
            <Match when={stage() === "promised"}>
              <UI.Paragraph>{txt(text.promised)}</UI.Paragraph>
              <UI.Strong>{txt(text.bonus)}</UI.Strong>
              <Show
                when={p.game.career?.stationed}
                fallback={
                  <UI.Paragraph>
                    {t("Cancel at the Studio before delivery.", "Annulation au Studio avant la livraison.")}
                  </UI.Paragraph>
                }
              >
                <UI.Button
                  class="depths-btn"
                  data-needle="cancel"
                  onClick={() => p.send({ aiguille: "cancel" })}
                >
                  {t("Withdraw my promise", "Reprendre ma parole")}
                </UI.Button>
              </Show>
            </Match>
            <Match when={!p.game.career?.stationed}>
              <UI.Paragraph>
                {t(
                  "Return to the Studio and finish the current work to compare these objects.",
                  "Reviens au Studio et termine le travail en cours pour comparer ces objets.",
                )}
              </UI.Paragraph>
            </Match>
            <Match when={stage() === "checked"}>
              <UI.Paragraph>{txt(text.checked)}</UI.Paragraph>
              <UI.Strong>{txt(text.protection)}</UI.Strong>
              <Show
                when={confirm()}
                fallback={
                  <UI.Button class="depths-btn" data-needle="preview" onClick={() => ask(true)}>
                    {t("Teach with a cardboard copy", "Enseigner sur une maquette")}
                  </UI.Button>
                }
              >
                <UI.Paragraph>
                  {t(
                    "Permanent, even after retuning. This closes the special promise. Ordinary bounties remain.",
                    "Définitif, même après réaccordage. La promesse sera fermée. La prime habituelle reste disponible.",
                  )}
                </UI.Paragraph>
                <UI.Button
                  class="depths-btn is-primary"
                  data-needle="teach"
                  onClick={() => p.send({ aiguille: "teach" })}
                >
                  {t("Confirm the lesson", "Confirmer la leçon")}
                </UI.Button>
                <UI.Button class="depths-btn" data-needle="back" onClick={() => ask(false)}>
                  {t("Back", "Retour")}
                </UI.Button>
              </Show>
              <Show when={!confirm()}>
                <UI.Paragraph>{txt(text.pledge)}</UI.Paragraph>
                <UI.Button
                  class="depths-btn"
                  data-needle="promise"
                  onClick={() => p.send({ aiguille: "promise" })}
                >
                  {t("Promise a spare · cancel at Studio", "Promettre une pointe · annulable au Studio")}
                </UI.Button>
              </Show>
            </Match>
            <Match when={!stage() || stage() === "mistake"}>
              <Comparison />
              <UI.Paragraph>{txt(text.story)}</UI.Paragraph>
              <Show when={stage() !== "mistake"} fallback={<UI.Paragraph>{txt(text.mistake)}</UI.Paragraph>}>
                <UI.Button
                  class="depths-btn"
                  data-needle="claim"
                  onClick={() => p.send({ aiguille: "claim" })}
                >
                  {t("Claim the reward for the sample", "Réclamer la prime pour l’échantillon")}
                </UI.Button>
              </Show>
              <UI.Button class="depths-btn" data-needle="check" onClick={() => p.send({ aiguille: "check" })}>
                {t("Set it aside for sewing", "Garder l’aiguille pour la couture")}
              </UI.Button>
            </Match>
          </Switch>
        </UI.Group>
      </UI.Disclosure>
    </Show>
  )
}
