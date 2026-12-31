import * as UI from "../design/elements"
import { createEffect, createMemo, createSignal, For, Show, Index } from "solid-js"
import {
  DISCOVERY_SITES,
  loadSurveyNotes,
  FIELD_SCENES,
  FIELD_SOURCES,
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
import { knownAt, firstSource } from "./known"
import { LandmarkArt } from "./landmark-art"
import {
  sitePin,
  pointAt,
  type Offset,
  signWidth,
  key,
  percent,
  surveyPoints,
  type Atlas,
  type SurveyPoint,
} from "./geography"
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
export { sitePin }
export function surveyPlace(a: Atlas, q: number, r: number, k: number) {
  return pointAt(a, q, r, k, siteAt(q, r, k)?.[4])
}
export function surveyCaption(a: Atlas, q: number, r: number, k: number, fr: boolean, arrived = false) {
  const sample = a.terrain[key(q, r)]?.sections[k]
  if (!sample) return
  const mark = surveyPlace(a, q, r, k)
  const cover = fr
    ? ["d’eau", "de bois", "d’habitat", "de vignes", "de champs"]
    : ["water", "woods", "homes", "vines", "fields"]
  const sizes = sample.slice(3)
  const n = sizes.indexOf(Math.max(...sizes))
  const part = sizes[n] > 0 ? percent(sizes[n], sample[2], fr) + " " + cover[n] : ""
  // On arrival, the card title already gives the name and scale.
  const place = mark?.label ?? (fr ? "Case " : "Cell ") + (sample[0] + 4) + " · " + (sample[1] + 5)
  return [arrived && mark ? "" : place, arrived ? "" : "500 m", part].filter(Boolean).join(" · ")
}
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
  offset: Offset
  step?: number
  reveal?: boolean
  surveyInk?: number
  selected?: number
  size: number
  here?: number
}) {
  const step = () => p.step ?? p.offset(23)[0] - p.offset(22)[0]
  const known = (n: number) => p.reveal || knownAt(p.book, p.parent, n)
  const points = createMemo(() => {
    const first = p.sites[0]
    return p.atlas && first && first[2] !== 46
      ? surveyPoints(p.atlas, first[0], first[1]).filter((point) => known(point.index))
      : []
  })
  return (
    <>
      <Show when={(p.surveyInk ?? 1) > 0}>
        <UI.Layer pointer-events="none" opacity={p.surveyInk} transform={"scale(" + step() / (p.atlas?.local ?? 500) + ")"}>
          <For each={points()}>
            {(point) => (
              <SurveySign
                point={point}
                selected={p.selected === point.index}
                active={p.sites.some((site) => site[4] === point.source)}
              />
            )}
          </For>
        </UI.Layer>
      </Show>
      <For each={p.sites.filter((site) => known(site[2]))}>
        {(site) => {
          const n = site[2]
          const width = () => {
            const [x, y] = p.offset(n)
            return step() ? Math.min(p.size, step() * signWidth(x / step(), y / step())) : p.size
          }
          const complete = () => !!completed(p.book, p.parent, n)
          const hidden = () => site[3] === "vault" && !p.book?.ear
          return (
            <Show when={n !== 46}>
              <UI.Layer
                transform={
                  "translate(" +
                  sitePin(site, p.atlas, p.offset, step()).join(" ") +
                  ") scale(" +
                  (width() * (p.here === n ? 0.82 : 1)) / 32 +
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
    </>
  )
}

function SurveySign(p: { point: SurveyPoint; selected: boolean; active: boolean }) {
  const kind = p.point.kind
  const village = kind === "hamlet" || kind === "village" || kind === "town"
  const cross = kind === "wayside_cross" || kind === "place_of_worship" || kind === "monastery"
  const mill = kind === "watermill"
  const archeology = kind === "archaeological_site"
  const outline = village
    ? "M-32 -4 -13 -26 18 -25 36 -6 30 18 -14 22 -29 17Z"
    : cross
      ? "M-5 24V-6H-23V-18H-5V-36H6V-18H25V-6H6V24Z"
      : mill
        ? "M-25 -5 -10 -27 13 -27 28 -4 23 14 0 25 -20 16Z"
        : archeology
          ? "M-18 17 -16 -18 -3 -41 11 -33 17 20Z"
          : "M-35 22V-26H-20V-9H17V-28H33V22Z"
  return (
    <UI.Layer
      data-survey-source={p.point.source}
      transform={"translate(" + p.point.x + " " + p.point.y + ")"}
      stroke="#483839"
      stroke-linejoin="round"
      stroke-width="8"
    >
      <Show when={!p.active}>
        <UI.Path d={outline} fill={p.selected ? "#ffd970" : village ? "#f8dea0" : "#fcf4ca"} />
        <Show when={village}>
          <UI.Path d="M-25 -4 -11 -22 15 -21 29 -6Z" fill="#ab6245" stroke="none" />
        </Show>
        <Show when={mill}>
          <UI.Path d="M-18 11 18 -16M-18 -14 18 11M0 21V-24" stroke-width="6" stroke="#396574" />
        </Show>
      </Show>
      <Show when={p.active || p.selected}>
        <UI.Circle r={p.selected ? 29 : 19} fill={p.selected ? "#ffbb58" : "#fff7de"} />
      </Show>
    </UI.Layer>
  )
}

function SurveyBook(p: { written: boolean }) {
  return (
    <UI.Layer transform="rotate(-8)" stroke-linejoin="round" stroke-linecap="round">
      <UI.Path
        d="M-15 -9 Q-5 -11 0 -7 Q6 -11 15 -8 L14 11Q9 9 0 13Q-5 9 -15 10Z"
        fill="#9d593c"
        stroke="#382f39"
        stroke-width="1.5"
      />
      <UI.Path
        d="M-13 -10 Q-5 -12 0 -8Q5 -11 13 -10L12 8Q6 7 0 10Q-6 7 -13 8Z"
        fill="#fff1bc"
        stroke="#563c37"
        stroke-width="1"
      />
      <UI.Path d="M-12 -9Q-6 -9 0 -8V9Q-5 6 -12 7Z" fill="#eac98d" />
      <UI.Path d="M-10 -5L-9 -2 -5 -3 0 1 -6 4 -11 3M0 -7V9" fill="none" stroke="#935839" />
      <UI.Path d="M-8 -7L-5 -5M-8 -4L-5 -8" fill="none" stroke="#ae4830" stroke-width="1.4" />
      <Show when={p.written}>
        <UI.Path d="M3 -5L10 -6M3 -2L8 -3M3 1L10 0M3 4L6 3" fill="none" stroke="#465b6b" />
      </Show>
      <UI.Path d="M3 8L4 4 13 -6 16 -3 6 7Z" stroke="#393549" fill="#e49844" />
      <UI.Path d="M5 6L14 -4" stroke="#fff1ae" stroke-width=".8" />
    </UI.Layer>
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
  const run = p.game.campaign?.discovery?.run
  const lang = p.fr ? 1 : 0
  if (run) return VAULT_ROOMS[run.room]?.[0][lang]
  const site = siteAt(q, r, p.index)
  const place = !site && p.atlas ? surveyPlace(p.atlas, q, r, p.index) : undefined
  return place?.label ?? siteName(site, p.atlas, p.fr)
}
export function Discovery(p: PointProps) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const lang = () => (p.fr ? 1 : 0)
  const h = () => p.game.hexes[p.parent]
  const home = () => h().q === 0 && h().r === 3
  const lit = () => h().state === "stabilized"
  const book = () => p.game.campaign!.discovery
  const quote = () => p.game.footRoutes?.discovery
  const run = () => book()?.run
  const done = () => completed(book(), p.parent, p.index)
  const site = () => siteAt(h().q, h().r, p.index)
  const kind = () => site()?.[3] ?? "survey"
  const title = () => discoveryTitle(p)
  const caption = createMemo(() => {
    if (kind() !== "survey" || !p.terrain || !p.atlas) return
    return surveyCaption(p.atlas, h().q, h().r, p.index, p.fr, true)
  })
  // The worker has to confirm each chart before the diary responds. The
  // original result remains available if a phone is offline on first use.
  const charted = createMemo(() => !run() && done() === "chart")
  const [diary, setDiary] = createSignal<Awaited<ReturnType<typeof loadSurveyNotes>>>()
  createEffect(() => {
    if (charted() && !diary()) void loadSurveyNotes().then(setDiary, () => undefined)
  })
  const note = createMemo(() => {
    const notes = diary()
    if (!charted() || !notes || !p.atlas) return
    const { q, r } = h()
    const place = surveyPlace(p.atlas, q, r, p.index)
    return notes[place?.source ?? [q, r, p.index].join(",")]?.[lang()]
  })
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
    const b = book()
    const list = stopsAt(h().q, h().r).filter((row) => knownAt(b, p.parent, row[2]))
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
          <Show
            when={run()}
            fallback={
              kind() === "survey" ? <SurveyBook written={charted()} /> : <LandmarkArt kind={kind()} />
            }
          >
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
          <Show when={caption()}>
            <UI.Hint>{caption()}</UI.Hint>
          </Show>
          <Show when={note()} fallback={text()}>
            {(entry) => (
              <>
                <UI.Inline data-survey-note="">{entry()}</UI.Inline>
                <Show when={book()?.charts === 3}>
                  <UI.Hint>{text()}</UI.Hint>
                </Show>
              </>
            )}
          </Show>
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
            <Show when={firstSource(book(), p.parent, next()[2])}>
              {(source) => <UI.Hint>{FIELD_SOURCES[source()][lang()]}</UI.Hint>}
            </Show>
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
          {p.game.campaign!.town.supplies} {t("supplies", "provisions")}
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
