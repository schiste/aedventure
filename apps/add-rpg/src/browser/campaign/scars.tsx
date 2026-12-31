import { For, Show, createSignal } from "solid-js"
import {
  ECHO_SCARS,
  type CampaignAction,
  type EchoScar,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import "./design/scars.css"

type Props = { game: SimulationSnapshot; fr: boolean; send: (action: CampaignAction) => void }
const names = Object.keys(ECHO_SCARS) as EchoScar[]

// The coloured section is the current protection budget. The unfaded
// numbers remain available without sound or animation.
function EchoMonitor(p: Props) {
  const ratio = () => Math.min(1, Math.max(0, 1 - p.game.heroSurvival.viralLoadRatio))
  const duration = () => Math.floor(ratio() * (p.game.career?.endurance ?? 0))
  const pulse = "M0 16" + "h9l3 -4 3 6 4 -14 5 24 4 -14 3 2h9".repeat(6)
  return (
    <UI.Group class="echo-monitor" data-monitor="">
      <UI.Drawing
        viewBox="0 0 240 32"
        aria-hidden="true"
        fill="none"
        stroke-width="1.8"
        stroke-linejoin="round"
      >
        <UI.Definitions>
          <UI.Clip id="scar-trace">
            <UI.Rect x="0" y="0" width={240 * ratio()} height="32" />
          </UI.Clip>
        </UI.Definitions>
        <UI.Path d={pulse} opacity="0.35" stroke="currentColor" />
        <UI.Path d={pulse} stroke="currentColor" clip-path="url(#scar-trace)" />
      </UI.Drawing>
      <UI.Inline>
        {p.fr ? "À découvert" : "In open air"} · {Math.floor(duration() / 60)} h {duration() % 60} min
        {" · "}
        {(ratio() * 100).toLocaleString(p.fr ? "fr" : "en", { maximumFractionDigits: 1 })} %
      </UI.Inline>
    </UI.Group>
  )
}

export function ScarSheet(p: Props) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (pair: readonly string[]) => pair[Number(p.fr)]
  const story = () => p.game.campaign!
  const book = () => story().scars!
  const count = (kind: EchoScar) => book()?.stacks[kind] ?? 0
  const active = () => names.filter((id) => count(id) > 0)
  const ready = () =>
    p.game.heroMap.q === 0 &&
    p.game.heroMap.r === 3 &&
    p.game.roster.totalCrew > 0 &&
    p.game.horizon?.outside === false &&
    !story().horizon?.task &&
    !story().horizon?.encounter &&
    !story().equipment?.bout &&
    !p.game.activeCombat
  const supplies = () => story().town.supplies
  const notes = () => story().horizon?.notes ?? 0
  const [picked, pick] = createSignal<{ kind: EchoScar; mode: "select" | "treat" }>()
  const [open, unfold] = createSignal(false)
  const decision = (kind: EchoScar, mode: "select" | "treat") => {
    const row = ECHO_SCARS[kind]
    const take = mode === "select"
    const study = () => picked()?.kind === kind && picked()?.mode === mode
    const confirm = () => {
      if (!study() || !ready()) return
      pick(undefined)
      p.send({
        scar: take ? { select: { kind, turn: book().turn } } : { treat: { kind, stacks: count(kind) } },
      })
    }
    return (
      <UI.Group class="scar-choice">
        <UI.Button
          data-scar={kind}
          aria-expanded={study()}
          onClick={() => pick(study() ? undefined : { kind, mode })}
        >
          <UI.Inline>
            <UI.Strong>
              {txt(row.name)} <Show when={count(kind)}>×{count(kind)}</Show>
            </UI.Strong>
            <UI.Hint class="scar-benefit">{txt(row.benefit)}</UI.Hint>
            <UI.Hint class="scar-loss">{txt(row.cost)}</UI.Hint>
          </UI.Inline>
        </UI.Button>
        <Show when={study()}>
          <UI.Paragraph>{txt(row.note)}</UI.Paragraph>
          <Show when={count(kind) >= 4}>
            <UI.Note>
              {t(
                "Only the first four marks of this kind change my abilities.",
                "Seules les quatre premières marques de ce type modifient mes capacités.",
              )}
            </UI.Note>
          </Show>
          <Show
            when={take}
            fallback={
              <Show
                when={book().doses > 0}
                fallback={
                  <UI.Note>
                    {t(
                      "Prepare a dose above to treat this mark.",
                      "Prépare une dose plus haut pour soigner cette marque.",
                    )}
                  </UI.Note>
                }
              >
                <UI.Button class="scar-apply" data-treat={kind} disabled={!ready()} onClick={confirm}>
                  {t("Use one dose", "Utiliser une dose")} · {count(kind)} → {count(kind) - 1}
                </UI.Button>
              </Show>
            }
          >
            <UI.Button class="scar-apply" data-adapt={kind} disabled={!ready()} onClick={confirm}>
              {t("Accept both effects", "Accepter les deux effets")} · {count(kind)} → {count(kind) + 1}
            </UI.Button>
          </Show>
          <UI.Button data-scar-cancel="" onClick={() => pick(undefined)}>
            {t("Decide later", "Décider plus tard")}
          </UI.Button>
        </Show>
      </UI.Group>
    )
  }
  return (
    <Show when={book() && (book().pending > 0 || active().length > 0)}>
      <Show when={book().muffled}>
        <EchoMonitor {...p} />
      </Show>
      <UI.Disclosure
        class="skill-page scar-journal"
        data-scars=""
        onToggle={(e) => {
          unfold(e.currentTarget.open)
          pick(undefined)
        }}
      >
        <UI.Summary>
          {t("Echo Scars", "Cicatrices d’écho")} ·{" "}
          {book().pending > 0 ? book().pending + t(" to choose", " à choisir") : t("Treatment", "Soins")}
        </UI.Summary>
        <Show when={open()}>
          <Show when={!ready()}>
            <UI.Note>
              {t(
                "Choose and treat marks at Studio Echo with the crew, between jobs.",
                "Choisis et soigne tes marques à Studio Echo avec ton équipe, entre deux travaux.",
              )}
            </UI.Note>
          </Show>
          <Show when={book().pending > 0}>
            <UI.Paragraph>
              {t(
                "After a forced return, rescue or a lost deep descent, choose a mark or wait. The same three will be here.",
                "Après un retour forcé, un sauvetage ou une défaite en profondeur, choisis une marque ou attends. Tu retrouveras ces trois choix.",
              )}
            </UI.Paragraph>
            <UI.Group data-scar-draw="">
              <For each={book().offers}>{(kind) => decision(kind, "select")}</For>
            </UI.Group>
          </Show>
          <UI.Note>
            {t(
              "Marks survive retuning. A dose removes one mark and both its effects.",
              "Les marques survivent à l’accordage. Une dose retire une marque et ses deux effets.",
            )}
          </UI.Note>
          <Show when={active().length}>
            <UI.Group class="scar-apothecary">
              <UI.Strong>
                {t("Treatment", "Soins")} · {book().doses} dose
              </UI.Strong>
              <Show
                when={book().doses === 0}
                fallback={
                  <UI.Note>
                    {t(
                      "Pick a mark below to use this dose.",
                      "Choisis une marque ci-dessous pour utiliser cette dose.",
                    )}
                  </UI.Note>
                }
              >
                <UI.Button
                  data-scar-brew=""
                  disabled={!ready() || supplies() < 2 || notes() < 1}
                  onClick={() => {
                    pick(undefined)
                    p.send({ scar: "brew" })
                  }}
                >
                  <UI.Inline>
                    {t("Prepare a dose", "Préparer une dose")}
                    <UI.Hint>{t("Costs 2 supplies and 1 note", "Coûte 2 vivres et 1 note")}</UI.Hint>
                  </UI.Inline>
                </UI.Button>
                <UI.Note>
                  {t("In hand", "En réserve")} · {supplies()} {t("supplies", "vivres")} · {notes()}{" "}
                  {notes() === 1 ? "note" : "notes"}
                </UI.Note>
              </Show>
              <UI.Group data-scar-owned="">
                <For each={active()}>{(kind) => decision(kind, "treat")}</For>
              </UI.Group>
            </UI.Group>
          </Show>
        </Show>
      </UI.Disclosure>
    </Show>
  )
}
