import * as UI from "../design/elements"
import { createMemo, For, Show, Index } from "solid-js"
import {
  DISCOVERY_SITES,
  FIELD_SCENES,
  STUDIO_LEADS,
  FIELD_VERBS,
  FIELD_LOCKS,
  FIELD_ENDS,
  VAULT_ROOMS,
  type DiscoverySite,
  type DiscoveryBook,
  type DiscoveryVerb,
  type FieldKind,
  type FootCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { LandmarkArt } from "./landmark-art"
import type { Atlas } from "./geography"
import "../design/discovery.css"

const sites = new Map<string, DiscoverySite[]>()
for (const site of DISCOVERY_SITES) {
  const key = site[0] + "," + site[1]
  const list = sites.get(key) ?? []
  list.push(site)
  sites.set(key, list)
}
const none: DiscoverySite[] = []
export const stopsAt = (q: number, r: number) => sites.get(q + "," + r) ?? none
export const siteAt = (q: number, r: number, k: number) => stopsAt(q, r).find((s) => s[2] === k)
export const completed = (book: DiscoveryBook | undefined, parent: number, k: number) =>
  book?.done.find(([n]) => n === parent * 64 + k)?.[1]

export function siteName(site: DiscoverySite | undefined, a: Atlas | undefined, fr: boolean) {
  const source = site?.[4]
  return (
    (source && a?.landmarks.find((m) => m[4] === source)?.[2]) ||
    FIELD_SCENES[site?.[3] ?? "survey"][0][fr ? 1 : 0]
  )
}

export function LandmarkDefs(p: { prefix: string }) {
  return (
    <For each={Object.keys(FIELD_SCENES).filter((k) => k !== "survey")}>
      {(kind) => (
        <UI.Layer id={p.prefix + kind}>
          <LandmarkArt kind={kind} />
        </UI.Layer>
      )}
    </For>
  )
}

export function Landmarks(p: {
  sites: readonly DiscoverySite[]
  prefix: string
  parent: number
  book?: DiscoveryBook
  atlas?: Atlas
  fr: boolean
  offset: (k: number) => [number, number]
  size: number
  here?: number
}) {
  return (
    <For each={p.sites}>
      {(site) => {
        const n = site[2]
        const complete = () => !!completed(p.book, p.parent, n)
        const hidden = () => site[3] === "vault" && !p.book?.ear
        return (
          <Show when={n !== 46}>
            <UI.Layer
              transform={
                "translate(" +
                p.offset(n).join(" ") +
                ") scale(" +
                (p.size * (p.here === n ? 0.82 : 1)) / 32 +
                ")"
              }
              data-poi={site[3]}
              data-section={n}
              data-resolved={complete()}
              pointer-events="none"
            >
              <UI.Rect class="site-hit" width="32" height="32" x="-16" y="-16" fill="transparent" />
              <UI.Description>
                {hidden() ? (p.fr ? "Pierres gravées" : "Carved stones") : siteName(site, p.atlas, p.fr)}
              </UI.Description>
              <Show
                when={!hidden()}
                fallback={
                  <UI.Layer stroke="#524836" stroke-width="1.2">
                    <UI.Path fill="#f3e5b7" d="M-9 5l1-8 5-6 4 2 2 11 3-7 4 2 1 7-11 3Z" />
                    <UI.Path fill="none" d="M-5-3v5m2-6v5m2-5v5" />
                  </UI.Layer>
                }
              >
                <UI.Stamp
                  href={"#" + p.prefix + site[3]}
                  opacity={complete() && site[3] !== "mill" ? 0.72 : 1}
                />
              </Show>
              <Show when={complete()}>
                <UI.Path
                  d="M4 -10l3 3 6-7"
                  stroke-width="2.6"
                  paint-order="stroke"
                  stroke="#123729"
                  fill="none"
                  stroke-linecap="round"
                />
                <UI.Path d="M4 -10l3 3 6-7" stroke-width="1.4" stroke="#fff9cd" fill="none" />
              </Show>
            </UI.Layer>
          </Show>
        )
      }}
    </For>
  )
}

type PointProps = {
  game: SimulationSnapshot
  atlas?: Atlas
  fr: boolean
  parent: number
  index: number
  commit: (cmd: FootCommand) => void
  aim?: (index: number) => void
  standalone?: boolean
  terrain?: string
}
export function discoveryTitle(p: PointProps) {
  const { q, r } = p.game.hexes[p.parent]
  const run = p.game.chapter?.discovery?.run
  const lang = p.fr ? 1 : 0
  return run ? VAULT_ROOMS[run.room]?.[0][lang] : siteName(siteAt(q, r, p.index), p.atlas, p.fr)
}
export function Discovery(p: PointProps) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const lang = () => (p.fr ? 1 : 0)
  const h = () => p.game.hexes[p.parent]
  const home = () => h().q === 0 && h().r === 3
  const lit = () => h().state === "stabilized"
  const book = () => p.game.chapter!.discovery
  const quote = () => p.game.footRoutes?.discovery
  const run = () => book()?.run
  const done = () => completed(book(), p.parent, p.index)
  const site = () => siteAt(h().q, h().r, p.index)
  const kind = () => site()?.[3] ?? "survey"
  const title = () => discoveryTitle(p)
  const text = () => {
    const r = run(),
      end = done()
    if (r) return VAULT_ROOMS[r.room][1][lang()]
    if (end) {
      if (end === "repair")
        return lit()
          ? FIELD_ENDS.repair![lang()]
          : t(
              "The wheel has fallen silent. Reconnect this hex to resume deliveries.",
              "La roue se tait. Rétablis la Bulle ici pour reprendre les livraisons.",
            )
      if (end === "chart" && (book()?.charts ?? 0) >= 3)
        return t(
          "You know how to track underground. Look for the broken beam.",
          "Tu sais pister sous terre. Cherche la poutre brisée.",
        )
      return FIELD_ENDS[end]?.[lang()]
    }
    if (home() && p.index === 23 && book()?.lamp)
      return t(
        "The mill lamp flickers three times. The buried bell repeats the pattern.",
        "La lampe du moulin vacille trois fois. La cloche enfouie répond.",
      )
    if (home() && p.index === 38 && book()?.key)
      return t(
        "The same three marks are cut into the brass key and the stones. A child counts in the dark.",
        "Trois entailles sur la clé, les mêmes sur les pierres. Un enfant compte dans le noir.",
      )
    return ((home() && STUDIO_LEADS[p.index]) || FIELD_SCENES[kind()][1])[lang()]
  }
  const hint = createMemo(() => {
    if (!p.aim || run() || p.index === 46) return
    const list = stopsAt(h().q, h().r)
    const b = book()
    const firstLock = quote()?.choices[0]?.[1]
    const needs: Partial<Record<string, FieldKind>> = {
      wire: "salvage",
      ear: "chapel",
      timber: "wood",
      key: "encounter",
    }
    const order: FieldKind[] = [
      ...(firstLock && needs[firstLock] ? [needs[firstLock]!] : []),
      "salvage",
      "mill",
      "chapel",
      "wood",
      "encounter",
      "manor",
      "vault",
      "spring",
      "cottage",
    ]
    for (const k of order) {
      const next = list.find((s) => s[3] === k && s[2] !== p.index && !completed(b, p.parent, s[2]))
      if (next) return next
    }
  })
  const label = (v: DiscoveryVerb) => {
    const r = run()
    if (r && (v === "steps" || v === "channel")) {
      const extra =
        (v === "steps") !== r.mirrored ? t(" · crates", " · caisses") : t(" · bells", " · cloches")
      return FIELD_VERBS[v][lang()] + extra
    }
    if (v === "chart") return FIELD_VERBS.chart[lang()] + " · " + Math.min(3, book()?.charts ?? 0) + "/3"
    return FIELD_VERBS[v][lang()]
  }
  const choices = createMemo(() => quote()?.choices ?? [], undefined, {
    equals: (a, b) => a.length === b.length && a.every(([v, l], i) => v === b[i][0] && l === b[i][1]),
  })
  const act = (verb: DiscoveryVerb) => p.commit({ discover: { parent: p.parent, section: p.index, verb } })
  return (
    <UI.Section class="discovery" data-discovery={kind()} data-address={p.index} aria-live="polite">
      <Show when={p.standalone}>
        <UI.Strong class="find-name">{title()}</UI.Strong>
      </Show>
      <UI.Group class="find-scene">
        <UI.Drawing viewBox="-17 -17 34 34" aria-hidden="true" class="find-picture">
          <Show when={run()} fallback={<LandmarkArt kind={kind() === "survey" ? "wood" : kind()} />}>
            {(r) => (
              <UI.Layer stroke-width="1.6" stroke="#937858" fill="#192d2b">
                <UI.Path d="M0 13L-11 0 0-13 11 0Z" fill="none" />
                <For
                  each={[
                    [0, 13],
                    [-11, 0],
                    [11, 0],
                    [0, -13],
                  ]}
                >
                  {(xy, i) => (
                    <UI.Rect
                      x={xy[0] - 3}
                      y={xy[1] - 3}
                      width="6"
                      height="6"
                      rx="1"
                      fill={i() === r().room ? "#ffdb8d" : "#31433a"}
                    />
                  )}
                </For>
              </UI.Layer>
            )}
          </Show>
        </UI.Drawing>
        <UI.Inline>
          <Show when={kind() === "survey" && p.terrain}>
            <UI.Hint>{p.terrain}</UI.Hint>
          </Show>
          {text()}
        </UI.Inline>
      </UI.Group>
      <Show when={run()?.cache}>
        <UI.Hint>{t("3 extra supplies on collection", "3 provisions en plus à la sortie")}</UI.Hint>
      </Show>
      <UI.Group class="find-actions">
        <Index each={choices()}>
          {(item) => (
            <UI.Group>
              <UI.Button
                type="button"
                classList={{ escape: item()[0] === "return" || item()[0] === "unwind" }}
                data-discover={item()[0]}
                disabled={!!item()[1]}
                onClick={() => act(item()[0])}
              >
                {label(item()[0])}
              </UI.Button>
              <Show when={item()[1]}>{(lock) => <UI.Hint>{FIELD_LOCKS[lock()]?.[lang()]}</UI.Hint>}</Show>
            </UI.Group>
          )}
        </Index>
      </UI.Group>
      <Show when={!run() && !!(done() || quote()?.choices[0]?.[1]) && hint()}>
        {(next) => (
          <UI.Button class="lead-next" type="button" data-lead={next()[2]} onClick={() => p.aim?.(next()[2])}>
            {t("Locate ", "Repérer ")}
            {siteName(next(), p.atlas, p.fr)} ↗
          </UI.Button>
        )}
      </Show>
      <UI.Group class="find-stock">
        <UI.Inline classList={{ lit: lit() }}>
          {lit() ? t("Covered", "À l’abri") : t("Exposed", "À découvert")}
        </UI.Inline>
        <UI.Inline>
          {book()?.wire ?? 0} {t("wire", "fil")} · {book()?.timber ?? 0} {t("timber", "bois")}
        </UI.Inline>
        <UI.Inline>
          {p.game.chapter!.town.supplies} {t("supplies", "provisions")}
        </UI.Inline>
      </UI.Group>
      <Show when={book()?.mills.length}>
        <UI.Hint data-mill="">
          {quote()?.mills}/{book()?.mills.length}{" "}
          {t(
            "mills running · 1 supply per mill every 90 s",
            "moulins actifs · 1 provision par moulin en 90 s",
          )}{" "}
          · {book()?.delivered} {t("delivered", "livrées")}
        </UI.Hint>
      </Show>
      <Show when={book()?.ear || book()?.lamp || book()?.key || book()?.charts}>
        <UI.Hint>
          {[
            book()?.lamp && t("Lamp", "Lampe"),
            book()?.ear && t("Bell tones", "Carillon"),
            book()?.key && t("Brass key", "Clé"),
            book()?.charts &&
              ((book()?.charts ?? 0) >= 3
                ? t("Tracking", "Pistage")
                : t("Tracks ", "Pistes ") + book()?.charts + "/3"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </UI.Hint>
      </Show>
    </UI.Section>
  )
}
