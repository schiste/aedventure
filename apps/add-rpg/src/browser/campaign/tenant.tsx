import { createEffect, Show, createSignal } from "solid-js"
import {
  TENANT_STORY as tale,
  type CampaignAction,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"
import imageURL from "./dweller.webp"
import "./design/tenant.css"

export function Tenant(p: { game: SimulationSnapshot; send: (a: CampaignAction) => void; fr: boolean }) {
  const t = (line: readonly string[]) => line[Number(p.fr)]
  const c = () => p.game.campaign!
  const d = () => c().tenant
  const rounds = () => d()?.rounds ?? 0
  const fate = () => d()?.fate
  const free = () =>
    !p.game.activeWorldAction &&
    !p.game.activeConstruction &&
    !p.game.heroSurvival.returnJourneySeconds &&
    p.game.roster.heroAssigned
  const opening = () => p.game.base.tutorialExplored || p.game.base.studioRestored
  const cost = () => c().town.supplies > 0
  const [unfold, setUnfold] = createSignal(!!rounds())
  let body: HTMLDetailsElement | undefined
  createEffect(() => {
    if (rounds()) setUnfold(true)
  })
  return (
    <Show when={opening() && free()}>
      <UI.Disclosure
        class="tenant"
        ref={body}
        open={unfold()}
        data-tenant={fate() ?? (rounds() ? "duel" : "new")}
        onToggle={(ev) => {
          if (rounds() > 0 && !ev.currentTarget.open) ev.currentTarget.open = true
          else setUnfold(ev.currentTarget.open)
          if (ev.currentTarget.open) ev.currentTarget.closest(".within")?.scrollTo(0, 0)
        }}
      >
        <UI.Summary>
          <Icon name="shell" size={18} />
          {t(tale.title)}
          <Icon name="down" size={16} />
        </UI.Summary>
        <UI.Group class="den">
          <UI.Image width={912} height={456} loading="lazy" src={imageURL} alt={t(tale.art)} />
          <Show
            when={rounds() === 0}
            fallback={
              <>
                <UI.Story aria-live="polite">
                  {t(d()?.defended ? tale.counter : tale.rounds[rounds()])}
                </UI.Story>
                <UI.Progress
                  aria-label={t(tale.title)}
                  value={((rounds() - 1) * 5) / 3 + (d()?.countdown ?? 0)}
                  max={5}
                />
                <Show when={d()?.landed != null}>
                  <UI.Note>
                    {t(d()?.landed ? tale.hit : tale.miss)} · {d()?.strikes}/3
                  </UI.Note>
                </Show>
                <UI.Action
                  data-tenant-command="attack"
                  disabled={!!d()?.attack || d()?.defended}
                  onClick={() => p.send({ tenant: "attack" })}
                >
                  {t(tale.tap)} · {d()?.attack ? Math.ceil(d()!.attack) + " s" : "60 %"}
                </UI.Action>
                <UI.Group class="tenant-controls">
                  <UI.Primary
                    data-tenant-command="parry"
                    disabled={rounds() === 3 || d()?.defended}
                    onClick={() => p.send({ tenant: "parry" })}
                  >
                    {t(tale.dodge)}
                  </UI.Primary>
                  <UI.TextButton data-tenant-command="yield" onClick={() => p.send({ tenant: "yield" })}>
                    {t(tale.yield)}
                  </UI.TextButton>
                </UI.Group>
              </>
            }
          >
            <UI.Story aria-live="polite">
              {t(d()?.strikes === 3 && fate() === "peace" ? tale.driven : tale[fate() ?? "prompt"])}
            </UI.Story>
            <Show when={!fate()}>
              <UI.Primary data-tenant-command="observe" onClick={() => p.send({ tenant: "observe" })}>
                {t(tale.watch)}
              </UI.Primary>
              <UI.Note>{t(tale.warning)}</UI.Note>
              <UI.Risk data-tenant-command="challenge" onClick={() => p.send({ tenant: "challenge" })}>
                {t(tale.challenge)}
              </UI.Risk>
            </Show>
            <Show when={d()?.bite}>
              <UI.Note>
                {t(tale.wounded)} · {d()?.bites}
              </UI.Note>
              <UI.Action
                data-tenant-command="dress"
                disabled={!cost()}
                onClick={() => p.send({ tenant: "dress" })}
              >
                {t(tale.dress)}
              </UI.Action>
            </Show>
            <Show when={d()?.tradition}>
              <UI.Note>{t(tale.tradition)}</UI.Note>
            </Show>
            <Show when={d()?.tolerated}>
              <UI.Note>{t(tale.gift)}</UI.Note>
            </Show>
            <Show when={!d()?.tolerated && (!!p.game.roster.totalCrew || cost())}>
              <UI.Action
                data-tenant-command="offer"
                disabled={!cost()}
                onClick={() => p.send({ tenant: "offer" })}
              >
                {t(tale.food)}
              </UI.Action>
            </Show>
          </Show>
        </UI.Group>
      </UI.Disclosure>
    </Show>
  )
}
