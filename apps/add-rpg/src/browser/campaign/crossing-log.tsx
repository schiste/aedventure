import * as UI from "./design/elements"
import { createSignal, createUniqueId, For, onCleanup, onMount, Show } from "solid-js"
import {
  BRESME_ROAD,
  CROSSING_LOG as log,
  FIRST_EXPEDITION,
  GROTTO,
  REGION_PLACES,
  fieldDiary,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import { HEX_KM } from "./world-hex"
import "./design/crossing-log.css"

type Props = { fr: boolean; game: SimulationSnapshot }
type Copy = readonly [string, string]
type Entry = { stop?: number; cell?: number; heading: string; stamp: string; lines: string[] }

// Both the family map and the pocket diary quote the same words the Hero
// spoke on arrival. Seeing a hex through the Studio never writes a page.
function entries(p: Props): Entry[] {
  const copy = (line: Copy) => line[p.fr ? 1 : 0]
  const campaign = p.game.campaign!
  const trip = campaign.crossing
  const road = (trip?.visited ?? []).filter((i) => BRESME_ROAD[i])
  const pages: Entry[] = road.map((id, hour) => {
    const stop = id === 0 && trip?.inside ? GROTTO : BRESME_ROAD[id]
    return {
      stop: id,
      heading: copy(stop.name),
      stamp: hour ? hour * HEX_KM + " km · " + hour + " h" : p.fr ? "Départ" : "Departure",
      lines: id === 0 && !trip?.inside ? [copy(GROTTO.scene), copy(stop.scene)] : [copy(stop.scene)],
    }
  })
  for (const cell of campaign.diary) {
    const hex = p.game.hexes[cell]
    if (!hex) continue
    const site = campaign.region.sites.findIndex((s) => s.cell === cell)
    const line = copy(fieldDiary(hex.q, hex.r))
    if (line)
      pages.push({
        cell,
        heading: REGION_PLACES[site]?.name ?? "Touraine",
        stamp: "Hex " + hex.q + ", " + hex.r,
        lines: [line],
      })
  }
  return pages
}

// Ticks during reading change resources, never the pages already opened.
// Take a copy on opening so the scroll position and text selection stay put.
export function DiaryLeaves(p: Props) {
  const pages = entries(p)
  return (
    <For each={pages}>
      {(page) => (
        <UI.Article data-journal-stop={page.stop} data-diary-cell={page.cell}>
          <UI.MinorHeading>
            {page.heading} · {page.stamp}
          </UI.MinorHeading>
          <For each={page.lines}>{(line) => <UI.Paragraph>{line}</UI.Paragraph>}</For>
        </UI.Article>
      )}
    </For>
  )
}

// Two passes from a pocket brush and a pen. Each sketch belongs to one
// remembered place, so the first leaf never shows the destination.
const impressions: Record<number, readonly [wash: string, pen: string]> = {
  0: [
    "M44 50L66 32 72 22 107 9 137 15 167 49 128 47Q108 4 87 49Z",
    "M23 53L54 49 68 35 73 22 105 10 126 13 145 27 161 46 189 51M75 48L85 30 102 26 111 19 124 31 130 46M88 46Q96 17 113 31L121 46M70 37L78 25 94 18M73 40L80 29M126 22L144 39M128 30L136 42M80 53Q111 46 135 51L149 55M93 50L114 50 131 55M149 44L162 48M61 49L65 44",
  ],
  1: [
    "M52 31Q87 13 142 30L168 17 162 44 143 33Q72 50 52 31",
    "M26 50Q57 44 92 48T182 50M47 54L81 53M113 53L157 54M53 32Q84 7 143 29L168 17Q162 32 167 43L142 33Q95 52 55 34L66 31ZM82 39Q75 34 80 25M68 28a1 1 0 1 0 2 0a1 1 0 1 0-2 0M97 21L114 13 119 23M89 33L105 36 95 30M112 39L127 43 123 37M146 31L161 24M149 32L160 35M84 26L90 25M92 27L96 26M107 26L110 27M114 29H118M101 25H103M35 32Q36 24 31 22M40 23L45 18",
  ],
  8: [
    "M65 39Q54 18 73 15Q89 16 81 36ZM66 45L82 42 81 55 70 56ZM125 24Q114 1 133 5Q149 5 140 23ZM126 30L139 28 139 40 127 39Z",
    "M65 40C43 8 93 6 81 37ZM67 45L81 43 81 54Q68 60 67 45ZM125 26C104 -3 153 -4 140 24ZM126 30L140 28 139 38Q126 43 126 30ZM63 25L75 21M65 29L77 25M67 33L80 29M71 50L79 48M122 13L135 10M124 17L136 14M125 21L137 17M129 34L137 33M43 40L36 30M45 39Q42 29 47 24M161 42L175 31M165 43L185 39M85 50L113 48M145 39L160 38",
  ],
  3: [
    "M80 48L88 17Q100 6 122 13L129 50 109 52ZM124 47L154 35 151 47Z",
    "M42 54L82 50 85 17Q98 2 118 12L125 50 106 52 79 50M85 17L107 19 117 13M107 19L106 52M109 25L117 20M111 30L116 26M110 35L119 29M112 40L121 34M113 45L120 40M89 27L88 41M92 27L101 41M101 27L92 41M125 50L171 51M143 50Q128 35 149 24M141 49Q163 21 164 30Q164 41 143 44M141 46Q121 32 132 32L138 37M62 50L54 41M66 51L65 33M69 49L76 42",
  ],
  9: [
    "M67 45Q60 24 77 15L138 13 131 33 74 40ZM99 48Q94 29 113 27L112 47Z",
    "M31 53L176 51M65 19L139 12 132 33 74 39ZM70 25L136 18M72 32L133 25M74 39L155 31 176 17M95 41a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M99 42a11 11 0 1 0 22 0a11 11 0 1 0-22 0M110 31V52M99 42H120M102 34L118 49M102 49L117 34M70 38Q76 56 91 40M54 50L45 40M58 48L62 36M159 49L171 43",
  ],
  10: [
    "M38 52L44 14 54 12 48 52M55 20L91 12 93 40 54 45ZM154 50L155 10 165 12 163 50Z",
    "M22 51L39 49 42 13 51 10 48 51M45 16L44 31M51 21L91 11 92 41 50 47M52 27L89 17M51 41L91 35M57 39L87 18M62 27L61 37M79 21V34M149 51L152 11 161 12 158 51 188 52M154 17L153 31M162 26L188 22M160 35L180 33M78 52L87 43 98 48 101 53ZM104 57L125 42 120 34M121 55Q134 41 125 35M24 49L21 37M29 48L34 31",
  ],
  6: [
    "M48 51L68 23 120 19 136 32 90 35 68 24 50 51M73 49L94 36 134 33 136 49ZM132 46L139 15 143 46 164 24 153 49Z",
    "M19 54L48 51 49 34 66 23 88 34 90 51 48 51M66 23L117 18 137 31 88 34M97 19V11H104V19M82 28L116 24M96 30L125 28M132 32L133 49 90 51M61 50L62 38H73V50M99 41H104V45H99ZM117 39H122V44H117ZM44 37L65 20M138 51L146 7 154 20 149 43 161 28 170 27 155 49 185 50M140 47L146 22 146 9M141 47L152 22M154 44L168 28M29 49L23 43M35 48L34 33M40 48L43 41",
  ],
}
const leaves = [
  "M56 45Q45 13 88 37Q83 3 114 28L148 10 137 31 164 25 123 42Z",
  "M30 54Q104 51 145 12M78 45Q35 24 68 27Q81 29 85 42M94 41Q74 2 99 19Q108 24 104 36M69 47L56 35M103 32L94 22M118 30Q127 3 150 10Q140 28 118 30M69 48Q88 36 113 50Q88 58 69 48M111 34Q140 52 167 23Q145 21 111 34M128 34L157 27M85 48L105 50M57 46L38 44M45 40L37 39",
] as const

function Impression(p: { stop?: number }) {
  const drawing = () => impressions[p.stop ?? -1] ?? leaves
  return (
    <UI.Drawing viewBox="0 0 210 66" aria-hidden="true" class="diary-sketch">
      <UI.Path d={drawing()[0]} fill="#547d63" opacity=".34" />
      <UI.Layer
        fill="none"
        stroke="#324937"
        stroke-width="1.25"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <UI.Path d={drawing()[1]} />
        <UI.Path
          d="M13 55L64 54M50 57L84 56M125 53L197 53M147 56L183 55M112 59L163 57"
          opacity=".65"
          stroke-width=".8"
        />
      </UI.Layer>
    </UI.Drawing>
  )
}

function Book(p: Props & { close: () => void }) {
  const id = createUniqueId()
  const copy = (line: Copy) => line[p.fr ? 1 : 0]
  const pages = entries(p)
  const [selected, select] = createSignal(pages.length - 1)
  const [first, earlier] = createSignal(!pages.length)
  const page = () => pages[selected()]
  let book!: HTMLDialogElement
  let body!: HTMLElement
  const turn = (n: number) => {
    if (n < 0 || n >= pages.length) return
    select(n)
    body.scrollTop = 0
  }
  onMount(() => {
    book.showModal()
    onCleanup(() => book.close())
  })
  return (
    <UI.Dialog
      class="pocket-diary"
      aria-labelledby={id}
      ref={book}
      onCancel={(e) => {
        e.preventDefault()
        p.close()
      }}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (!first() && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          e.preventDefault()
          turn(selected() + (e.key === "ArrowLeft" ? -1 : 1))
        }
      }}
    >
      <UI.Header>
        <UI.Heading id={id}>{copy(log.title)}</UI.Heading>
        <UI.Button data-close-diary aria-label={copy(log.close)} onClick={p.close}>
          <Icon name="close" />
        </UI.Button>
      </UI.Header>
      <Show when={pages.length}>
        <UI.Navigation>
          <UI.Button
            aria-pressed={first()}
            onClick={() => {
              earlier(true)
              body.scrollTop = 0
            }}
          >
            {copy(log.first)}
          </UI.Button>
          <UI.Button
            aria-pressed={!first()}
            onClick={() => {
              earlier(false)
              body.scrollTop = 0
            }}
          >
            {copy(log.second)}
          </UI.Button>
        </UI.Navigation>
      </Show>
      <UI.Section ref={body} aria-live="polite">
        <UI.Hint>{copy(log.year)}</UI.Hint>
        <Show
          when={!first() && page()}
          fallback={
            <For each={FIRST_EXPEDITION}>
              {(item) => (
                <UI.Paragraph>
                  <UI.Bold>{item.time ?? copy(log.later)}</UI.Bold> {copy(item.note)}
                </UI.Paragraph>
              )}
            </For>
          }
        >
          {(item) => (
            <UI.Article data-journal-stop={item().stop} data-diary-cell={item().cell}>
              <UI.Subheading>{item().heading}</UI.Subheading>
              <UI.Bold>{item().stamp}</UI.Bold>
              <For each={item().lines}>{(line) => <UI.Paragraph>{line}</UI.Paragraph>}</For>
              <Impression stop={item().stop} />
            </UI.Article>
          )}
        </Show>
      </UI.Section>
      <Show when={!first()}>
        <UI.Footer>
          <UI.Button
            data-diary-prev
            disabled={!selected()}
            aria-label={p.fr ? "Page précédente" : "Previous page"}
            onClick={() => turn(selected() - 1)}
          >
            <Icon name="back" />
          </UI.Button>
          <UI.Inline>
            {selected() + 1} / {pages.length}
          </UI.Inline>
          <UI.Button
            data-diary-next
            disabled={selected() >= pages.length - 1}
            aria-label={p.fr ? "Page suivante" : "Next page"}
            onClick={() => turn(selected() + 1)}
          >
            <Icon name="arrow" />
          </UI.Button>
        </UI.Footer>
      </Show>
    </UI.Dialog>
  )
}

export function CrossingLog(p: Props & { iconOnly?: boolean; disabled?: boolean }) {
  const [open, expand] = createSignal(false)
  let toggle!: HTMLButtonElement
  return (
    <>
      <UI.Button
        ref={toggle}
        class="log-toggle"
        data-diary
        aria-haspopup="dialog"
        disabled={p.disabled}
        aria-label={log.button[p.fr ? 1 : 0]}
        title={log.button[p.fr ? 1 : 0]}
        onClick={() => expand(true)}
      >
        <Icon name="story" size={18} />
        <Show when={!p.iconOnly}>{log.button[p.fr ? 1 : 0]}</Show>
      </UI.Button>
      <Show when={open()}>
        <Book
          game={p.game}
          fr={p.fr}
          close={() => {
            expand(false)
            toggle.focus({ preventScroll: true })
          }}
        />
      </Show>
    </>
  )
}
