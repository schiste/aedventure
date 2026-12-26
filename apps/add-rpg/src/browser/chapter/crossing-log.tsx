import { createSignal, createUniqueId, Index, Show } from "solid-js"
import {
  CROSSING_LOG as log,
  FIRST_EXPEDITION,
  SOLO_EXPEDITION,
  type Crossing,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import "./crossing-log.css"

// The first three-person expedition predates every save. The solo notes
// follow distinct visits, never the shorter trail or the Studio's unlock.
export function CrossingLog(p: { fr: boolean; crossing?: Crossing | null }) {
  const id = createUniqueId()
  let toggle!: HTMLButtonElement
  const [open, expand] = createSignal(false)
  const [solo, chooseSolo] = createSignal(false)
  const copy = (line: readonly [string, string]) => line[p.fr ? 1 : 0]
  const visits = () => p.crossing?.visited.filter((i) => SOLO_EXPEDITION[i]) ?? []
  const second = () => solo() && visits().length > 0
  return (
    <>
      <button
        ref={toggle}
        class="log-toggle"
        aria-label={copy(log.title)}
        aria-controls={id}
        aria-expanded={open()}
        onClick={() => expand(!open())}
      >
        <Icon name="story" size={16} />
        {copy(log.button)}
      </button>
      <section id={id} class="crossing-log" aria-label={copy(log.title)} hidden={!open()}>
        <Show when={open()}>
          <header>{copy(log.year)}</header>
          <Show when={visits().length} fallback={<h3>{copy(log.first)}</h3>}>
            <div class="log-pages">
              <button aria-pressed={!second()} onClick={() => chooseSolo(false)}>
                {copy(log.first)}
              </button>
              <button aria-pressed={second()} onClick={() => chooseSolo(true)}>
                {copy(log.second)} · {visits().length}
              </button>
            </div>
          </Show>
          <Show
            when={second()}
            fallback={
              <ol>
                <Index each={FIRST_EXPEDITION}>
                  {(item, i) => (
                    <li data-memory={i}>
                      <strong>{item().time ?? copy(log.later)}</strong>
                      <span>{copy(item().note)}</span>
                    </li>
                  )}
                </Index>
              </ol>
            }
          >
            <ol>
              <Index each={visits()}>
                {(site) => (
                  <li data-journal-stop={site()}>
                    <strong>{copy(SOLO_EXPEDITION[site()].place)}</strong>
                    <span>{copy(SOLO_EXPEDITION[site()].note)}</span>
                  </li>
                )}
              </Index>
            </ol>
            <Show when={p.crossing?.direct}>
              <footer>{copy(log.shortcut)}</footer>
            </Show>
          </Show>
          <button
            class="log-close"
            onClick={() => {
              expand(false)
              toggle.focus()
            }}
          >
            <Icon name="close" size={16} />
            {copy(log.close)}
          </button>
        </Show>
      </section>
    </>
  )
}
