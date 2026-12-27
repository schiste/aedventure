import { createMemo, createSignal, For, Show } from "solid-js"
import { BELONGINGS, MAP_ID, type Belonging, type SimulationSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon, type Glyph } from "./glyph"
import "./design/kit.css"

const icons: Record<Belonging, Glyph> = {
  [MAP_ID]: "map",
  "item.wire_tag": "tag",
  "item.mill_lamp": "lamp",
  "item.spare_key": "key",
  "item.wire": "wire",
  "item.timber": "timber",
}

// Permanent keepsakes and field supplies have different lifetimes in the
// worker. Show their existing quantities without making another copy in saves.
function contents(game: SimulationSnapshot) {
  const c = game.chapter!
  const field = c.discovery
  const amounts: Record<Belonging, number> = {
    [MAP_ID]: Number(c.inventory.includes(MAP_ID)),
    "item.wire_tag": Number(c.inventory.includes("item.wire_tag")),
    "item.mill_lamp": Number(!!field?.lamp),
    "item.spare_key": Number(!!field?.key),
    "item.wire": field?.wire ?? 0,
    "item.timber": field?.timber ?? 0,
  }
  return amounts
}
const ids = Object.keys(BELONGINGS) as Belonging[]
const slotKey = "aedventure.chapter.quickSlot"
const [preferred, prefer] = createSignal(localStorage.getItem(slotKey))
// This is an interface preference on this device. A fresh journey always
// starts with the map, even if an older game pinned another item.
const canAssign = (game: SimulationSnapshot) => game.roster.totalCrew > 0 || game.chapter!.cycle > 1
function quickSlot(game: SimulationSnapshot) {
  const held = contents(game)
  const target = canAssign(game) ? preferred() : MAP_ID
  return ids.find((id) => id === target && held[id]) ?? ids.find((id) => held[id])
}
function assign(id: Belonging) {
  prefer(id)
  try {
    localStorage.setItem(slotKey, id)
  } catch {
    // Stay usable when the browser only allows a session preference.
  }
}

type KitProps = {
  game: SimulationSnapshot
  fr: boolean
  onMap: () => void
}

export type PocketProps = KitProps & { busy: boolean; openBag: (id?: Belonging) => void }

export function QuickSlot(p: PocketProps) {
  const current = () => quickSlot(p.game)
  return (
    <Show when={current()}>
      {(id) => (
        <UI.Button
          data-quick-slot={id()}
          data-paper={id() === MAP_ID ? "" : undefined}
          title={BELONGINGS[id()].name[p.fr ? 1 : 0]}
          aria-label={BELONGINGS[id()].name[p.fr ? 1 : 0]}
          aria-haspopup="dialog"
          disabled={p.busy}
          onClick={() => (id() === MAP_ID ? p.onMap() : p.openBag(id()))}
        >
          <Icon name={icons[id()]} size={20} />
          <UI.Inline>{BELONGINGS[id()].name[p.fr ? 1 : 0]}</UI.Inline>
        </UI.Button>
      )}
    </Show>
  )
}

export function Pockets(p: PocketProps) {
  const hasBag = () => {
    const held = contents(p.game)
    // A quick start can spend its last bundle of timber. The completed
    // pickup is still evidence that the player unlocked the bag.
    return (
      ids.filter((id) => held[id]).length >= 2 ||
      p.game.chapter?.discovery?.done.some(([, verb]) => verb === "coppice" || verb === "strip")
    )
  }
  const label = () => (p.fr ? "Ouvrir le sac" : "Open bag")
  return (
    <UI.Navigation class="pockets" aria-label={p.fr ? "Objets" : "Items"}>
      <QuickSlot {...p} />
      <Show when={hasBag()}>
        <UI.Button
          data-bag=""
          aria-label={label()}
          title={label()}
          aria-haspopup="dialog"
          disabled={p.busy}
          onClick={() => p.openBag()}
        >
          <Icon name="bag" size={23} />
        </UI.Button>
      </Show>
    </UI.Navigation>
  )
}

export function Bag(p: KitProps & { inspect?: Belonging }) {
  const t = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const held = createMemo(() => contents(p.game))
  const [detail, select] = createSignal<Belonging | undefined>(p.inspect)
  const [order, reorder] = createSignal(false)
  const pinned = () => quickSlot(p.game)
  const items = createMemo(() => {
    const amounts = held()
    const result = ids.filter((id) => amounts[id])
    if (order())
      result.sort((a, b) => t(BELONGINGS[a].name).localeCompare(t(BELONGINGS[b].name), p.fr ? "fr" : "en"))
    return result
  })
  return (
    <UI.Section class="bag" data-contents="">
      <UI.Group class="bag-tools">
        <UI.Inline>
          {items().length} {items().length === 1 ? t(["item", "objet"]) : t(["items", "objets"])}
        </UI.Inline>
        <Show when={items().length > 1}>
          <UI.Button data-sort="" aria-pressed={order()} onClick={() => reorder(!order())}>
            <Icon name="sort" size={16} /> {order() ? "A – Z" : t(["By type", "Par type"])}
          </UI.Button>
        </Show>
      </UI.Group>
      <For each={items()}>
        {(id) => {
          const item = BELONGINGS[id]
          const paper = id === MAP_ID
          const active = () => detail() === id
          return (
            <UI.Article class="bag-item" data-item={id}>
              <UI.Button
                class="bag-label"
                data-paper={paper ? "" : undefined}
                aria-haspopup={paper ? "dialog" : undefined}
                aria-expanded={paper ? undefined : active()}
                onClick={() => (paper ? p.onMap() : select(active() ? undefined : id))}
              >
                <Icon name={icons[id]} size={25} />
                <UI.Inline>
                  <Show when={pinned() === id}>
                    <UI.Hint>{t(["Quick slot", "Accès rapide"])}</UI.Hint>
                  </Show>
                  <UI.Bold>
                    {t(item.name)}
                    {held()[id] > 1 && " × " + held()[id]}
                  </UI.Bold>
                  <Show when={paper || active()}>
                    <UI.Inline>{t(item.detail)}</UI.Inline>
                  </Show>
                </UI.Inline>
                <Icon name={paper ? "arrow" : active() ? "up" : "down"} size={18} />
              </UI.Button>
              {"inscription" in item && (
                <Show when={active()}>
                  <UI.Group class="tag-note">
                    <UI.Bold>{t(item.inscription)}</UI.Bold>
                    <UI.Paragraph>{t(item.note)}</UI.Paragraph>
                  </UI.Group>
                </Show>
              )}
              <Show when={canAssign(p.game) && pinned() !== id && (paper || active())}>
                <UI.Button class="bag-pin" data-pin={id} onClick={() => assign(id)}>
                  <Icon name="pin" size={17} />
                  {t(["Put in quick slot", "Mettre en accès rapide"])}
                </UI.Button>
              </Show>
            </UI.Article>
          )
        }}
      </For>
      <Show when={p.game.chapter?.discovery?.charts}>
        <UI.Paragraph>
          {t(["Survey notes", "Relevés"])} · {p.game.chapter?.discovery?.charts}
        </UI.Paragraph>
      </Show>
    </UI.Section>
  )
}
