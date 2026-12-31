import { FRONTIER_WORLD } from "@aedventure/add-runtime-client"
import { For, Show, createSignal } from "solid-js"
import {
  FRONTIER_ACCOUNTS,
  FRONTIER_INCIDENTS,
  SILENCE_DRILLS,
  type FrontierCommand,
  type HorizonCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

export function Frontier(p: {
  game: SimulationSnapshot
  fr: boolean
  send: (action: HorizonCommand) => void
  choose?: (cell: number) => void
}) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (pair: readonly string[]) => pair[Number(p.fr)]
  const o = () => p.game.horizon?.frontier
  const b = () => p.game.campaign?.horizon?.frontier
  const at = () => p.game.horizon?.at ?? -1
  const send = (frontier: FrontierCommand) => p.send({ frontier })
  const held = (page: number) => !!((b()?.pages ?? 0) & (1 << page))
  const pages = () => FRONTIER_ACCOUNTS.filter((a) => held(a.slot))
  const offers = () => FRONTIER_ACCOUNTS.filter((a) => (o()?.available ?? 0) & (1 << a.slot))
  const [picked, pick] = createSignal<number>()
  const current = () => pages().find((a) => a.slot === picked()) ?? pages().at(-1)
  const side = (crank: boolean) => (crank ? t("Hand crank", "Manivelle") : t("The ford", "Le gué"))
  const supplies = (n: number) => n + (n === 1 ? t(" supply", " provision") : t(" supplies", " provisions"))
  const issue = () => o()?.issue
  const incident = () => FRONTIER_WORLD.incidents[issue()!]
  const repaired = () => incident()?.assist === "repair" && b()?.colony?.bridge
  const cost = () => repaired() ? 0 : incident()?.cost ?? 0
  const packCost = () => cost() + (cost() === 1 ? t(" pack", " ration") : t(" packs", " rations"))
  const settle = (help: boolean) => {
    const n = issue()
    if (n != null) send({ incident: { at: at(), issue: n, epoch: o()!.epoch, help } })
  }
  return (
    <Show when={o() || pages().length}>
      <UI.Disclosure class="inquiry" data-frontier="">
        <UI.Summary>
          {t("The field book", "Le carnet de terrain")} · {pages().length}
        </UI.Summary>
        <UI.Group class="inquiry-page" aria-live="polite">
          <Show when={b()?.colony && (at() === FRONTIER_WORLD.sites.approach || at() === FRONTIER_WORLD.sites.keeper)}>
            <UI.Strong>{txt(FRONTIER_WORLD.habitat.title)}</UI.Strong>
            <UI.Note>
              {txt(FRONTIER_WORLD.habitat.stations[0])} {b()!.colony!.animals[0]} · {txt(FRONTIER_WORLD.habitat.stations[1])}{" "}
              {b()!.colony!.animals[1]} · {b()!.colony!.births} {t("births", "naissances")} ·{" "}
              {b()!.colony!.migrated} {t("departures", "départs")}
            </UI.Note>
          </Show>
          <Show when={issue() != null}>
            <UI.Paragraph>{txt(FRONTIER_INCIDENTS[issue()!])}</UI.Paragraph>
            <UI.Action
              data-incident={issue()}
              disabled={(p.game.campaign?.horizon?.packs ?? 0) < cost()}
              onClick={() => settle(true)}
            >
              {repaired()
                ? t("Inspect the repaired bridge", "Inspecter la passerelle réparée")
                : txt(incident().action) + (cost() ? " · " + packCost() : "")}
            </UI.Action>
            <UI.TextButton onClick={() => settle(false)}>{t("Leave it", "Laisser")}</UI.TextButton>
          </Show>
          <Show when={b()?.keeperReturn && !held(0)}>
            <UI.Note>
              {t(
                "The chart mentions the local survey at Saint-Aignan. Copy the tracks there, or consult a returning scout at home.",
                "La fiche mentionne le relevé de Saint-Aignan. Copie les traces sur place ou consulte un éclaireur de retour au Studio.",
              )}
            </UI.Note>
          </Show>
          <For each={offers()}>
            {(a) => (
              <UI.Action
                data-account={a.id}
                disabled={!((o()?.affordable ?? 0) & (1 << a.slot))}
                onClick={() => {
                  pick(a.slot)
                  send({ read: { at: at(), page: a.slot } })
                }}
              >
                {txt(a.action)}
              </UI.Action>
            )}
          </For>
          <Show when={current()}>
            {(a) => (
              <>
                <UI.Strong>{txt(a().title)}</UI.Strong>
                <UI.Paragraph>{txt(a().account)}</UI.Paragraph>
                <Show when={pages().length > 1}>
                  <UI.Select
                    aria-label={t("Read another account", "Lire un autre récit")}
                    value={a().slot}
                    onChange={(e) => pick(Number(e.currentTarget.value))}
                  >
                    <For each={pages()}>{(v) => <UI.Option value={v.slot}>{txt(v.title)}</UI.Option>}</For>
                  </UI.Select>
                </Show>
              </>
            )}
          </Show>
          <Show when={held(0) && !held(1)}>
            <UI.Note>
              {t(
                "Find the keeper’s key at Beauval. Bank a descent at the station and bring the chart to Studio Echo.",
                "Trouve la clé du gardien à Beauval. Termine une descente à la loge et rapporte la fiche au Studio Echo.",
              )}
            </UI.Note>
          </Show>
          <Show when={p.choose && held(0) && !held(1) && at() !== FRONTIER_WORLD.sites.keeper}>
            <UI.PlaceLink onClick={() => p.choose?.(FRONTIER_WORLD.sites.keeper)}>
              {t("See route to the keeper’s station", "Voir le chemin vers la loge du gardien")}
            </UI.PlaceLink>
          </Show>
          <Show when={(held(2) || held(3)) && !held(4)}>
            <UI.Note>
              {held(2) && held(3)
                ? t("Bring both accounts to the Studio.", "Rapporte les deux récits au Studio.")
                : held(2)
                  ? t(
                      "Look for the heel rubbing at a local address in Bel-Air.",
                      "Cherche le frottis du talon à une adresse locale de Bel-Air.",
                    )
                  : t(
                      "The ferryman took his measurements at Saint-Cyr-sur-Loire.",
                      "Le passeur a pris ses mesures à Saint-Cyr-sur-Loire.",
                    )}
            </UI.Note>
            <Show when={p.choose && !(held(2) && held(3))}>
              <UI.PlaceLink onClick={() => p.choose?.(held(2) ? FRONTIER_WORLD.sites.heel : FRONTIER_WORLD.sites.ford)}>
                {t("See the next address", "Voir la prochaine adresse")}
              </UI.PlaceLink>
            </Show>
          </Show>
          <Show when={held(10) && o()?.home}>
            <Show
              when={b()?.guardian != null}
              fallback={
                <For each={[false, true]}>
                  {(crank) => (
                    <UI.Action
                      data-elect={crank ? "crank" : "ford"}
                      onClick={() => send({ elect: { crank } })}
                    >
                      {t("Elect the keeper of", "Élire le gardien de")} {side(crank)}
                    </UI.Action>
                  )}
                </For>
              }
            >
              <UI.Strong>
                {t("Protected recording", "Prise protégée")} · {side(b()!.guardian!)}
              </UI.Strong>
              <For each={[0, 1]}>
                {(i) => (
                  <UI.Group>
                    <UI.Note>
                      {side(!!i)} · {b()!.wear[i]}/{FRONTIER_WORLD.archive.durability} ·{" "}
                      {b()!.backups & (1 << i)
                        ? t("backup on file", "copie conservée")
                        : t("original only", "original seul")}
                    </UI.Note>
                    <Show when={!b()!.wear[i]}>
                      <UI.Action
                        data-recut={i}
                        disabled={!(b()!.backups & (1 << i)) && !o()?.recover}
                        onClick={() => send({ recover: { side: i } })}
                      >
                        {b()!.backups & (1 << i)
                          ? t("Restore the backup", "Restaurer la copie")
                          : t("Recut from Beauval report", "Regraver avec la fiche de Beauval") +
                            " · " +
                            supplies(o()!.recutCost)}
                      </UI.Action>
                    </Show>
                  </UI.Group>
                )}
              </For>
              <Show when={b()!.drill < SILENCE_DRILLS.length}>
                <UI.Strong>
                  {t("Five Silences rehearsal", "Répétition des Cinq Silences")} · {b()!.drill + 1}/{SILENCE_DRILLS.length}
                </UI.Strong>
                <UI.Paragraph>{txt(SILENCE_DRILLS[b()!.drill])}</UI.Paragraph>
                <UI.Note>
                  {t(
                    "The unprotected side loses one play. At zero its voice drops out until restored.",
                    "La face non protégée perd une lecture. À zéro, sa voix se tait jusqu’à la restauration.",
                  )}
                </UI.Note>
                <UI.Action
                  data-drill="play"
                  onClick={() => send({ drill: { round: b()!.drill, backup: false } })}
                >
                  {t("Rehearse on the original", "Répéter sur l’original")}
                </UI.Action>
                <UI.Action
                  data-drill="copy"
                  disabled={(p.game.campaign?.town.supplies ?? 0) < o()!.copyCost}
                  onClick={() => send({ drill: { round: b()!.drill, backup: true } })}
                >
                  {t("Cut a backup", "Graver une copie") + " · " + supplies(o()!.copyCost)}
                </UI.Action>
              </Show>
            </Show>
          </Show>
        </UI.Group>
      </UI.Disclosure>
    </Show>
  )
}
