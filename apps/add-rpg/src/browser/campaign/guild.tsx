import { REHEARSAL } from "@aedventure/add-runtime-client"
import { For, Show, createSignal } from "solid-js"
import type { useCampaign } from "./campaign"
import type { Duty, Order } from "./shared"
import * as UI from "./design/elements"

const duties: Duty[] = ["pathfinder", "supplier", "envoy", "guard"]
export function Guild(p: { campaign: ReturnType<typeof useCampaign>; fr: boolean }) {
  const c = p.campaign
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const [confirm, review] = createSignal<Order>()
  const d = () => c.bulletin()!
  const roles = () => [
    t("Scout", "Éclaireur"),
    t("Supplier", "Intendant"),
    t("Envoy", "Émissaire"),
    t("Guard", "Garde"),
  ]
  const act = (order: Order) => {
    review(undefined)
    c.dispatch(order)
  }
  const learner = (bit: number) =>
    c.snapshot()?.campaign?.town.residents.some(r => !r.escort && !(r.practice.methods & bit))
  const canSpend = () => d().available && !!c.snapshot()?.campaign?.memory
  return (
    <Show when={c.bulletin()}>
      <UI.Note>
        {t("Camp", "Camp")} № {d().player} · {t("Receipts", "Livraisons")} {d().deliveries} ·{" "}
        {t("In transit", "En route")} {d().pending}
      </UI.Note>
      <Show when={!d().available}>
        <UI.Note>
          {t(
            "Reach Studio Echo and recruit a crew to send or receive memories.",
            "Rejoins Studio Echo et recrute une équipe pour échanger des souvenirs.",
          )}
        </UI.Note>
      </Show>
      <UI.Choices>
        <UI.Action onClick={c.refreshGuild}>{t("Check the post", "Relever le courrier")}</UI.Action>
        <Show when={d().reward}>
          <UI.Action disabled={!d().available} onClick={() => act("collect")}>
            {t("Collect memories", "Recevoir les souvenirs")} · {d().reward}
          </UI.Action>
        </Show>
        <Show when={d().challenge}>
          <UI.Action onClick={() => act("withdraw")}>
            {t("Cancel challenge and recover stake", "Annuler le défi et récupérer la mise")}
          </UI.Action>
        </Show>
      </UI.Choices>
      <UI.Note role="status">
        {c.guildStatus() === "blocked"
          ? t(
              "Order refused. Check your resources and permissions.",
              "Ordre refusé. Vérifie les ressources et autorisations.",
            )
          : c.guildStatus() === "done"
            ? t("Delivery ledger updated.", "Registre mis à jour.")
            : ""}
      </UI.Note>
      <For each={d().lessons}>
        {([bit, sender]) => (
          <UI.Action disabled={!d().available || !learner(bit)} onClick={() => act({ study: bit })}>
            {t("Teach the next household", "Enseigner au prochain foyer")} ·{" "}
            {REHEARSAL.methods.find((m) => m.bit === bit)?.title[p.fr ? 1 : 0]} · № {sender}
          </UI.Action>
        )}
      </For>
      <Show when={d().outgoing}>
        <UI.Note>
          {t(
            "A gift includes a copy of the methods practised by your households.",
            "Un don inclut une copie des méthodes pratiquées par tes foyers.",
          )}
        </UI.Note>
      </Show>
      <Show
        when={d().joined}
        fallback={
          <>
            <UI.Note>
              {t(
                "The guild sees your camp number and duty. Joining commits no resources or contest.",
                "La guilde voit ton numéro et ta mission. L’adhésion n’engage ni ressources ni défi.",
              )}
            </UI.Note>
            <UI.Primary onClick={() => act("join")}>
              {t("Join the relay guild", "Rejoindre la guilde")}
            </UI.Primary>
          </>
        }
      >
        <UI.Note>
          {t(
            "One duty per UTC day costs 1 supply. Claim once that day for one memory per different duty. Explore, recruit, choose a council or complete a journey to qualify.",
            "Une mission par jour UTC coûte 1 provision. Une collecte par jour rapporte un souvenir par mission différente. Explore, recrute, choisis un conseil ou termine un voyage.",
          )}
        </UI.Note>
        <UI.Choices>
          <For each={duties}>
            {(role, i) => (
              <UI.Action
                disabled={
                  !d().available ||
                  !d().eligible[i()] ||
                  !c.snapshot()?.campaign?.town.supplies ||
                  d().posts.some(([id, r]) => id === d().player && r !== null)
                }
                onClick={() => act({ serve: role })}
              >
                {roles()[i()]}
              </UI.Action>
            )}
          </For>
        </UI.Choices>
        <Show when={confirm()}>
          {(order) => (
            <UI.Section>
              <UI.Note>
                {t(
                  "Stake exactly 1 memory. Most deliveries received wins both stakes. Ties refund both. The offer lasts one hour and can settle in your absence. Declining only skips the prize.",
                  "Mise de 1 souvenir. Le plus de livraisons reçues gagne les deux mises. Égalité remboursée. Offre valable une heure, même en ton absence. Refuser laisse passer le prix.",
                )}
              </UI.Note>
              <UI.Choices>
                <UI.Action onClick={() => review(undefined)}>{t("Cancel", "Annuler")}</UI.Action>
                <UI.Risk onClick={() => act(order())}>{t("Stake 1 memory", "Miser 1 souvenir")}</UI.Risk>
              </UI.Choices>
            </UI.Section>
          )}
        </Show>
        <For each={d().posts}>
          {(post) => (
            <UI.Disclosure>
              <UI.Summary>
                № {post[0]} · {post[1] ? roles()[duties.indexOf(post[1])] : t("Resting", "Repos")}{" "}
                {post[2] ? t("· challenge", "· défi") : ""}
              </UI.Summary>
              <Show
                when={post[0] !== d().player}
                fallback={
                  <UI.Action disabled={!!d().challenge} onClick={() => act("leave")}>
                    {t("Leave guild", "Quitter la guilde")}
                  </UI.Action>
                }
              >
                <UI.Choices>
                  <UI.Action
                    disabled={!canSpend() || !d().dispatchReady}
                    onClick={() => act({ dispatch: post[0] })}
                  >
                    {t("Give 1 memory · 60 s", "Offrir 1 souvenir · 60 s")}
                  </UI.Action>
                  <UI.Action
                    disabled={!canSpend() || !!d().challenge}
                    onClick={() => review(post[2] ? { accept: [post[0],post[2]] } : { challenge: post[0] })}
                  >
                    {post[2]
                      ? t("Review challenge", "Voir le défi")
                      : t("Propose challenge", "Proposer un défi")}
                  </UI.Action>
                  <UI.Action onClick={() => act({ report: post[0] })}>{t("Report", "Signaler")}</UI.Action>
                  <UI.Action onClick={() => act({ block: post[0] })}>
                    {t("Block this camp", "Bloquer ce camp")}
                  </UI.Action>
                </UI.Choices>
              </Show>
            </UI.Disclosure>
          )}
        </For>
      </Show>
    </Show>
  )
}
