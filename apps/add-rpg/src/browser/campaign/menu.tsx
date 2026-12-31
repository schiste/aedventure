import { revisions, rotate } from "./save-history"
import * as UI from "./design/elements"
import { preferences, changePreference, pace, changePace } from "./preferences"
import { createSignal, lazy, For, Match, onCleanup, onMount, Show, Switch } from "solid-js"
import type { useCampaign } from "./campaign"
import { FALLBACK, SLOT, readGameKey } from "./storage"
import { inspect, PortableSave, type Preview } from "./portable"
import { Bag } from "./kit"
import { Icon } from "./glyph"
import "./design/menu.css"

type Props = {
  campaign: ReturnType<typeof useCampaign>
  fr: boolean
  sound: boolean
  toggleLanguage: () => void
  toggleSound: () => void
  onMap: () => void
}

const Investigations = lazy(async () => ({default:(await import("./investigations")).Investigations}))
const HeroSheet=lazy(async()=>({default:(await import("./hero-sheet")).HeroSheet}))

const Guild=lazy(async()=>({default:(await import("./guild")).Guild}))

type Page = "guild" | "hero" | "root" | "slots" | "settings" | "admin" | "inventory" | "dev" | "controls"
type Slot = { key: string; raw: string | null; name: string; at?: number; current?:string|null }
type Pending =
  | { kind: "new" }
  | { kind: "save"; slot: Slot; name: string }
  | { kind: "load"; slot: Slot; preview: Preview }

const manual = (i: number) => SLOT + ".manual." + i
function read(key: string, raw = readGameKey(key)): Slot {
  // Treat slot headers only as labels. Loading always checks the underlying
  // campaign in an isolated worker, even for our own previous-save backup.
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
  const directBag = c.menu() === "bag"
  const [page, show] = createSignal<Page>(directBag ? "inventory" : "root")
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
    } else if (directBag&&page()==="inventory") c.resume()
    else if (page() !== "root") visit(history.pop() ?? "root", false)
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
        document
          .querySelector<HTMLElement>(
            directBag ? (c.bagItem() ? "[data-quick-slot]" : "[data-bag]") : "[data-game-menu=open]",
          )
          ?.focus({ preventScroll: true })
    })
  })

  // Compare before writing to catch an edit made by another tab while the
  // confirmation was open. A failed operation leaves the active game mounted.
  const unchanged = (slot: Slot) => {
    if (readGameKey(slot.key) === (slot.current === undefined ? slot.raw : slot.current)) return true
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
  function Copies(props:{slot:Slot; index:number}) {
    const [data, setData] = createSignal<Awaited<ReturnType<typeof revisions>>>()
    const [failed, setFailed] = createSignal(false)
    function load(){
      setFailed(false)
      revisions(props.slot.key).then(setData,()=>setFailed(true))
    }
    return <UI.Disclosure class="save-copies" data-history={props.index}
      onToggle={e=>{ if(e.currentTarget.open)load() }}>
      <UI.Summary>{text("Earlier saves & recovery","Historique et récupération")}</UI.Summary>
      <Show when={!failed()} fallback={<UI.Note>{text("History unavailable on this device.","Historique indisponible sur cet appareil.")}</UI.Note>}>
        <Show when={data()}>{rows=>
          <Show when={rows().length} fallback={<UI.Note>{text("No copies yet.","Aucune copie pour le moment.")}</UI.Note>}>
            <UI.Note>{text("Three earlier versions and two checked copies at most. Each opens a preview.","Trois versions précédentes et deux copies vérifiées au maximum. Chaque copie ouvre un aperçu.")}</UI.Note>
            <For each={rows()}>{row=>{
              const copy = {...read(props.slot.key,row.raw),current:props.slot.raw}
              return <UI.Button data-copy={props.index} data-checked={row.verified} data-revision={row.backup}
                disabled={busy()} onClick={()=>check(copy)}>
                <Icon name={row.verified?"save":"back"} size={16}/>
                <UI.Inline>
                 <UI.Strong>{copy.name || text("Saved game","Partie")}</UI.Strong>
                 <UI.Hint>{row.verified?text("Verified","Vérifiée"):text("Earlier version","Version précédente")} · {copy.at==null?text("Unreadable","Illisible"):date(copy.at)}</UI.Hint>
                </UI.Inline>
              </UI.Button>
            }}</For>
          </Show>
        }</Show>
      </Show>
    </UI.Disclosure>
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
        const raw = readGameKey(SLOT)
        if (!raw) throw new Error("missing save")
        const current = JSON.stringify({ ...JSON.parse(raw), name: action.name })
        // A copy earns its verified label only after an isolated import.
        // An unavailable or full history store cannot disable the named slot.
        const checked = await inspect(current).then(() => current, () => null)
        if (!unchanged(action.slot)) return
        localStorage.setItem(action.slot.key, current)
        const archived = await rotate(action.slot.key, action.slot.raw, checked).then(() => !!checked, () => false)
        refresh()
        ask(undefined)
        say((archived ? text("Saved", "Sauvegarde créée") : text("Saved on this device. Verified history unavailable.", "Partie sauvegardée. Historique vérifié indisponible.")) + " · " + action.name)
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
    if (c.downloadFailed()) return location.reload()
    if (readGameKey(SLOT) !== null) prompt({ kind: "new" })
    else c.begin()
  }
  const heading = () => {
    if (pending()?.kind === "new") return text("Start a new game?", "Nouvelle partie ?")
    if (pending()?.kind === "load") return text("Load this save?", "Charger cette partie ?")
    if (pending()?.kind === "save") return text("Save this game?", "Sauvegarder cette partie ?")
    if (page() === "guild") return text("Relay guild","Guilde des relais")
    if (page() === "slots") return text("Saved games", "Sauvegardes")
    if (page() === "hero") return text("Hero","Héros")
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
    <UI.Dialog
      ref={dialog}
      class="campaign-menu"
      data-game-menu={c.menu()}
      data-menu-page={page()}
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
      <UI.Group class="menu-sheet">
        <UI.Header>
          <Show when={!home() && !pending()}>
            <UI.Button type="button" class="menu-back" data-menu="back" onClick={back} disabled={busy()}>
              <Icon name="back" />
              {directBag && page()==="inventory" ? text("Close", "Fermer") : text("Back", "Retour")}
            </UI.Button>
          </Show>
          <Show when={home()}>
            <UI.Group class="menu-kicker">
              <Icon name="crystal" size={20} />
              Touraine
            </UI.Group>
          </Show>
          <UI.Title id="menu-heading" tabindex="-1">
            {heading()}
          </UI.Title>
          <Show when={home() && title()}>
            <UI.Paragraph class="menu-subtitle">
              {text("The First Resonance", "La Première Résonance")}
            </UI.Paragraph>
          </Show>
        </UI.Header>
        <Show
          when={pending()}
          keyed
          fallback={
            <Switch>
              <Match when={page() === "root"}>
                <UI.Group class="menu-choices" classList={{ paused: !title() }}>
                  <Show when={c.started()}>
                    <UI.Button class="menu-primary" data-menu="resume" onClick={c.resume}>
                      {text("Resume", "Reprendre")}
                      <Icon name="arrow" />
                    </UI.Button>
                  </Show>
                  <Show when={!c.shared} fallback={<>
                    <Show when={!c.error()}><UI.Button data-menu="guild" onClick={()=>{c.refreshGuild();visit("guild")}}>{text("Relay guild","Guilde des relais")}</UI.Button></Show>
                    <UI.Button data-menu="local" onClick={()=>location.assign(location.pathname)}>{text("Return to local game","Retour à la partie locale")}</UI.Button>
                  </>}>
                  <UI.Button
                    data-menu="new"
                    classList={{ "menu-primary": !c.started() }}
                    disabled={!c.started() && !c.prepared() && !c.error()}
                    onClick={start}
                  >
                    {c.downloadFailed() ? text("Retry", "Réessayer") : text("New game", "Nouvelle partie")}
                    <Icon name={c.started() ? "route" : "arrow"} />
                  </UI.Button>
                  <UI.Button data-menu="slots" onClick={() => visit("slots")}>
                    {c.started()
                      ? text("Save & load", "Sauvegarder et charger")
                      : text("Load game", "Charger une partie")}
                    <Icon name="reels" />
                  </UI.Button>
                  </Show>
                  <Show when={!title()}>
                    <UI.Button data-menu="inventory" onClick={() => visit("inventory")}>
                      {text("Belongings", "Sac du héros")}
                      <Icon name="map" />
                    </UI.Button>
                  </Show>
                  <UI.Button data-menu="settings" onClick={() => visit("settings")}>
                    {text("Settings", "Options")}
                    <Icon name="harmonics" />
                  </UI.Button>
                  <Show when={!title()}>
                    <UI.Button data-menu="controls" onClick={() => visit("controls")}>
                      {text("Controls", "Commandes")}
                      <Icon name="hero" />
                    </UI.Button>
                    <UI.Button
                      data-menu="main"
                      onClick={() => {
                        c.main()
                        focus()
                      }}
                    >
                      {text("Main menu", "Menu principal")}
                      <Icon name="studio" />
                    </UI.Button>
                  </Show>
                </UI.Group>
                <Show when={!title()}>
                  <UI.Navigation class="menu-quick">
                    <UI.Button
                      data-tool="language"
                      onClick={() => {
                        p.toggleLanguage()
                        c.resume()
                      }}
                    >
                      {text("Français", "English")}
                    </UI.Button>
                    <UI.Button
                      data-tool="sound"
                      aria-label={text("Sound", "Son")}
                      aria-pressed={p.sound}
                      onClick={() => {
                        p.toggleSound()
                        c.resume()
                      }}
                    >
                      <Icon name={p.sound ? "sound" : "muted"} />
                    </UI.Button>
                    <Show when={!c.shared}><UI.Button data-menu="admin" onClick={() => visit("admin")}>
                      Admin
                    </UI.Button>
                    <UI.Button data-menu="dev" onClick={() => visit("dev")}>
                      Dev
                    </UI.Button></Show>
                  </UI.Navigation>
                </Show>
                <Show when={c.error()}>
                  <UI.Paragraph role="alert">
                    {c.shared ? text("Shared camp unavailable. Reload your invitation.","Camp partagé indisponible. Recharge ton invitation.") : c.downloadFailed() ? text(
                      "The download stopped. Check your connection and retry.",
                      "Téléchargement interrompu. Vérifie ta connexion et réessaie.",
                    ) : text(
                      "Could not read the current game. Try a saved copy.",
                      "Impossible de lire la partie. Essaie une sauvegarde.",
                    )}
                  </UI.Paragraph>
                </Show>
              </Match>
              <Match when={page()==="hero"&&c.snapshot()?.career}>
                <HeroSheet game={c.snapshot()!} fr={p.fr} send={c.choose}/>
              </Match>
              <Match when={page() === "inventory"}>
                <Show when={c.snapshot()?.campaign}>
                  <Show when={c.snapshot()?.career}>
                    <UI.Button data-menu="hero" class="hero-tab" onClick={()=>visit("hero")}>
                      <Icon name="hero" size={18}/>{text("Hero · Skills & roles","Héros · Talents et rôles")}
                      <Icon name="arrow" size={17}/>
                    </UI.Button>
                  </Show>
                  <Show when={c.snapshot()?.horizon?.frontier || c.snapshot()?.campaign?.horizon?.frontier?.pages || c.snapshot()?.campaign?.horizon?.records.some(r => r.solved)}>
                    <Investigations game={c.snapshot()!} fr={p.fr} send={(horizon)=>c.choose({horizon})}/>
                  </Show>
                  <Bag
                    game={c.snapshot()!}
                    fr={p.fr}
                    onMap={p.onMap}
                    inspect={directBag ? c.bagItem() : undefined}
                  />
                </Show>
              </Match>
              <Match when={page() === "controls"}>
                <UI.Group class="menu-guide">
                  <UI.Heading>{text("Walking", "Marche")}</UI.Heading>
                  <UI.Paragraph>
                    {text(
                      "Click a hex, then choose Walk beside it or below the story. Arrow keys move one step. Press two together for a diagonal.",
                      "Choisis une case, puis clique sur « Marcher » à côté ou sous le récit. Les flèches font avancer d’un pas. Combine deux flèches pour une diagonale.",
                    )}
                  </UI.Paragraph>
                  <UI.Paragraph>
                    {text(
                      "Leave the grotto, then follow the six red marks on the Lindquist map. You can leave the road once you reach Studio Echo.",
                      "Sors de la grotte, puis suis les six marques rouges de la carte Lindquist. Tu pourras quitter la route à ton arrivée au Studio Echo.",
                    )}
                  </UI.Paragraph>
                  <UI.Heading>Exploration</UI.Heading>
                  <UI.Paragraph>
                    {text(
                      "Drag to move the map. Pinch or scroll to zoom. After arrival, press I to inspect with the arrow keys. Zoom in to find local sites.",
                      "Fais glisser la carte. Pince ou utilise la molette pour zoomer. Après ton arrivée, appuie sur I pour explorer avec les flèches. Zoome pour trouver les lieux.",
                    )}
                  </UI.Paragraph>
                  <UI.Paragraph>
                    {text(
                      "Faded places are memories. The Studio keeps watch over its six neighbours. Check the mint boundary for Bubble protection.",
                      "Les cases pâles sont tes souvenirs. Le Studio veille sur ses six voisines. Le contour vert indique la protection de la Bulle.",
                    )}
                  </UI.Paragraph>
                </UI.Group>
              </Match>
              <Match when={page() === "settings"}>
                <UI.Group class="menu-options">
                  <UI.Button data-menu="language" onClick={p.toggleLanguage}>
                    {text("Language", "Langue")}
                    <UI.Bold>{text("English", "Français")}</UI.Bold>
                  </UI.Button>
                  <UI.Button
                    data-menu="sound"
                    disabled={!c.snapshot()}
                    aria-pressed={p.sound}
                    onClick={p.toggleSound}
                  >
                    {text("Sound", "Son")}
                    <UI.Bold>
                      <Icon name={p.sound ? "sound" : "muted"} />
                      {p.sound ? text("On", "Activé") : text("Off", "Coupé")}
                    </UI.Bold>
                  </UI.Button>
                  <UI.Disclosure class="menu-mix">
                    <UI.Summary>{text("Volume & music", "Volume et musique")}</UI.Summary>
                    <For each={["masterVolume", "musicVolume", "sfxVolume"] as const}>
                      {(id) => (
                        <UI.Label>
                          {id === "masterVolume"
                            ? text("Overall", "Général")
                            : id === "musicVolume"
                              ? text("Music", "Musique")
                              : text("Effects", "Effets")}
                          <UI.Input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            data-mix={id}
                            value={preferences()[id] * 100}
                            onInput={(e) => changePreference({ [id]: e.currentTarget.valueAsNumber / 100 })}
                          />
                          <UI.Output>{Math.round(preferences()[id] * 100)}%</UI.Output>
                        </UI.Label>
                      )}
                    </For>
                    <UI.Button
                      data-menu="music"
                      aria-pressed={!preferences().musicMuted}
                      onClick={() => changePreference({ musicMuted: !preferences().musicMuted })}
                    >
                      {text("Music", "Musique")}
                      <UI.Bold>
                        {preferences().musicMuted ? text("Off", "Coupée") : text("On", "Activée")}
                      </UI.Bold>
                    </UI.Button>
                  </UI.Disclosure>
                  <UI.Button data-menu="pace" onClick={changePace}>
                    {text("Walk time per hour", "Marche par heure de jeu")}
                    <UI.Bold>{pace()} s</UI.Bold>
                  </UI.Button>
                  <UI.Button
                    data-menu="motion"
                    aria-pressed={preferences().reducedMotion}
                    onClick={() => changePreference({ reducedMotion: !preferences().reducedMotion })}
                  >
                    {text("Reduce motion", "Réduire les animations")}
                    <UI.Bold>
                      {preferences().reducedMotion ? text("On", "Oui") : text("System", "Système")}
                    </UI.Bold>
                  </UI.Button>
                  <UI.Button
                    data-menu="reading"
                    onClick={() =>
                      changePreference({
                        textScale:
                          preferences().textScale >= 1.25 ? 1 : preferences().textScale >= 1.1 ? 1.25 : 1.1,
                      })
                    }
                  >
                    {text("Story text", "Texte du récit")}
                    <UI.Bold>{Math.round(preferences().textScale * 100)}%</UI.Bold>
                  </UI.Button>
                  <UI.Button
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
                    <UI.Inline>
                      {text("Quick start", "Démarrage rapide")}
                      <UI.Hint>
                        {text(
                          "Skip Studio jobs and start with an active Crystal after the walk",
                          "Sauter les travaux du Studio et activer le Cristal dès l’arrivée",
                        )}
                      </UI.Hint>
                    </UI.Inline>
                    <UI.Bold>{c.skipRecap() ? text("On", "Activé") : text("Off", "Désactivé")}</UI.Bold>
                  </UI.Button>
                  <Show when={!c.shared}><UI.Button data-menu="admin" onClick={() => visit("admin")}>
                    {text("Admin", "Administration")}
                    <Icon name="arrow" />
                  </UI.Button></Show>
                </UI.Group>
              </Match>
              <Match when={page() === "guild" && c.shared}><Guild campaign={c} fr={p.fr}/></Match>
              <Match when={page() === "admin"}>
                <UI.Paragraph>
                  {text(
                    "Reveals terrain after you reach Studio Echo. Lasts for this session and leaves discoveries unchanged.",
                    "Révèle le terrain après ton arrivée au Studio Echo, pour cette session. Tes découvertes restent inchangées.",
                  )}
                </UI.Paragraph>
                <UI.Group class="menu-options">
                  <UI.Button
                    data-menu="reveal"
                    aria-pressed={c.reveal()}
                    onClick={() => c.setReveal(!c.reveal())}
                  >
                    {text("Reveal map", "Révéler la carte")}
                    <UI.Bold>{c.reveal() ? text("On", "Activé") : text("Off", "Désactivé")}</UI.Bold>
                  </UI.Button>
                </UI.Group>
                <Show when={c.snapshot()}>
                  {(state) => (
                    <UI.Ledger class="menu-status">
                      <UI.Term>{text("Hero", "Héros")}</UI.Term>
                      <UI.Value>
                        {state().heroMap.q}, {state().heroMap.r}
                      </UI.Value>
                      <UI.Term>{text("Exposure", "Exposition")}</UI.Term>
                      <UI.Value>{Math.round(state().heroSurvival.viralLoadRatio * 100)}%</UI.Value>
                      <UI.Term>{text("Game clock", "Horloge du jeu")}</UI.Term>
                      <UI.Value>{Math.floor(state().clockSeconds)} s</UI.Value>
                      <UI.Term>{text("Bubble ring", "Anneau de la Bulle")}</UI.Term>
                      <UI.Value>{state().bubble.stabilizedRing}</UI.Value>
                      <UI.Term>Cycle · {text("scene", "scène")}</UI.Term>
                      <UI.Value>
                        {state().campaign?.cycle} · {state().campaign?.scene}
                      </UI.Value>
                      <UI.Term>{text("Seen hexes", "Cases vues")}</UI.Term>
                      <UI.Value>
                        {state().discoveredCells.length} / {state().hexes.length}
                      </UI.Value>
                      <UI.Term>{text("Studio sight", "Vue du Studio")}</UI.Term>
                      <UI.Value>{state().campaign?.vision.studioRadius ?? "—"}</UI.Value>
                      <UI.Term>{text("Hero sight", "Vue du héros")}</UI.Term>
                      <UI.Value>{state().campaign?.vision.heroRadius}</UI.Value>
                      <UI.Term>{text("Autosave", "Sauvegarde auto")}</UI.Term>
                      <UI.Value>
                        {c.saved() ? text("Saved", "À jour") : text("Pending", "En attente")}
                      </UI.Value>
                    </UI.Ledger>
                  )}
                </Show>
                <UI.Group class="menu-options">
                  <UI.Button data-menu="recovery" onClick={() => visit("slots")}>
                    {text("Save recovery", "Récupération")}
                    <Icon name="arrow" />
                  </UI.Button>
                  <UI.Button data-menu="dev" onClick={() => visit("dev")}>
                    {text("Developer", "Développement")}
                    <Icon name="arrow" />
                  </UI.Button>
                </UI.Group>
              </Match>
              <Match when={page() === "dev"}>
                <Show when={c.snapshot()}>
                  {(state) => (
                    <UI.Group class="menu-diagnostics">
                      <UI.Paragraph>
                        {text(
                          "Worker events · newest first",
                          "Événements du moteur · plus récents en premier",
                        )}
                      </UI.Paragraph>
                      <UI.Code>{c.events().join("\n")}</UI.Code>
                      <For each={["crossing", "vision", "discovery", "field", "region"] as const}>
                        {(name) => (
                          <UI.Disclosure>
                            <UI.Summary>{name}</UI.Summary>
                            <UI.Code>{JSON.stringify(state().campaign?.[name], null, 2)}</UI.Code>
                          </UI.Disclosure>
                        )}
                      </For>
                    </UI.Group>
                  )}
                </Show>
              </Match>
              <Match when={page() === "slots"}>
                <UI.Paragraph>
                  {text(
                    "Three slots on this device. Loading returns you to the saved moment.",
                    "Trois emplacements sur cet appareil. La partie reprend à l’instant sauvegardé.",
                  )}
                </UI.Paragraph>
                <UI.Group class="menu-slots">
                  <For each={slots()}>
                    {(slot, index) => {
                      const n = index() + 1
                      const label = text("Save ", "Partie ") + n
                      let field!: HTMLInputElement
                      return (
                        <UI.Group data-slot={n}>
                          <UI.Label>
                            {label} ·{" "}
                            {slot.raw === null
                              ? text("Empty", "Vide")
                              : slot.at === undefined
                                ? text("Unreadable", "Illisible")
                                : date(slot.at)}
                            <UI.Input
                              ref={field}
                              type="text"
                              maxlength={40}
                              aria-label={text("Name of save ", "Nom de la partie ") + n}
                              value={slot.name}
                              placeholder={label}
                              disabled={!c.started() || busy()}
                            />
                          </UI.Label>
                          <UI.Group>
                            <Show when={c.started()}>
                              <UI.Button
                                data-save-slot={n}
                                disabled={busy()}
                                onClick={() =>
                                  prompt({ kind: "save", slot, name: field.value.trim() || label })
                                }
                              >
                                {text("Save", "Sauvegarder")}
                              </UI.Button>
                            </Show>
                            <UI.Button
                              data-load-slot={n}
                              disabled={busy() || slot.raw === null}
                              onClick={() => check(slot)}
                            >
                              {text("Load", "Charger")}
                            </UI.Button>
                          </UI.Group>
                          <Copies slot={slot} index={n}/>
                        </UI.Group>
                      )
                    }}
                  </For>
                </UI.Group>
                <Show when={previous()?.raw != null}>
                  <UI.Button
                    data-menu="previous"
                    class="menu-back"
                    disabled={busy()}
                    onClick={() => check(previous()!)}
                  >
                    <Icon name="back" />
                    {labels()}
                  </UI.Button>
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
                    <UI.Paragraph>
                      {save().slot.raw === null
                        ? text("Save in ", "Enregistrer dans ")
                        : text("Overwrite this slot with ", "Remplacer cette sauvegarde par ")}
                      <UI.Strong>{save().name}</UI.Strong>
                      {text("?", " ?")}
                    </UI.Paragraph>
                  )}
                </Match>
                <Match when={action.kind === "load" && action}>
                  {(load) => (
                    <UI.Paragraph>
                      <UI.Strong>
                        {load().slot.name ||
                          (load().slot.key === FALLBACK ? labels() : text("Saved game", "Partie"))}
                      </UI.Strong>
                      <UI.Break />
                      Cycle {load().preview.hero.cycle} · {date(load().preview.date.getTime())}
                    </UI.Paragraph>
                  )}
                </Match>
              </Switch>
              <Show when={action.kind !== "save" && c.started()}>
                <UI.Paragraph>
                  {text(
                    "Your current game will replace the previous autosave. Named saves stay intact.",
                    "Ta partie actuelle remplacera la sauvegarde auto précédente. Tes sauvegardes nommées resteront intactes.",
                  )}
                </UI.Paragraph>
              </Show>
              <UI.Group class="menu-confirm">
                <UI.Button data-menu="cancel" disabled={busy()} onClick={back}>
                  {text("Cancel", "Annuler")}
                </UI.Button>
                <UI.Button data-menu="confirm" disabled={busy()} onClick={() => commit(action)}>
                  {action.kind === "save"
                    ? text("Save", "Sauvegarder")
                    : action.kind === "load"
                      ? text("Load", "Charger")
                      : text("New game", "Nouvelle partie")}
                </UI.Button>
              </UI.Group>
            </>
          )}
        </Show>
        <Show when={busy() || notice()}>
          <UI.Paragraph role="status">
            {busy() ? text("Checking save…", "Vérification…") : notice()}
          </UI.Paragraph>
        </Show>
      </UI.Group>
    </UI.Dialog>
  )
}
