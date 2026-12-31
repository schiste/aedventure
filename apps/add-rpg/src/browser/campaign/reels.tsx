import * as UI from "./design/elements"
import { createSignal, Index, Show } from "solid-js"
import {
  CAMPAIGN_REELS,
  type Chronicle,
  type ReelMetric,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { WorldHistory } from "./world-history"
export { WorldHistory }
import { PortableSave } from "./portable"
import { CrossingLog } from "./crossing-log"
import { Icon } from "./glyph"
import "./design/reels.css"

export function ReelsPanel(p: {
  replace: (data: string) => void
  game: SimulationSnapshot
  fr: boolean
  send: (reel: number, side: number) => void
}) {
  const c = () => p.game.campaign!
  const h = () => c().chronicle
  const tr = (en: string, fr: string) => (p.fr ? fr : en)
  const local = (line: string[]) => line[p.fr ? 1 : 0]
  const pad = (id: number) => String(id).padStart(2, "0")
  const [selected, select] = createSignal(h().open[0] ?? h().takes.at(-1)?.reel ?? 1)
  const reel = () => CAMPAIGN_REELS.find((r) => r.id === selected()) ?? CAMPAIGN_REELS[0]
  const take = (id: number) => h().takes.find((t) => t.reel === id)
  const done = (id: number) => take(id)?.cycle === c().cycle
  const ready = (id: number) => h().open.includes(id)
  const answer = () => reel().takes[take(reel().id)?.side ?? 0]
  const condition = (g: Chronicle["missing"][number]) => {
    const names: Record<ReelMetric, string> = {
      after: tr("Answer reel ", "Répondre à la bande ") + pad(g.target),
      side: tr("Other choice on reel 04 · next cycle", "Autre choix sur la bande 04 · prochain cycle"),
      crew: tr("Recruit the first musicians", "Recruter les premiers musiciens"),
      vote: tr("Hold the loft vote", "Réunir le conseil du grenier"),
      share: tr("Share the archive reel", "Partager la bobine des archives"),
      keep: tr("Keep the archive reel", "Garder la bobine des archives"),
      population: tr("Yard residents", "Habitants de la cour"),
      memory: tr("Memories", "Souvenirs"),
      holdings: tr("Outposts", "Avant-postes"),
      clears: tr("Clear a dungeon floor", "Terminer un étage des grottes"),
      automation: tr("Fit the flywheel", "Installer le volant"),
      allies: tr("Gain an ally", "Gagner un allié"),
      rebellions: tr("Witness a rebellion", "Connaître une rébellion"),
      rings: tr("Bubble reach", "Portée de la Bulle"),
      cycle: "Cycle",
    }
    return names[g.key] + (g.target > 1 && g.key !== "after" ? " · " + g.value + " / " + g.target : "")
  }
  const reward = (gift: { kind: string; amount: number }) => {
    const msg: Record<string, string> = {
      polish: tr("field polish (max 10)", "polissage (max. 10)"),
      storage: tr("storage (max 4)", "stockage (max. 4)"),
      memory: tr("memories", "souvenirs"),
      coil: tr("permanent relay slot (max 3 extra)", "relais permanent (max. 3 de plus)"),
      reserve: tr("min of Watch across cycles (max 6)", "min de veille permanente (max. 6)"),
      supplies: tr("supplies", "provisions"),
      trust: tr("trust (max 100)", "confiance (max. 100)"),
    }
    return "+" + gift.amount + " " + msg[gift.kind]
  }
  return (
    <UI.Group class="tapes">
      <UI.Group class="tape-portrait">
        <UI.Group class="eyebrow">
          {tr("Persistent Hero", "Héros persistant")} · {pad(c().cycle)}
        </UI.Group>
        <UI.Heading>{tr("The drummer", "Le batteur")}</UI.Heading>
        <UI.Paragraph>
          {tr("Level", "Niveau")} {p.game.heroProgress.drummerLevel} ·{" "}
          {Math.floor(p.game.heroProgress.drummerXp)} XP
        </UI.Paragraph>
        <UI.Paragraph>
          {tr("Memories", "Souvenirs")} {c().memory} · {tr("Reels cut", "Prises")} {h().total}
          <UI.Break />
          {tr("Watch", "Veille")} {3 + h().springs} min · {tr("Relay slots", "Relais")} {1 + h().coils}
        </UI.Paragraph>
        <UI.Group class="tape-papers">
          <PortableSave fr={p.fr} replace={p.replace} />
          <CrossingLog fr={p.fr} game={p.game} />
        </UI.Group>
      </UI.Group>
      <UI.Group class="tape-content">
        <UI.Group class="eyebrow">
          <Icon name="reels" />
          {tr("The other bank", "L’autre rive")} · {tr("Reel", "Bande")} {pad(reel().id)}
        </UI.Group>
        <UI.Group class="tape-select">
          <Index each={CAMPAIGN_REELS}>
            {(item) => (
              <UI.Button
                aria-pressed={selected() === item().id}
                classList={{ heard: done(item().id), ready: ready(item().id) }}
                data-reel={item().id}
                title={local(item().title)}
                aria-label={[
                  tr("Reel ", "Bande ") + pad(item().id),
                  local(item().title),
                  ready(item().id)
                    ? tr("Ready", "À écouter")
                    : done(item().id)
                      ? tr("Answered", "Écoutée")
                      : tr("Missing", "Manquante"),
                ].join(" · ")}
                onClick={() => select(item().id)}
              >
                {pad(item().id)}
                <UI.Inline aria-hidden="true">
                  {ready(item().id) ? "▸" : done(item().id) ? "✓" : ""}
                </UI.Inline>
              </UI.Button>
            )}
          </Index>
        </UI.Group>
        <UI.Hint>
          {tr(
            "▸ Ready    ·    ✓ Answered    ·    Blank if missing",
            "▸ À écouter    ·    ✓ Écoutée    ·    Vide si manquante",
          )}
        </UI.Hint>
        <UI.Heading aria-live="polite">{local(reel().title)}</UI.Heading>
        <Show
          when={ready(reel().id) || done(reel().id)}
          fallback={
            <UI.Group class="note">
              <UI.Strong>{tr("To recover this recording", "Pour retrouver cette bande")}</UI.Strong>
              <Index each={h().missing.filter((m) => m.reel === reel().id)}>
                {(goal) => <UI.Paragraph>{condition(goal())}</UI.Paragraph>}
              </Index>
            </UI.Group>
          }
        >
          <UI.Story>{local(reel().story)}</UI.Story>
          <Show when={ready(reel().id)}>
            <UI.Choices>
              <Index each={reel().takes}>
                {(t, i) => (
                  <UI.Action data-take={i} onClick={() => p.send(reel().id, i)}>
                    <UI.Inline>
                      <UI.Strong>{local(t().label)}</UI.Strong>
                      <UI.Hint>{reward(t())}</UI.Hint>
                    </UI.Inline>
                    <Icon name="arrow" />
                  </UI.Action>
                )}
              </Index>
            </UI.Choices>
            <UI.Paragraph>
              {tr(
                "Choose once this cycle. Your latest take stays on tape.",
                "Un choix par cycle. La dernière prise reste sur la bande.",
              )}
            </UI.Paragraph>
          </Show>
        </Show>
        <Show when={take(reel().id)}>
          {(last) => (
            <UI.Group class="note">
              <UI.Inline class="eyebrow">
                Cycle {pad(last().cycle)} · {local(answer().label)}
              </UI.Inline>
              <UI.Paragraph>{local(answer().after)}</UI.Paragraph>
            </UI.Group>
          )}
        </Show>
        <Show when={!ready(reel().id) && h().open.length}>
          <UI.TextButton onClick={() => select(h().open[0])}>
            {tr("Play another reel", "Écouter une autre bande")} <Icon name="arrow" />
          </UI.TextButton>
        </Show>
        <WorldHistory game={p.game} fr={p.fr} />
      </UI.Group>
    </UI.Group>
  )
}
