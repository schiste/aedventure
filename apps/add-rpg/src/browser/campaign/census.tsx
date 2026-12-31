import { RELAY_LETTERS, REHEARSAL } from "@aedventure/add-runtime-client"
import { Show, createSignal } from "solid-js"
import type { CampaignAction, CampaignSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

export function RelayCensus(p: {
  campaign: CampaignSnapshot
  fr: boolean
  send: (action: CampaignAction) => void
}) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const [number, select] = createSignal(1)
  const d = () => p.campaign.census
  const linked = () => p.campaign.region.sites.some((s) => s.connected && s.holder === "relay")
  const person = () => d()?.contacts.find((a) => a[0] === d()?.selected)
  const method = (bit: number) => REHEARSAL.methods.find(m => m.bit === bit)
  const survey = () => {
    const ledger = d()
    return (
      !ledger ||
      (!ledger.shift && ledger.count < REHEARSAL.surveyCapacity && ledger.period > ledger.waves[ledger.waves.length - 1][1])
    )
  }
  return (
    <Show when={p.campaign.automation && p.campaign.decision && (linked() || d())}>
      <UI.Disclosure data-census="">
        <UI.Summary>
          {t("Letters from the quarries", "Lettres des carrières")} · {d()?.count ?? 0}
        </UI.Summary>
        <UI.Note>
          {t(
            "These are neighbours, not recruits. Survey once per 120 seconds of connected work. The next district learns from your current contact.",
            "Ce sont des voisins. Un relevé par 120 secondes de travail relié. Le prochain secteur apprend de ton contact actuel.",
          )}
        </UI.Note>
        <Show when={!linked()}>
          <UI.Note>{t("Reconnect a relay to continue.", "Raccorde un relais pour continuer.")}</UI.Note>
        </Show>
        <UI.Choices>
          <Show when={survey()}>
            <UI.Action
              disabled={!linked() || !p.campaign.memory}
              onClick={() => p.send({ census: { survey: d()?.count ?? 0 } })}
            >
              {t("Survey the next district · 1 memory", "Recenser le secteur suivant · 1 souvenir")}
            </UI.Action>
          </Show>
        </UI.Choices>
        <Show when={d()}>
          {(ledger) => (
            <>
              <Show when={ledger().count >= 512 && ledger().delivered && !ledger().shift}>
                <UI.Disclosure data-census-letters="">
                  <UI.Summary>
                    {t("The reply that came first", "La réponse en avance")} · {ledger().letters}
                  </UI.Summary>
                  <Show when={ledger().letters}>
                    <UI.Note>
                      {RELAY_LETTERS[(ledger().letters - 1) % 3][ledger().copy ? 2 : 1][p.fr ? 1 : 0]}
                    </UI.Note>
                  </Show>
                  <Show when={ledger().accounts === 63}>
                    <UI.Note>
                      {t(
                        "Six sources compared · quarry +1, maximum 4",
                        "Six sources comparées · carrière +1, maximum 4",
                      )}
                    </UI.Note>
                  </Show>
                  <Show
                    when={ledger().period >= ledger().due}
                    fallback={
                      <UI.Note>
                        {t("Next letter in shifts", "Services avant la prochaine lettre")} ·{" "}
                        {ledger().due - ledger().period}
                      </UI.Note>
                    }
                  >
                    <UI.Paragraph>{RELAY_LETTERS[ledger().letters % 3][0][p.fr ? 1 : 0]}</UI.Paragraph>
                    <Show when={p.campaign.town.residents.some(r => !r.escort && !(r.practice.methods & REHEARSAL.correspondence.bit))}>
                      <UI.Hint>
                        {t("The witness can teach one neighbour", "Le témoin peut former une personne")} · {REHEARSAL.correspondence.title[p.fr ? 1 : 0]} · {REHEARSAL.correspondence.effect[p.fr ? 1 : 0]}
                      </UI.Hint>
                    </Show>
                    <UI.Choices>
                      <UI.Action
                        disabled={!linked() || ledger().stone < 3}
                        onClick={() => p.send({ census: { compare: [ledger().letters, false] } })}
                      >
                        {t(
                          "Survey · 3 cart Stone · recover vein",
                          "Sonder · 3 pierres du chariot · rétablir le filon",
                        )}
                      </UI.Action>
                      <UI.Action
                        disabled={!linked() || !p.campaign.memory}
                        onClick={() => p.send({ census: { compare: [ledger().letters, true] } })}
                      >
                        {t(
                          "Ask a witness · 1 memory · restore tools",
                          "Interroger · 1 souvenir · réparer les outils",
                        )}
                      </UI.Action>
                    </UI.Choices>
                  </Show>
                </UI.Disclosure>
              </Show>
              <UI.Note>
                {t("Local production", "Production locale")} · {ledger().produced} · {t("Study", "Étude")}{" "}
                {Math.floor(ledger().partial)}/120 s
              </UI.Note>
              <Show when={person()}>
                {(v) => (
                  <UI.Paragraph>
                    N° {v()[0] + 1} ·{" "}
                    {
                      [
                        t("rhythm", "rythme"),
                        t("metalwork", "métallurgie"),
                        t("hearing", "ouïe"),
                        t("stamina", "endurance"),
                      ][v()[1]]
                    }
                    {v()[2]
                      ? " · " + (method(v()[2])?.title[p.fr ? 1 : 0] ?? "—") + " · " + t("teacher", "maître") + " " + (v()[3] ? "№ " + v()[3] : "Studio Echo")
                      : ""}
                  </UI.Paragraph>
                )}
              </Show>
              <Show when={!ledger().shift}>
                <UI.Label>
                  {t("Contact number", "N° du contact")}{" "}
                  <UI.Input
                    type="number"
                    min={1}
                    max={ledger().count}
                    value={number()}
                    onInput={(e) => select(e.currentTarget.valueAsNumber)}
                  />
                </UI.Label>
                <UI.Choices>
                  <UI.Action
                    disabled={
                      !linked() || !Number.isInteger(number()) || number() < 1 || number() > ledger().count
                    }
                    onClick={() => p.send({ census: { visit: number() - 1 } })}
                  >
                    {t("Write to them", "Écrire")}
                  </UI.Action>
                  <Show when={!person()?.[2]}>
                    <UI.Action
                      disabled={!linked() || !p.campaign.memory}
                      onClick={() => p.send({ census: { send: ledger().selected } })}
                    >
                      {t("Teach", "Enseigner")} · {REHEARSAL.outbound.title[p.fr ? 1 : 0]} · {t("1 memory", "1 souvenir")}
                    </UI.Action>
                  </Show>
                </UI.Choices>
              </Show>
              <UI.Paragraph>
                {t("Vein", "Filon")} {ledger().vein}/30 · {t("Tools", "Outils")} {10 - ledger().wear}/10 ·{" "}
                {t("Stone", "Pierre")} {ledger().stone}/60
              </UI.Paragraph>
              <UI.Note>
                {t(
                  "Each trip uses 1 supply above the reserve. Rich ore and skill each add one Stone. Watch pauses trips while away. The vein recovers 4 every fourth shift.",
                  "Chaque trajet coûte 1 provision au-dessus du seuil. Filon riche et don ajoutent chacun une pierre. La Veille suspend les trajets hors ligne. Le filon regagne 4 tous les quatre services.",
                )}
                {" "}{person()?.[2] ? t("Learned", "Acquis") : t("After a lesson", "Après un cours")}
                {" · +"}{method(person()?.[2] || REHEARSAL.outbound.bit)?.quarry ?? 0}{" "}
                {t("Stone", "pierre")} · {t("4 per trip at most", "4 par trajet au maximum")}
              </UI.Note>
              <UI.Choices>
                <Show
                  when={ledger().shift}
                  fallback={
                    <>
                      <UI.Action disabled={!linked()} onClick={() => p.send({ census: { quarry: 8 } })}>
                        {t("Deliver · keep 8", "Livrer · garder 8")}
                      </UI.Action>
                      <UI.Action disabled={!linked()} onClick={() => p.send({ census: { quarry: 24 } })}>
                        {t("Deliver · keep 24", "Livrer · garder 24")}
                      </UI.Action>
                    </>
                  }
                >
                  <UI.Action onClick={() => p.send({ census: "pause" })}>
                    {t("Stand down · reserve", "Suspendre · réserve")} {ledger().shift}
                  </UI.Action>
                </Show>
                <UI.Action
                  disabled={!linked() || !ledger().wear || p.campaign.town.supplies < 2}
                  onClick={() => p.send({ census: "repair" })}
                >
                  {t("Repair · 2 supplies", "Réparer · 2 provisions")}
                </UI.Action>
                <UI.Action
                  disabled={!linked() || !ledger().stone}
                  onClick={() => p.send({ census: "collect" })}
                >
                  {t("Unload cart", "Décharger")}
                </UI.Action>
              </UI.Choices>
            </>
          )}
        </Show>
      </UI.Disclosure>
    </Show>
  )
}
