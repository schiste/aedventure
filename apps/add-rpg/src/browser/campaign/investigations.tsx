import { For, Show, createMemo, createSignal } from "solid-js"
import {
  BELONGINGS,
  HORIZON_CASES,
  type HorizonCommand,
  type Reading,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Frontier } from "./frontier"
import * as UI from "./design/elements"
import { range } from "./terrain/atlas-grid"
import { Icon } from "./glyph"
import "./design/investigations.css"

type Props = {
  game: SimulationSnapshot
  fr: boolean
  send: (action: HorizonCommand) => void
  /** In the atlas this previews a destination. It never issues a walk command. */
  choose?: (cell: number) => void
}

type Case = (typeof HORIZON_CASES)[number]
type Clue = Case["clues"][number]

// A different seal on every copy. A second ring marks all six recovered.
const seals: Record<string, string> = {
  drums: "M8 13Q16 18 24 13V22Q16 27 8 22ZM8 13Q16 9 24 13M9 15L13 23L17 16L21 23L24 14M8 6L20 13M23 6L13 13",
  stone: "M6 22L10 12L19 7L26 21H21Q16 10 12 22ZM10 12L15 14L20 10M6 25L24 25",
  rooster:
    "M7 23Q12 21 11 15Q10 10 15 11Q12 5 17 9Q22 4 20 11L25 14L21 15Q24 19 18 17L22 23ZM16 13H17M11 17L14 18",
  accordion:
    "M7 10L11 9V23L7 22ZM11 12L14 9L17 12L20 9L22 12M11 21L14 23L17 21L20 23L22 21M14 9V23M17 12V21M20 9V23M22 10H25V22H22ZM7 13H10M7 16H10M7 19H10",
  fund: "M6 11L25 9L26 21L7 23ZM7 12L17 17L25 10M7 22L14 16M19 16L26 21M12 8L20 7",
  promise:
    "M12 17Q7 17 8 12Q10 8 14 10Q19 11 17 15L13 20Q11 25 17 24Q22 22 22 18Q22 15 18 16L10 23M21 13L24 7M7 25L25 22",
}

function Seal(p: { name: string; complete: boolean }) {
  return (
    <UI.Drawing
      width="34"
      height="34"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      stroke-width="1.45"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <UI.Circle cx="16" cy="16" r="13" stroke-dasharray="27 2 15 1" />
      <Show when={p.complete}>
        <UI.Circle cx="16" cy="16" r="15" stroke-width="0.8" />
      </Show>
      <UI.Path d={seals[p.name]} />
    </UI.Drawing>
  )
}

export function Investigations(p: Props) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (pair: readonly string[]) => pair[Number(p.fr)]
  const story = () => p.game.campaign
  const h = () => story()?.horizon
  const book = () => h()?.dossier
  const o = () => p.game.horizon
  const onRoad = () => !!p.choose
  const at = () => o()?.at ?? -1
  const guess = (v: Case) => book()?.guesses[v.file]
  const available = () => !!o() && !h()?.encounter && !h()?.task && !h()?.diverted
  const solved = createMemo(() => {
    const held = new Set(story()?.inventory)
    const sites = new Set(
      h()
        ?.records.filter((r) => r.solved)
        .map((r) => r.cell),
    )
    const result = new Set<number>()
    for (const v of HORIZON_CASES)
      for (const clue of v.clues) if (held.has(clue.item) && sites.has(clue.cell)) result.add(clue.cell)
    return result
  })
  const held = (clue: Clue) => solved().has(clue.cell)
  const clues = (v: Case) => v.clues.filter(held)
  const present = createMemo(() => HORIZON_CASES.filter((v) => v.clues.some(held)))
  const linked = () => present().filter((v) => guess(v)?.linked).length
  const [picked, pick] = createSignal<number>()
  const current = createMemo(() => {
    if (onRoad()) return present().find((v) => v.clues.some((c) => c.cell === at() && held(c)))
    return (
      present().find((v) => v.file === picked()) ??
      present().find((v) => !guess(v)?.linked && clues(v).length >= 2) ??
      present().find((v) => !guess(v)?.linked) ??
      present()[0]
    )
  })
  const [open, unfold] = createSignal(false)
  const [page, show] = createSignal<number>()
  const active = () =>
    current()?.clues.find((c) => c.cell === page() && held(c)) ??
    current()?.clues.find((c) => c.cell === at() && held(c)) ??
    clues(current()!)[0]
  const examine = (file: number, choice: number) => {
    pick(file)
    p.send({ inquiry: { compare: { file, choice } } })
  }
  const leads = (v: Case) => {
    const nearest = (a: Clue, b: Clue) => range(at(), a.cell) - range(at(), b.cell)
    const local = v.clues.filter((c) => !held(c))
    if (local.length) return local.sort(nearest)
    return HORIZON_CASES.flatMap((group) => group.clues)
      .filter((c) => !held(c))
      .sort(nearest)
  }
  return (
    <>
    <Frontier {...p} />
    <Show when={current()}>
      {(v) => (
        <UI.Disclosure
          class="inquiry"
          data-inquiry={onRoad() ? "field" : "bag"}
          onToggle={(e) => unfold(e.currentTarget.open)}
        >
          <UI.Summary>
            {onRoad()
              ? t("Clue", "Indice") + " · " + txt(v().title) + " · " + clues(v()).length + "/6"
              : t("My investigations", "Mes enquêtes") + " · " + linked() + "/6"}
            <Show when={!onRoad() && o()?.reading?.home}> · {t("Sign", "Signer")}</Show>
          </UI.Summary>
          <Show when={open()}>
            <UI.Group class="inquiry-page">
              <Show when={!onRoad()}>
                <ReadingDesk {...p} linked={linked()} />
                <Show when={present().length > 1}>
                  <UI.Select
                    data-dossier=""
                    value={v().file}
                    aria-label={t("Choose a case", "Choisir une enquête")}
                    onChange={(e) => {
                      pick(Number(e.currentTarget.value))
                      show(undefined)
                    }}
                  >
                    <For each={present()}>
                      {(item) => (
                        <UI.Option value={item.file}>
                          {guess(item)?.linked ? "✓ " : ""}
                          {clues(item).length}/6 · {txt(item.title)}
                        </UI.Option>
                      )}
                    </For>
                  </UI.Select>
                </Show>
              </Show>
              <UI.Article class="inquiry-clue" data-fragment={active().cell}>
                <UI.Header>
                  <Seal name={v().name} complete={clues(v()).length === 6} />
                  <UI.Inline>
                    {txt(BELONGINGS[active().item].name)}
                    <UI.Hint>{active().place}</UI.Hint>
                  </UI.Inline>
                </UI.Header>
                <UI.Paragraph>{txt(active().fragment)}</UI.Paragraph>
                <Show when={clues(v()).length > 1}>
                  <UI.Group class="inquiry-tabs">
                    <For each={clues(v())}>
                      {(c, i) => (
                        <UI.Button
                          aria-label={c.place}
                          aria-pressed={active() === c}
                          data-copy={c.cell}
                          title={c.place}
                          onClick={() => show(c.cell)}
                        >
                          {i() + 1}
                        </UI.Button>
                      )}
                    </For>
                  </UI.Group>
                </Show>
              </UI.Article>
              <Show
                when={clues(v()).length >= 2}
                fallback={
                  <UI.Note>
                    {t(
                      "Find one more clue to compare these copies. Keep them in the bag.",
                      "Trouve un second indice pour comparer les copies. Elles restent dans le sac.",
                    )}
                  </UI.Note>
                }
              >
                <Show
                  when={guess(v())?.linked}
                  fallback={
                    <>
                      <UI.Strong>{txt(v().question)}</UI.Strong>
                      <Show when={guess(v())}>
                        <UI.Note aria-live="polite">{txt(v().hint)}</UI.Note>
                      </Show>
                      <For each={v().options}>
                        {(option, i) => (
                          <UI.Action
                            data-compare={i()}
                            disabled={!available() || guess(v())?.choice === i()}
                            onClick={() => examine(v().file, i())}
                          >
                            {txt(option)}
                          </UI.Action>
                        )}
                      </For>
                      <Show when={!available()}>
                        <UI.Note>
                          {t(
                            "Finish the current task before comparing clues.",
                            "Termine l’action en cours avant de comparer les indices.",
                          )}
                        </UI.Note>
                      </Show>
                    </>
                  }
                >
                  <UI.Group data-conclusion={v().name} aria-live="polite">
                    <UI.Paragraph>{txt(v().link)}</UI.Paragraph>
                    <Show
                      when={clues(v()).length === 6}
                      fallback={
                        <UI.Note>
                          {t(
                            "All six copies reveal a second entry.",
                            "Les six copies révèlent une seconde entrée.",
                          )}
                        </UI.Note>
                      }
                    >
                      <UI.Paragraph data-coda="">{txt(v().coda)}</UI.Paragraph>
                    </Show>
                  </UI.Group>
                </Show>
              </Show>
              <Show when={leads(v())[0]}>
                {(next) => (
                  <Show
                    when={onRoad()}
                    fallback={
                      <UI.Note>
                        {t("Next lead", "Piste suivante")} · {next().place}
                      </UI.Note>
                    }
                  >
                    <UI.PlaceLink data-lead={next().cell} onClick={() => p.choose?.(next().cell)}>
                      <Icon name="pin" size={16} />
                      <UI.Inline>
                        {t("See route", "Voir le chemin")} · {next().place}
                      </UI.Inline>
                    </UI.PlaceLink>
                  </Show>
                )}
              </Show>
              <Show when={onRoad()}>
                <UI.Note>
                  {linked()}/6 {t("cases linked", "enquêtes résolues")} ·{" "}
                  {linked() < 3
                    ? t("Link three to write your account.", "Résous-en trois pour écrire ton récit.")
                    : t("Check the bag at Studio Echo.", "Ouvre le sac à Studio Echo.")}
                </UI.Note>
              </Show>
            </UI.Group>
          </Show>
        </UI.Disclosure>
      )}
    </Show>
    </>
  )
}

function ReadingDesk(p: Props & { linked: number }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const book = () => p.game.campaign?.horizon?.dossier
  const offer = () => p.game.horizon?.reading
  const signed = () => book()?.reading
  const [proposal, propose] = createSignal<Reading>()
  const reward = (reading: Reading) =>
    reading === "share"
      ? t("Read to the crew", "Lire au groupe") + " · +" + offer()?.share + " " + t("memories", "souvenirs")
      : t("Seal my account", "Sceller mon récit") + " · +" + offer()?.seal + " notes"
  const signatures = ["share", "seal"] as const
  const send = (reading: Reading) => {
    const o = offer()
    if (!o?.home || !o[reading]) return
    p.send({ inquiry: { sign: { reading, parts: o.parts } } })
    propose(undefined)
  }
  return (
    <UI.Group class="inquiry-desk">
      <Show
        when={signed()}
        fallback={
          <Show when={p.linked < 3}>
            <UI.Note>
              {t(
                "Solve three cases, then sign at Studio Echo. Sharing earns memories. A private account earns notes.",
                "Résous trois enquêtes, puis signe à Studio Echo. Un récit partagé rapporte des souvenirs. Un récit privé rapporte des notes.",
              )}
            </UI.Note>
          </Show>
        }
      >
        <UI.Paragraph data-signed={signed()} aria-live="polite">
          {signed() === "share"
            ? t(
                "I read it out at supper. By the time the bowls came back, two people had corrected my spelling and one was crying.",
                "J’ai lu mon récit au souper. Avant le retour des bols, deux voisins avaient corrigé mon orthographe. Un autre pleurait.",
              )
            : t(
                "I sewed the names into my coat. At supper they asked if I’d mended the pocket. That was easier to answer.",
                "J’ai cousu les noms dans mon manteau. Au souper, on m’a demandé si j’avais réparé la poche. C’était plus facile à dire.",
              )}
        </UI.Paragraph>
        <UI.Note>
          {signed() === "share" ? t("Shared pages", "Pages partagées") : t("Private pages", "Pages privées")}{" "}
          · {book()?.paid}/12
        </UI.Note>
      </Show>
      <Show when={offer()}>
        {(o) => (
          <Show
            when={o().home}
            fallback={
              <UI.Note>{t("Return to Studio Echo to sign.", "Reviens à Studio Echo pour signer.")}</UI.Note>
            }
          >
            <UI.Strong>
              {signed()
                ? t("Add new pages", "Ajouter des pages")
                : t("Who should hear my account?", "À qui raconter ce que j’ai appris ?")}
            </UI.Strong>
            <Show
              when={!proposal()}
              fallback={
                <>
                  <UI.Note data-final-warning="">
                    {t(
                      "Permanent for all pages, even after retuning. You can still add discoveries.",
                      "Choix définitif pour toutes les pages, même après un nouvel accordage. Tu pourras encore ajouter des découvertes.",
                    )}
                  </UI.Note>
                  <UI.Primary data-sign={proposal()} onClick={() => send(proposal()!)}>
                    {t("Sign", "Signer")} · {reward(proposal()!)}
                  </UI.Primary>
                  <UI.TextButton onClick={() => propose(undefined)}>
                    {t("Keep thinking", "Réfléchir encore")}
                  </UI.TextButton>
                </>
              }
            >
              <Show when={!signed()}>
                <UI.Note>
                  {t(
                    "Each case earns a page. Gather all six clues for a second page. The choice applies to future pages too.",
                    "Chaque enquête vaut une page. Les six indices en valent une deuxième. Ton choix vaudra aussi pour les pages suivantes.",
                  )}
                </UI.Note>
              </Show>
              <For each={signatures}>
                {(reading) => (
                  <Show when={!signed() || signed() === reading}>
                    <UI.Action
                      data-reading={reading}
                      disabled={!o()[reading]}
                      onClick={() => (signed() ? send(reading) : propose(reading))}
                    >
                      {o()[reading]
                        ? reward(reading)
                        : reading === "seal"
                          ? t("Spend some notes first", "Dépense des notes d’abord")
                          : t("Memory full", "Souvenirs au maximum")}
                    </UI.Action>
                  </Show>
                )}
              </For>
            </Show>
          </Show>
        )}
      </Show>
    </UI.Group>
  )
}
