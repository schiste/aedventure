import { preferences, changePreference, pace, changePace } from "./preferences"
import { createSignal, For, Match, onCleanup, onMount, Show, Switch } from "solid-js"
import { FALLBACK, SLOT, type useCampaign } from "./campaign"
import { inspect, PortableSave, type Preview } from "./portable"
import { Icon } from "./glyph"
import "./menu.css"

type Props = {
  campaign: ReturnType<typeof useCampaign>
  fr: boolean
  sound: boolean
  toggleLanguage: () => void
  toggleSound: () => void
  onMap: () => void
}

type Page = "root" | "slots" | "settings" | "admin" | "inventory" | "dev" | "controls"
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
  const history: Page[] = []
  function visit(next: Page, push = true) {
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
    if (push) history.push(page())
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
    } else if (page() !== "root") visit(history.pop() ?? "root", false)
    else if (!title()) c.resume()
  }
  onMount(() => {
    dialog.showModal()
    focus()
  })
  onCleanup(() => {
    dialog.close()
    // WebKit can leave the keyboard focus on the document after a
    // dialog is removed. Reacquire the current button after a scene change.
    queueMicrotask(() => {
      if (!document.querySelector("dialog[open]") && document.activeElement === document.body)
        document.querySelector<HTMLElement>("[data-game-menu=open]")?.focus({ preventScroll: true })
    })
  })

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
    if (page() === "inventory") return text("Belongings", "Sac du héros")
    if (page() === "dev") return text("Developer", "Développement")
    if (page() === "controls") return text("Controls", "Commandes")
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
      onClick={(e) => {
        if (e.target === dialog && !title() && !pending()) back()
      }}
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
                <div class="menu-choices" classList={{ paused: !title() }}>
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
                  <Show when={!title()}>
                    <button data-menu="inventory" onClick={() => visit("inventory")}>
                      {text("Belongings", "Sac du héros")}
                      <Icon name="map" />
                    </button>
                  </Show>
                  <button data-menu="settings" onClick={() => visit("settings")}>
                    {text("Settings", "Options")}
                    <Icon name="harmonics" />
                  </button>
                  <Show when={!title()}>
                    <button data-menu="controls" onClick={() => visit("controls")}>
                      {text("Controls", "Commandes")}
                      <Icon name="hero" />
                    </button>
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
                <Show when={!title()}>
                  <nav class="menu-quick">
                    <button
                      data-tool="language"
                      onClick={() => {
                        p.toggleLanguage()
                        c.resume()
                      }}
                    >
                      {text("Français", "English")}
                    </button>
                    <button
                      data-tool="sound"
                      aria-label={text("Sound", "Son")}
                      aria-pressed={p.sound}
                      onClick={() => {
                        p.toggleSound()
                        c.resume()
                      }}
                    >
                      <Icon name={p.sound ? "sound" : "muted"} />
                    </button>
                    <button data-menu="admin" onClick={() => visit("admin")}>
                      Admin
                    </button>
                    <button data-menu="dev" onClick={() => visit("dev")}>
                      Dev
                    </button>
                  </nav>
                </Show>
                <Show when={c.error()}>
                  <p role="alert">
                    {text(
                      "Could not read the current game. Try a saved copy.",
                      "Impossible de lire la partie. Essaie une sauvegarde.",
                    )}
                  </p>
                </Show>
              </Match>
              <Match when={page() === "inventory"}>
                <Show when={c.snapshot()?.chapter}>
                  {(chapter) => (
                    <>
                      <div class="menu-options">
                        <Show when={chapter().inventory.includes("item.lindquist_map")}>
                          <button data-paper onClick={p.onMap} aria-haspopup="dialog">
                            <span>
                              {text("The Lindquist map", "La carte Lindquist")}
                              <small>
                                {text(
                                  "Family map of the road from Bresme",
                                  "La route de la Bresme tracée par ta famille",
                                )}
                              </small>
                            </span>
                            <Icon name="map" />
                          </button>
                        </Show>
                      </div>
                      <Show when={chapter().discovery}>
                        {(book) => (
                          <dl class="menu-status">
                            <Show when={book().lamp}>
                              <dt>{text("Lamp", "Lampe")}</dt>
                              <dd>1</dd>
                            </Show>
                            <Show when={book().key}>
                              <dt>{text("Key", "Clé")}</dt>
                              <dd>1</dd>
                            </Show>
                            <dt>{text("Timber", "Bois")}</dt>
                            <dd>{book().timber}</dd>
                            <dt>{text("Wire", "Fil")}</dt>
                            <dd>{book().wire}</dd>
                            <dt>{text("Charts", "Relevés")}</dt>
                            <dd>{book().charts}</dd>
                          </dl>
                        )}
                      </Show>
                    </>
                  )}
                </Show>
              </Match>
              <Match when={page() === "controls"}>
                <div class="menu-guide">
                  <h2>{text("Walking", "Marche")}</h2>
                  <p>
                    {text(
                      "Tap a neighbouring hex or use the arrow keys. Press two arrows together for a diagonal. Each 3 km step takes an hour in the world.",
                      "Touche une case voisine ou utilise les flèches. Deux flèches ensemble donnent une diagonale. Chaque pas de 3 km prend une heure de jeu.",
                    )}
                  </p>
                  <p>
                    {text(
                      "Until Studio Echo, follow the roads on your family map. Auto-walk follows the shortest route. Stop at a fork to take a detour.",
                      "Avant le Studio Echo, suis les routes de la vieille carte. La marche auto prend le chemin le plus court. Arrête-toi à un carrefour pour faire un détour.",
                    )}
                  </p>
                  <h2>{text("Exploration", "Exploration")}</h2>
                  <p>
                    {text(
                      "Drag to move the map. Pinch or scroll to zoom. After arrival, hold a hex to inspect it or press I to change modes. Zoom in to find local sites.",
                      "Fais glisser la carte. Pince ou utilise la molette pour zoomer. Après ton arrivée, appuie longuement pour observer une case ou utilise I pour changer de mode. Zoome pour trouver les lieux.",
                    )}
                  </p>
                  <p>
                    {text(
                      "Faded places are memories. The Studio keeps watch over its six neighbours. Check the mint boundary for Bubble protection.",
                      "Les cases pâles sont tes souvenirs. Le Studio veille sur ses six voisines. Le contour vert indique la protection de la Bulle.",
                    )}
                  </p>
                </div>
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
                  <details class="menu-mix">
                    <summary>{text("Volume & music", "Volume et musique")}</summary>
                    <For each={["masterVolume", "musicVolume", "sfxVolume"] as const}>
                      {(id) => (
                        <label>
                          {id === "masterVolume"
                            ? text("Overall", "Général")
                            : id === "musicVolume"
                              ? text("Music", "Musique")
                              : text("Effects", "Effets")}
                          <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            data-mix={id}
                            value={preferences()[id] * 100}
                            onInput={(e) => changePreference({ [id]: e.currentTarget.valueAsNumber / 100 })}
                          />
                          <output>{Math.round(preferences()[id] * 100)}%</output>
                        </label>
                      )}
                    </For>
                    <button
                      data-menu="music"
                      aria-pressed={!preferences().musicMuted}
                      onClick={() => changePreference({ musicMuted: !preferences().musicMuted })}
                    >
                      {text("Music", "Musique")}
                      <b>{preferences().musicMuted ? text("Off", "Coupée") : text("On", "Activée")}</b>
                    </button>
                  </details>
                  <button data-menu="pace" onClick={changePace}>
                    {text("Walk time per hour", "Marche par heure de jeu")}
                    <b>{pace()} s</b>
                  </button>
                  <button
                    data-menu="motion"
                    aria-pressed={preferences().reducedMotion}
                    onClick={() => changePreference({ reducedMotion: !preferences().reducedMotion })}
                  >
                    {text("Reduce motion", "Réduire les animations")}
                    <b>{preferences().reducedMotion ? text("On", "Oui") : text("System", "Système")}</b>
                  </button>
                  <button
                    data-menu="reading"
                    onClick={() =>
                      changePreference({
                        textScale:
                          preferences().textScale >= 1.25 ? 1 : preferences().textScale >= 1.1 ? 1.25 : 1.1,
                      })
                    }
                  >
                    {text("Story text", "Texte du récit")}
                    <b>{Math.round(preferences().textScale * 100)}%</b>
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
                          "Skip the Studio tutorial after the walk",
                          "Passer le tutoriel du Studio après la marche",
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
                      <dt>{text("Exposure", "Exposition")}</dt>
                      <dd>{Math.round(state().heroSurvival.viralLoadRatio * 100)}%</dd>
                      <dt>{text("Game clock", "Horloge du jeu")}</dt>
                      <dd>{Math.floor(state().clockSeconds)} s</dd>
                      <dt>{text("Bubble ring", "Anneau de la Bulle")}</dt>
                      <dd>{state().bubble.stabilizedRing}</dd>
                      <dt>Cycle · {text("scene", "scène")}</dt>
                      <dd>
                        {state().chapter?.cycle} · {state().chapter?.scene}
                      </dd>
                      <dt>{text("Seen hexes", "Cases vues")}</dt>
                      <dd>
                        {state().discoveredCells.length} / {state().hexes.length}
                      </dd>
                      <dt>{text("Studio sight", "Vue du Studio")}</dt>
                      <dd>{state().chapter?.vision.studioRadius ?? "—"}</dd>
                      <dt>{text("Hero sight", "Vue du héros")}</dt>
                      <dd>{state().chapter?.vision.heroRadius}</dd>
                      <dt>{text("Autosave", "Sauvegarde auto")}</dt>
                      <dd>{c.saved() ? text("Saved", "À jour") : text("Pending", "En attente")}</dd>
                    </dl>
                  )}
                </Show>
                <div class="menu-options">
                  <button data-menu="recovery" onClick={() => visit("slots")}>
                    {text("Save recovery", "Récupération")}
                    <Icon name="arrow" />
                  </button>
                  <button data-menu="dev" onClick={() => visit("dev")}>
                    {text("Developer", "Développement")}
                    <Icon name="arrow" />
                  </button>
                </div>
              </Match>
              <Match when={page() === "dev"}>
                <Show when={c.snapshot()}>
                  {(state) => (
                    <div class="menu-diagnostics">
                      <p>
                        {text(
                          "Worker events · newest first",
                          "Événements du moteur · plus récents en premier",
                        )}
                      </p>
                      <pre>{c.events().join("\n")}</pre>
                      <For each={["crossing", "vision", "discovery", "field", "region"] as const}>
                        {(name) => (
                          <details>
                            <summary>{name}</summary>
                            <pre>{JSON.stringify(state().chapter?.[name], null, 2)}</pre>
                          </details>
                        )}
                      </For>
                    </div>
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
                <PortableSave fr={p.fr} replace={c.replace} inMenu canDownload={c.started()} />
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
