import { createSignal, Index, Show } from "solid-js"
import {
  CHAPTER_REELS,
  type Chronicle,
  type ReelMetric,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { PortableSave } from "./portable"
import { CrossingLog } from "./crossing-log"
import hero from "./hero.webp"
import { Icon } from "./glyph"
import "./reels.css"

export function ReelsPanel(p: {
  replace: (data: string) => void
  game: SimulationSnapshot
  fr: boolean
  send: (reel: number, side: number) => void
}) {
  const c = () => p.game.chapter!
  const h = () => c().chronicle
  const tr = (en: string, fr: string) => (p.fr ? fr : en)
  const local = (line: string[]) => line[p.fr ? 1 : 0]
  const pad = (id: number) => String(id).padStart(2, "0")
  const [selected, select] = createSignal(h().open[0] ?? h().takes.at(-1)?.reel ?? 1)
  const reel = () => CHAPTER_REELS.find((r) => r.id === selected()) ?? CHAPTER_REELS[0]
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
    <div class="tapes">
      <div
        class="tape-portrait"
        style={{
          "background-image":
            'linear-gradient(90deg,#081418b8,transparent 81%),linear-gradient(0deg,#071619f7,transparent 65%),url("' +
            hero +
            '")',
        }}
      >
        <div class="eyebrow">
          {tr("Persistent Hero", "Héros persistant")} · {pad(c().cycle)}
        </div>
        <h2>{tr("The drummer", "Le batteur")}</h2>
        <p>
          {tr("Level", "Niveau")} {p.game.heroProgress.drummerLevel} ·{" "}
          {Math.floor(p.game.heroProgress.drummerXp)} XP
        </p>
        <p>
          {tr("Memories", "Souvenirs")} {c().memory} · {tr("Reels cut", "Prises")} {h().total}
          <br />
          {tr("Watch", "Veille")} {3 + h().springs} min · {tr("Relay slots", "Relais")} {1 + h().coils}
        </p>
        <div class="tape-papers">
          <PortableSave fr={p.fr} replace={p.replace} />
          <CrossingLog fr={p.fr} crossing={c().crossing} />
        </div>
      </div>
      <div class="tape-content">
        <div class="eyebrow">
          <Icon name="reels" />
          {tr("The other bank", "L’autre rive")} · {tr("Reel", "Bande")} {pad(reel().id)}
        </div>
        <div class="tape-select">
          <Index each={CHAPTER_REELS}>
            {(item) => (
              <button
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
                <span aria-hidden="true">{ready(item().id) ? "▸" : done(item().id) ? "✓" : ""}</span>
              </button>
            )}
          </Index>
        </div>
        <small>
          {tr(
            "▸ Ready    ·    ✓ Answered    ·    Blank if missing",
            "▸ À écouter    ·    ✓ Écoutée    ·    Vide si manquante",
          )}
        </small>
        <h2 aria-live="polite">{local(reel().title)}</h2>
        <Show
          when={ready(reel().id) || done(reel().id)}
          fallback={
            <div class="note">
              <strong>{tr("To recover this recording", "Pour retrouver cette bande")}</strong>
              <Index each={h().missing.filter((m) => m.reel === reel().id)}>
                {(goal) => <p>{condition(goal())}</p>}
              </Index>
            </div>
          }
        >
          <p class="prose">{local(reel().story)}</p>
          <Show when={ready(reel().id)}>
            <div class="choices">
              <Index each={reel().takes}>
                {(t, i) => (
                  <button class="action" data-take={i} onClick={() => p.send(reel().id, i)}>
                    <span>
                      <strong>{local(t().label)}</strong>
                      <small>{reward(t())}</small>
                    </span>
                    <Icon name="arrow" />
                  </button>
                )}
              </Index>
            </div>
            <p>
              {tr(
                "Choose once this cycle. Your latest take stays on tape.",
                "Un choix par cycle. La dernière prise reste sur la bande.",
              )}
            </p>
          </Show>
        </Show>
        <Show when={take(reel().id)}>
          {(last) => (
            <div class="note">
              <span class="eyebrow">
                Cycle {pad(last().cycle)} · {local(answer().label)}
              </span>
              <p>{local(answer().after)}</p>
            </div>
          )}
        </Show>
        <Show when={!ready(reel().id) && h().open.length}>
          <button class="plain" onClick={() => select(h().open[0])}>
            {tr("Play another reel", "Écouter une autre bande")} <Icon name="arrow" />
          </button>
        </Show>
      </div>
    </div>
  )
}
