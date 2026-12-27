import { createSignal, For, Match, onCleanup, onMount, Show, Switch } from "solid-js"
import { FALLBACK, SLOT, type useCampaign } from "./campaign"
import { inspect, type Preview } from "./portable"
import { Icon } from "./glyph"
import "./menu.css"

type Props = {
  campaign: ReturnType<typeof useCampaign>
  fr: boolean
  sound: boolean
  toggleLanguage: () => void
  toggleSound: () => void
}

type Page = "root" | "slots" | "settings" | "admin"
type Slot = { key: string; raw: string | null; name: string; at?: number }
type Pending =
  | { kind: "new" }
  | { kind: "save"; slot: Slot; name: string }
  | { kind: "load"; slot: Slot; preview: Preview }

const manual = (i: number) => SLOT + ".manual." + i
function read(key: string): Slot {
  const raw = localStorage.getItem(key)
  // Treat slot headers only as labels. Loading always checks the underlying
  // chapter in an isolated worker, even for our own previous-save backup.
  if (raw) {
    try {
      const record = JSON.parse(raw)
      if (Number.isSafeInteger(record.at) && typeof record.payload === "string")
        return {
          key,
          raw,
          name: typeof record.name === "string" ? record.name.slice(0, 40) : "",
          at: record.at,
        }
    } catch {
      /* Leave a damaged slot visible and replaceable. */
    }
  }
  return { key, raw, name: "" }
}

export function GameMenu(p: Props) {
  return (
    <Show when={p.campaign.menu()}>
      <Menu {...p} />
    </Show>
  )
}

function Menu(p: Props) {
  const c = p.campaign
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const title = () => c.menu() === "title"
  const [page, show] = createSignal<Page>("root")
  const [slots, list] = createSignal<Slot[]>([])
  const [previous, backup] = createSignal<Slot>()
  const [pending, ask] = createSignal<Pending>()
  const [busy, working] = createSignal(false)
  const [notice, say] = createSignal("")
  let dialog!: HTMLDialogElement
  let opener: HTMLElement | null = null
  const date = (at: number) =>
    new Date(at).toLocaleString(p.fr ? "fr-FR" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  const focus = (el?: HTMLElement | null) => {
    dialog.scrollTop = 0
    queueMicrotask(() =>
      (el?.isConnected
        ? el
        : dialog.querySelector<HTMLElement>(pending() ? "[data-menu=cancel]" : "h1")
      )?.focus({
        preventScroll: true,
      }),
    )
  }
  const problem = () =>
    say(
      text(
        "Could not save on this device. Check available storage.",
        "Échec de la sauvegarde. Vérifie l’espace disponible.",
      ),
    )
  const refresh = () => {
    list([1, 2, 3].map((i) => read(manual(i))))
    backup(read(FALLBACK))
  }
  function visit(next: Page) {
    if (busy()) return
    say("")
    if (next === "slots") {
      try {
        refresh()
      } catch {
        problem()
        return
      }
    }
    show(next)
    focus()
  }
  function prompt(action: Pending) {
    say("")
    opener = document.activeElement as HTMLElement | null
    ask(action)
    focus()
  }
  function back() {
    if (busy()) return
    if (pending()) {
      ask(undefined)
      say("")
      focus(opener)
    } else if (page() === "admin") visit("settings")
    else if (page() !== "root") visit("root")
    else if (!title()) c.resume()
  }
  onMount(() => {
    dialog.showModal()
    focus()
  })
  onCleanup(() => dialog.close())

  // Compare before writing to catch an edit made by another tab while the
  // confirmation was open. A failed operation leaves the active game mounted.
  const unchanged = (slot: Slot) => {
    if (localStorage.getItem(slot.key) === slot.raw) return true
    ask(undefined)
    refresh()
    say(text("That slot changed. Pick it again.", "Cette sauvegarde a changé. Sélectionne-la à nouveau."))
    focus()
    return false
  }
  async function check(slot: Slot) {
    if (busy() || slot.raw === null) return
    working(true)
    say("")
    try {
      const preview = await inspect(slot.raw)
      if (unchanged(slot)) prompt({ kind: "load", slot, preview })
    } catch {
      say(text("Unreadable save. Your game is unchanged.", "Sauvegarde illisible. Ta partie est intacte."))
    } finally {
      working(false)
    }
  }
  async function commit(action: Pending) {
    if (busy()) return
    say("")
    working(true)
    try {
      if (c.started() && !(await c.checkpoint())) throw new Error("checkpoint")
      if (action.kind === "new") {
        const opening = await inspect({ newGame: true, quick: c.skipRecap() })
        c.replace(opening.data, true)
        return
      }
      if (!unchanged(action.slot)) return
      if (action.kind === "save") {
        const raw = localStorage.getItem(SLOT)
        if (!raw) throw new Error("missing save")
        localStorage.setItem(action.slot.key, JSON.stringify({ ...JSON.parse(raw), name: action.name }))
        refresh()
        ask(undefined)
        say(text("Saved", "Sauvegarde créée") + " · " + action.name)
        focus()
      } else {
        // A named checkpoint restores that moment. It does not award idle
        // income for the time this file spent on the shelf.
        c.replace(JSON.stringify({ at: Date.now(), payload: JSON.parse(action.preview.data).payload }))
      }
    } catch {
      problem()
    } finally {
      working(false)
    }
  }
  const start = () => {
    if (localStorage.getItem(SLOT) !== null) prompt({ kind: "new" })
    else c.begin()
  }
  const heading = () => {
    if (pending()?.kind === "new") return text("Start a new game?", "Nouvelle partie ?")
    if (pending()?.kind === "load") return text("Load this save?", "Charger cette partie ?")
    if (pending()?.kind === "save") return text("Save this game?", "Sauvegarder cette partie ?")
    if (page() === "slots") return text("Saved games", "Sauvegardes")
    if (page() === "settings") return text("Settings", "Options")
    if (page() === "admin") return text("Admin", "Administration")
    return title() ? "Aedventure" : text("Game menu", "Menu du jeu")
  }
  const home = () => page() === "root" && !pending()
  const labels = () => text("Previous autosave", "Sauvegarde auto précédente")
  return (
    <dialog
      ref={dialog}
      class="campaign-menu"
      data-game-menu={c.menu()}
      classList={{ front: title() && home() }}
      aria-labelledby="menu-heading"
      aria-busy={busy()}
      onCancel={(e) => {
        e.preventDefault()
        back()
      }}
    >
      <div class="menu-sheet">
        <header>
          <Show when={!home() && !pending()}>
            <button type="button" class="menu-back" data-menu="back" onClick={back} disabled={busy()}>
              <Icon name="back" />
              {text("Back", "Retour")}
            </button>
          </Show>
          <Show when={home()}>
            <div class="menu-kicker">
              <Icon name="crystal" size={20} />
              {text("Chapter I", "Chapitre I")} · Touraine
            </div>
          </Show>
          <h1 id="menu-heading" tabindex="-1">
            {heading()}
          </h1>
          <Show when={home() && title()}>
            <p class="menu-subtitle">{text("The First Resonance", "La Première Résonance")}</p>
          </Show>
        </header>
        <Show
          when={pending()}
          keyed
          fallback={
            <Switch>
              <Match when={page() === "root"}>
                <div class="menu-choices">
                  <Show when={c.started()}>
                    <button class="menu-primary" data-menu="resume" onClick={c.resume}>
                      {text("Resume", "Reprendre")}
                      <Icon name="arrow" />
                    </button>
                  </Show>
                  <button
                    data-menu="new"
                    classList={{ "menu-primary": !c.started() }}
                    disabled={!c.started() && !c.prepared() && !c.error()}
                    onClick={start}
                  >
                    {text("New game", "Nouvelle partie")}
                    <Icon name={c.started() ? "route" : "arrow"} />
                  </button>
                  <button data-menu="slots" onClick={() => visit("slots")}>
                    {c.started()
                      ? text("Save & load", "Sauvegarder et charger")
                      : text("Load game", "Charger une partie")}
                    <Icon name="reels" />
                  </button>
                  <button data-menu="settings" onClick={() => visit("settings")}>
                    {text("Settings", "Options")}
                    <Icon name="harmonics" />
                  </button>
                  <Show when={!title()}>
                    <button
                      data-menu="main"
                      onClick={() => {
                        c.main()
                        focus()
                      }}
                    >
                      {text("Main menu", "Menu principal")}
                      <Icon name="studio" />
                    </button>
                  </Show>
                </div>
                <Show when={c.error()}>
                  <p role="alert">
                    {text(
                      "Could not read the current game. Try a saved copy.",
                      "Impossible de lire la partie. Essaie une sauvegarde.",
                    )}
                  </p>
                </Show>
              </Match>
              <Match when={page() === "settings"}>
                <div class="menu-options">
                  <button data-menu="language" onClick={p.toggleLanguage}>
                    {text("Language", "Langue")}
                    <b>{text("English", "Français")}</b>
                  </button>
                  <button
                    data-menu="sound"
                    disabled={!c.snapshot()}
                    aria-pressed={p.sound}
                    onClick={p.toggleSound}
                  >
                    {text("Sound", "Son")}
                    <b>
                      <Icon name={p.sound ? "sound" : "muted"} />
                      {p.sound ? text("On", "Activé") : text("Off", "Coupé")}
                    </b>
                  </button>
                  <button
                    data-menu="recap"
                    aria-pressed={c.skipRecap()}
                    onClick={() => {
                      try {
                        c.setSkipRecap(!c.skipRecap())
                        say("")
                      } catch {
                        problem()
                      }
                    }}
                  >
                    <span>
                      {text("Quick start", "Démarrage rapide")}
                      <small>
                        {text(
                          "Skip the recap and Studio tutorial on new games",
                          "Passer le résumé et le tutoriel du Studio au début de chaque nouvelle partie",
                        )}
                      </small>
                    </span>
                    <b>{c.skipRecap() ? text("On", "Activé") : text("Off", "Désactivé")}</b>
                  </button>
                  <button data-menu="admin" onClick={() => visit("admin")}>
                    {text("Admin", "Administration")}
                    <Icon name="arrow" />
                  </button>
                </div>
              </Match>
              <Match when={page() === "admin"}>
                <p>
                  {text(
                    "Display only, for this session. Travel and discovery rules stay in force.",
                    "Affichage local pour cette session. Les règles de déplacement et de découverte restent en vigueur.",
                  )}
                </p>
                <div class="menu-options">
                  <button
                    data-menu="reveal"
                    aria-pressed={c.reveal()}
                    onClick={() => c.setReveal(!c.reveal())}
                  >
                    {text("Reveal map", "Révéler la carte")}
                    <b>{c.reveal() ? text("On", "Activé") : text("Off", "Désactivé")}</b>
                  </button>
                </div>
                <Show when={c.snapshot()}>
                  {(state) => (
                    <dl class="menu-status">
                      <dt>{text("Hero", "Héros")}</dt>
                      <dd>
                        {state().heroMap.q}, {state().heroMap.r}
                      </dd>
                      <dt>{text("Game clock", "Horloge du jeu")}</dt>
                      <dd>{Math.floor(state().clockSeconds)} s</dd>
                      <dt>{text("Bubble ring", "Anneau de la Bulle")}</dt>
                      <dd>{state().bubble.stabilizedRing}</dd>
                      <dt>Cycle · {text("scene", "scène")}</dt>
                      <dd>
                        {state().chapter?.cycle} · {state().chapter?.scene}
                      </dd>
                      <dt>{text("Autosave", "Sauvegarde auto")}</dt>
                      <dd>{c.saved() ? text("Saved", "À jour") : text("Pending", "En attente")}</dd>
                    </dl>
                  )}
                </Show>
              </Match>
              <Match when={page() === "slots"}>
                <p>
                  {text(
                    "Three slots on this device. Loading returns you to the saved moment.",
                    "Trois emplacements sur cet appareil. La partie reprend à l’instant sauvegardé.",
                  )}
                </p>
                <div class="menu-slots">
                  <For each={slots()}>
                    {(slot, index) => {
                      const n = index() + 1
                      const label = text("Save ", "Partie ") + n
                      let field!: HTMLInputElement
                      return (
                        <div data-slot={n}>
                          <label>
                            {label} ·{" "}
                            {slot.raw === null
                              ? text("Empty", "Vide")
                              : slot.at === undefined
                                ? text("Unreadable", "Illisible")
                                : date(slot.at)}
                            <input
                              ref={field}
                              type="text"
                              maxlength={40}
                              aria-label={text("Name of save ", "Nom de la partie ") + n}
                              value={slot.name}
                              placeholder={label}
                              disabled={!c.started() || busy()}
                            />
                          </label>
                          <div>
                            <Show when={c.started()}>
                              <button
                                data-save-slot={n}
                                disabled={busy()}
                                onClick={() =>
                                  prompt({ kind: "save", slot, name: field.value.trim() || label })
                                }
                              >
                                {text("Save", "Sauvegarder")}
                              </button>
                            </Show>
                            <button
                              data-load-slot={n}
                              disabled={busy() || slot.raw === null}
                              onClick={() => check(slot)}
                            >
                              {text("Load", "Charger")}
                            </button>
                          </div>
                        </div>
                      )
                    }}
                  </For>
                </div>
                <Show when={previous()?.raw != null}>
                  <button
                    data-menu="previous"
                    class="menu-back"
                    disabled={busy()}
                    onClick={() => check(previous()!)}
                  >
                    <Icon name="back" />
                    {labels()}
                  </button>
                </Show>
              </Match>
            </Switch>
          }
        >
          {(action) => (
            <>
              <Switch>
                <Match when={action.kind === "save" && action}>
                  {(save) => (
                    <p>
                      {save().slot.raw === null
                        ? text("Save in ", "Enregistrer dans ")
                        : text("Overwrite this slot with ", "Remplacer cette sauvegarde par ")}
                      <strong>{save().name}</strong>
                      {text("?", " ?")}
                    </p>
                  )}
                </Match>
                <Match when={action.kind === "load" && action}>
                  {(load) => (
                    <p>
                      <strong>
                        {load().slot.name ||
                          (load().slot.key === FALLBACK ? labels() : text("Saved game", "Partie"))}
                      </strong>
                      <br />
                      Cycle {load().preview.hero.cycle} · {date(load().preview.date.getTime())}
                    </p>
                  )}
                </Match>
              </Switch>
              <Show when={action.kind !== "save" && c.started()}>
                <p>
                  {text(
                    "Your current game will replace the previous autosave. Named saves stay intact.",
                    "Ta partie actuelle remplacera la sauvegarde auto précédente. Tes sauvegardes nommées resteront intactes.",
                  )}
                </p>
              </Show>
              <div class="menu-confirm">
                <button data-menu="cancel" disabled={busy()} onClick={back}>
                  {text("Cancel", "Annuler")}
                </button>
                <button data-menu="confirm" disabled={busy()} onClick={() => commit(action)}>
                  {action.kind === "save"
                    ? text("Save", "Sauvegarder")
                    : action.kind === "load"
                      ? text("Load", "Charger")
                      : text("New game", "Nouvelle partie")}
                </button>
              </div>
            </>
          )}
        </Show>
        <Show when={busy() || notice()}>
          <p role="status">{busy() ? text("Checking save…", "Vérification…") : notice()}</p>
        </Show>
      </div>
    </dialog>
  )
}
