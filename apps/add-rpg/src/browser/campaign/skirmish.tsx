import { FRONTIER_WORLD } from "@aedventure/add-runtime-client"
import { Index, Show } from "solid-js"
import { CACHE_GUARDS, type ExchangeResult } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { equipmentText, type KitProps } from "./equipment"
import guards from "./field-guides.webp"

const result: Record<ExchangeResult, [string, string]> = {
  hit: ["Hit", "Touché"],
  crit: ["Critical", "Critique"],
  miss: ["Miss", "Raté"],
  glance: ["Absorbed", "Absorbé"],
}

export function Cache(p: KitProps & { at: number }) {
  const words = () => equipmentText(p.fr)
  const t = (en: string, fr: string) => words().t(en, fr)
  const txt = (pair: readonly string[]) => pair[+p.fr]
  const e = () => p.game.campaign?.equipment
  const q = () => p.game.equipment!
  const foe = () => q()?.foe
  const b = () => e()?.bout
  const story = () => CACHE_GUARDS[foe()!]
  const wounds = () => p.game.heroSurvival.wounds
  const cap = () => wounds().majorWoundsMax * wounds().lightWoundsPerMajor
  const lost = () => wounds().woundUnitsTaken
  const tick = (s: number) => Math.ceil(s * 10) / 10 + " s"
  const expense = () =>
    t(
      "−1 pack and an Echo Scar at the wound or exposure limit. Retreat closes the site until you return.",
      "À la limite des blessures ou de l’exposition, perte d’une ration et cicatrice d’écho. La fuite ferme le lieu jusqu’à ta prochaine visite.",
    )
  const owns = () => q().gear.some((g) => g.slot === (foe() === "warren" ? "legs" : "necklace"))
  const last = () => e()?.last
  const item = (l: NonNullable<ReturnType<typeof last>>) =>
    "piece" in l ? words().name(l.piece) : words().label(l.kit)
  return (
    <Show when={p.game.equipment}>
      <Show
        when={e()?.trapped && !e()?.released && p.at === FRONTIER_WORLD.sites.approach && !b() && !p.game.campaign?.horizon?.encounter}
      >
        <UI.Disclosure class="field-kit" data-snare="">
          <UI.Summary>{t("The brass snare", "Le piège de laiton")}</UI.Summary>
          <UI.Paragraph>
            {t(
              "Something small is stuck under the north gate. Two packs will hold the spring down. So will one of my fingers.",
              "Une petite bête est prise sous le portail nord. Deux rations bloqueraient le ressort. Un de mes doigts aussi.",
            )}
          </UI.Paragraph>
          <UI.Note>
            {t(
              "Either way, a spring and two notes. You can leave and return.",
              "Dans les deux cas, un ressort et deux notes. Tu peux revenir.",
            )}
          </UI.Note>
          <UI.Action
            disabled={!q().mayChange || (p.game.campaign?.horizon?.packs ?? 0) < 2}
            onClick={() => p.send({ release: { at: p.at, risk: false } })}
          >
            {t("Weigh it down · 2 packs", "Lester le piège · 2 rations")}
          </UI.Action>
          <UI.Disclosure>
            <UI.Summary>{t("Try by hand · permanent injury", "À la main · séquelle permanente")}</UI.Summary>
            <UI.Risk
              disabled={!q().mayChange || q().fingers === 0}
              onClick={() => p.send({ release: { at: p.at, risk: true } })}
            >
              {t(
                "Lose one finger and a ring slot forever",
                "Perdre un doigt et un emplacement de bague à vie",
              )}
            </UI.Risk>
          </UI.Disclosure>
        </UI.Disclosure>
      </Show>
      <Show when={foe()}>
        <Show
          when={b()}
          fallback={
            <UI.Disclosure class="cache-preview field-kit" data-challenge={foe()}>
              <UI.Summary>
                {txt(story().title)} · {t("Optional fight", "Combat facultatif")}
              </UI.Summary>
              <UI.Image
                class="cache-guide"
                data-foe={foe()}
                src={guards}
                alt={txt(story().title)}
                loading="lazy"
              />
              <UI.Paragraph>{txt(story().story)}</UI.Paragraph>
              <UI.Note>
                {txt(story().threat)} {expense()}
              </UI.Note>
              <UI.Hint>
                {t("If they scatter", "S’ils fuient")} · +2 {t("notes", "notes")} · +3{" "}
                {t("supplies", "provisions")} ·{" "}
                {owns() ? t("glue if space", "colle si place") : txt(story().reward)}
              </UI.Hint>
              <UI.Risk
                data-challenge-start=""
                disabled={lost() >= cap()}
                onClick={() => p.send({ challenge: { at: p.at } })}
              >
                {t("Defend the cache", "Défendre la réserve")} · {q().odds}% {t("hit", "précision")}
              </UI.Risk>
            </UI.Disclosure>
          }
        >
          {(run) => (
            <UI.Group class="cache-bout" data-bout={run().foe}>
              <UI.Strong>
                {txt(story().title)} · {run().left[0]}
                {run().foe === "nest" ? " + " + run().left[1] : ""} {t("left", "restants")}
              </UI.Strong>
              <UI.Progress aria-label={txt(story().title)} value={run().left[0] + run().left[1]} max={4} />
              <UI.Group class="cache-health">
                <UI.Inline>
                  {t("Wounds", "Blessures")} {lost()}/{cap()}
                </UI.Inline>
                <UI.Inline>
                  {t("Next hit in ", "Riposte dans ")}
                  {tick(run().bite)}
                </UI.Inline>
              </UI.Group>
              <UI.Hint role="status">
                {t("You", "Toi")} · {run().mine ? txt(result[run().mine!]) : "—"} / {t("Guard", "Garde")} ·{" "}
                {run().theirs ? txt(result[run().theirs!]) : "—"}{" "}
                {run().plate ? words().name(run().plate!) : ""}
              </UI.Hint>
              <UI.Primary data-kit-attack="" disabled={run().attack > 0} onClick={() => p.send("attack")}>
                {t("Attack", "Attaquer")} · {run().attack > 0 ? tick(run().attack) : q().odds + "%"}
                <UI.Hint>
                  {t("Critical", "Critique")} {q().crit}% · {tick(q().recharge)}
                </UI.Hint>
              </UI.Primary>
              <Show when={q().sonic}>
                <UI.Action disabled={run().attack > 0 || !run().charges} onClick={() => p.send("chord")}>
                  {t("Chord · All guards", "Accord · Tous les gardes")} ×{run().charges}
                </UI.Action>
              </Show>
              <UI.Group class="cache-alternatives">
                <Show when={q().automatic}>
                  <UI.Button data-kit-cycle="" aria-pressed={run().auto} onClick={() => p.send("cycle")}>
                    {run().auto ? t("Play manually", "Manuel") : t("Auto · Cycle", "Auto · Alterner")}
                  </UI.Button>
                </Show>
                <Show when={q().bandages > 0}>
                  <UI.Button disabled={run().bind > 0 || !lost()} onClick={() => p.send("bind")}>
                    {words().label("bandage")} · {run().bind > 0 ? tick(run().bind) : q().bandages}
                  </UI.Button>
                </Show>
                <UI.Button data-kit-leave="" onClick={() => p.send("leave")}>
                  {t("Retreat", "Fuir")}
                </UI.Button>
              </UI.Group>
              <Show when={q().glue && q().gear.some((g) => g.wear)}>
                <UI.Disclosure class="field-kit">
                  <UI.Summary>
                    {words().label("glue")} ×{q().glue}
                  </UI.Summary>
                  <Index each={q().gear}>
                    {(g, i) => (
                      <Show when={g().wear > 0}>
                        <UI.Action disabled={run().patch > 0} onClick={() => p.send({ patch: i })}>
                          {words().name(g().slot)} +{Math.min(q().glueAmount, g().wear)}
                        </UI.Action>
                      </Show>
                    )}
                  </Index>
                </UI.Disclosure>
              </Show>
            </UI.Group>
          )}
        </Show>
      </Show>
      <Show when={e()?.won === p.at}>
        <UI.Note data-bout-won="">
          {t("They scatter. +2 notes · +3 supplies.", "Ils déguerpissent. +2 notes · +3 provisions.")}
        </UI.Note>
      </Show>
      <Show when={e()?.defeat === p.at}>
        <UI.Note>
          {t(
            "They drove me out. One scar. Rest before travelling again.",
            "Ils m’ont chassé. Une cicatrice. Me reposer avant de repartir.",
          )}
        </UI.Note>
      </Show>
      <Show when={e()?.retreat === p.at}>
        <UI.Note>
          {t("I backed away. I can try again on my next visit.", "J’ai reculé. Je pourrai revenir.")}
        </UI.Note>
      </Show>
      <Show when={!b() && p.game.campaign?.horizon?.discoveries === 1 && last()}>
        {(l) => (
          <UI.Hint>
            {t("Field kit", "Équipement")} · {item(l())} · {t("Bag → Hero", "Sac → Héros")}
          </UI.Hint>
        )}
      </Show>
    </Show>
  )
}
