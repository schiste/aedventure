import { Index, Show } from "solid-js"
import {
  FIELD_EQUIPMENT,
  type SimulationSnapshot,
  type KitCommand,
  type PieceSlot,
  type SupplyKind,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import "./design/equipment.css"

export type KitProps = { game: SimulationSnapshot; fr: boolean; send: (kit: KitCommand) => void }
export function equipmentText(fr: boolean) {
  const t = (en: string, french: string) => (fr ? french : en)
  const name = (key: PieceSlot) => FIELD_EQUIPMENT[key][+fr]
  const detail = (key: PieceSlot) => FIELD_EQUIPMENT[key][+fr + 2]
  const label = (k: SupplyKind) => (k === "bandage" ? t("Bandage", "Pansement") : t("Glue", "Colle"))
  return { t, name, detail, label }
}

export function Shelves(p: KitProps) {
  const words = () => equipmentText(p.fr)
  const t = (en: string, fr: string) => words().t(en, fr)
  const q = () => p.game.equipment!
  return (
    <Show when={p.game.equipment}>
      <UI.Disclosure class="field-kit" data-fabricate="">
        <UI.Summary>
          {t("Make field gear", "Fabriquer l’équipement")} · {q().scrap} {t("scrap", "ferraille")}
        </UI.Summary>
        <UI.Note>
          {q().atBench
            ? t(
                "Scavenge at the Studio. Even with full stone storage, the rubble yields scrap.",
                "Déblaye au Studio. Même quand la réserve de pierre est pleine, il reste de la ferraille.",
              )
            : t("Return to the powered workbench.", "Reviens à l’établi sous tension.")}
        </UI.Note>
        <Index each={["bandage", "glue"] as const}>
          {(kind) => (
            <UI.Action
              data-brew={kind()}
              disabled={!q().atBench || q().scrap < 1 || q().glue + q().bandages >= q().room}
              onClick={() => p.send({ brew: kind() })}
            >
              <UI.Inline>
                <UI.Strong>
                  {words().label(kind())} · 1 {t("scrap", "ferraille")}
                </UI.Strong>
                <UI.Hint>
                  {kind() === "bandage"
                    ? t("Heal one wound", "Soigne une blessure")
                    : t("Repair equipment", "Répare une pièce")}{" "}
                  · {q().glue + q().bandages}/{q().room}
                </UI.Hint>
              </UI.Inline>
            </UI.Action>
          )}
        </Index>
        <Index each={q().forge}>
          {(entry) => (
            <UI.Action
              data-forge={entry()[0]}
              disabled={!q().atBench || q().scrap < entry()[1]}
              onClick={() => p.send({ forge: entry()[0] })}
            >
              <UI.Inline>
                <UI.Strong>
                  {words().name(entry()[0])} · {entry()[1]} {t("scrap", "ferraille")}
                </UI.Strong>
                <UI.Hint>{words().detail(entry()[0])}</UI.Hint>
              </UI.Inline>
            </UI.Action>
          )}
        </Index>
        <Show when={q().forge.length === 0}>
          <UI.Note>{t("Every piece is accounted for.", "Toutes les pièces sont là.")}</UI.Note>
        </Show>
      </UI.Disclosure>
    </Show>
  )
}

export function Wardrobe(p: KitProps) {
  const text = () => equipmentText(p.fr)
  const t = (en: string, fr: string) => text().t(en, fr)
  const q = () => p.game.equipment!
  const bout = () => p.game.campaign?.equipment?.bout
  const wounds = () => p.game.heroSurvival.wounds.woundUnitsTaken
  return (
    <Show when={p.game.equipment}>
      <UI.Disclosure class="skill-page field-kit" data-field-kit="">
        <UI.Summary>
          {t("Field kit", "Équipement")} · {q().gear.filter((g) => g.worn).length} {t("worn", "portés")} ·{" "}
          {q().bandages + q().glue}/{q().room}
        </UI.Summary>
        <UI.Note>
          {t(
            "Gear takes hits until it breaks. A critical hit gets through. Repair at the Studio or at a powered camp.",
            "L’équipement absorbe les coups jusqu’à la casse. Les critiques passent. Répare au Studio ou dans un camp alimenté.",
          )}
        </UI.Note>
        <UI.Strong>
          {t("Supplies", "Provisions")} · {p.game.campaign!.town.supplies} · {t("Ring slots", "Doigts")}{" "}
          {q().fingers}/10
        </UI.Strong>
        <Show when={q().rest > 0}>
          <UI.Note>
            {t("Resume play for", "Reprends la partie pendant")} {Math.ceil(q().rest)} s
          </UI.Note>
        </Show>
        <UI.Group class="pocket-tools">
          <UI.Button
            data-kit-bind=""
            disabled={!q().mayUse || !q().bandages || !wounds() || !!bout()?.bind}
            onClick={() => p.send("bind")}
          >
            {text().label("bandage")} ×{q().bandages} · {t("Heal 1", "Soigner 1")}
          </UI.Button>
          <UI.Inline>
            {text().label("glue")} ×{q().glue} · +{q().glueAmount} {t("durability", "solidité")}
          </UI.Inline>
        </UI.Group>
        <Show when={!q().gear.length}>
          <UI.Note>
            {t(
              "Make gear on a workbench, or search the road beyond the Studio.",
              "Fabrique des pièces à l’établi ou fouille sur la route au-delà du Studio.",
            )}
          </UI.Note>
        </Show>
        <Index each={q().gear}>
          {(entry, i) => (
            <UI.Disclosure class="outfit" data-piece={entry().slot}>
              <UI.Summary>
                <UI.Strong>{text().name(entry().slot)}</UI.Strong>
                <UI.Inline>
                  {!entry().worn
                    ? t("Stowed", "Rangé")
                    : entry().capacity === entry().wear
                      ? t("Broken", "Brisé")
                      : entry().capacity - entry().wear + "/" + entry().capacity}
                </UI.Inline>
              </UI.Summary>
              <UI.Paragraph>{text().detail(entry().slot)}</UI.Paragraph>
              <Show when={entry().origin !== null}>
                <UI.Note>
                  {t("Field provenance", "Origine sur le terrain")} · {entry().origin}
                </UI.Note>
              </Show>
              <UI.Button
                data-wear={i}
                disabled={!q().mayChange || (!entry().worn && !entry().canEquip)}
                onClick={() => p.send(entry().worn ? { stow: i } : { wear: i })}
              >
                {entry().worn ? t("Stow", "Ranger") : t("Equip", "Porter")}
              </UI.Button>
              <Show when={entry().wear > 0}>
                <UI.Button
                  data-patch={i}
                  disabled={!q().mayUse || !q().glue || !!bout()?.patch}
                  onClick={() => p.send({ patch: i })}
                >
                  {t("Glue", "Colle")} · +{Math.min(entry().wear, q().glueAmount)}
                </UI.Button>
                <UI.Button
                  data-repair={i}
                  disabled={!q().fieldRepair || p.game.campaign!.town.supplies < entry().repair}
                  onClick={() => p.send({ mend: i })}
                >
                  {t("Mend", "Réparer")} · {entry().repair} {t("supplies", "provisions")}
                </UI.Button>
              </Show>
            </UI.Disclosure>
          )}
        </Index>
        <Show when={q().mayChange && q().glue + q().bandages >= q().room}>
          <UI.Disclosure class="outfit">
            <UI.Summary>{t("Free a pocket", "Libérer une poche")}</UI.Summary>
            <Index each={["bandage", "glue"] as const}>
              {(kind) => (
                <UI.Button
                  disabled={!(kind() === "bandage" ? q().bandages : q().glue)}
                  onClick={() => p.send({ drop: kind() })}
                >
                  {t("Discard one", "Jeter un objet")} · {text().label(kind())}
                </UI.Button>
              )}
            </Index>
          </UI.Disclosure>
        </Show>
      </UI.Disclosure>
    </Show>
  )
}
