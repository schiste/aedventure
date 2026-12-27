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
import "./crossing-log.css"

type Props = { fr: boolean; game: SimulationSnapshot }
type Copy = readonly [string, string]
type Entry = { stop?: number; cell?: number; heading: string; stamp: string; lines: string[] }

// Both the family map and the pocket diary quote the same words the Hero
// spoke on arrival. Seeing a hex through the Studio never writes a page.
function entries(p: Props): Entry[] {
  const copy = (line: Copy) => line[p.fr ? 1 : 0]
  const chapter = p.game.chapter!
  const trip = chapter.crossing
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
  for (const cell of chapter.diary) {
    const hex = p.game.hexes[cell]
    if (!hex) continue
    const site = chapter.region.sites.findIndex((s) => s.cell === cell)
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
        <article data-journal-stop={page.stop} data-diary-cell={page.cell}>
          <h4>
            {page.heading} · {page.stamp}
          </h4>
          <For each={page.lines}>{(line) => <p>{line}</p>}</For>
        </article>
      )}
    </For>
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
    <dialog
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
      <header>
        <h2 id={id}>{copy(log.title)}</h2>
        <button data-close-diary aria-label={copy(log.close)} onClick={p.close}>
          <Icon name="close" />
        </button>
      </header>
      <Show when={pages.length}>
        <nav>
          <button
            aria-pressed={first()}
            onClick={() => {
              earlier(true)
              body.scrollTop = 0
            }}
          >
            {copy(log.first)}
          </button>
          <button
            aria-pressed={!first()}
            onClick={() => {
              earlier(false)
              body.scrollTop = 0
            }}
          >
            {copy(log.second)}
          </button>
        </nav>
      </Show>
      <section ref={body} aria-live="polite">
        <small>{copy(log.year)}</small>
        <Show
          when={!first() && page()}
          fallback={
            <For each={FIRST_EXPEDITION}>
              {(item) => (
                <p>
                  <b>{item.time ?? copy(log.later)}</b> {copy(item.note)}
                </p>
              )}
            </For>
          }
        >
          {(item) => (
            <article data-journal-stop={item().stop} data-diary-cell={item().cell}>
              <h3>{item().heading}</h3>
              <b>{item().stamp}</b>
              <For each={item().lines}>{(line) => <p>{line}</p>}</For>
            </article>
          )}
        </Show>
      </section>
      <Show when={!first()}>
        <footer>
          <button
            data-diary-prev
            disabled={!selected()}
            aria-label={p.fr ? "Page précédente" : "Previous page"}
            onClick={() => turn(selected() - 1)}
          >
            <Icon name="back" />
          </button>
          <span>
            {selected() + 1} / {pages.length}
          </span>
          <button
            data-diary-next
            disabled={selected() >= pages.length - 1}
            aria-label={p.fr ? "Page suivante" : "Next page"}
            onClick={() => turn(selected() + 1)}
          >
            <Icon name="arrow" />
          </button>
        </footer>
      </Show>
    </dialog>
  )
}

export function CrossingLog(p: Props & { iconOnly?: boolean; disabled?: boolean }) {
  const [open, expand] = createSignal(false)
  let toggle!: HTMLButtonElement
  return (
    <>
      <button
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
      </button>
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
