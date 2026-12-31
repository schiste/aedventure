import * as UI from "./design/elements"
import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js"
import {
  BRESME_ROAD,
  BRESME_ROUTE,
  GROTTO,
  LINDQUIST,
  LEAFLET,
  type Crossing,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Marginalia, Prospectus } from "./leaflet"
import { DiaryLeaves } from "./crossing-log"
import { Icon } from "./glyph"
import { ART } from "./art"
import { center, HEX_KM, outline } from "./world-hex"
import { bends } from "./terrain/road"
import "./design/prologue.css"

type Point = [number, number]
function sketch([q, r]: Point): Point {
  const [x, y] = center(q, r, 100)
  return [x - 75, y + 100]
}

// The paper describes one historical road. Reading it never consults the
// live movement options or grants knowledge of the cells around the Studio.
const archive: Record<number, Point> = {
  0: [6, 0],
  1: [5, 0],
  8: [4, 1],
  3: [3, 1],
  9: [2, 2],
  10: [1, 2],
  6: [0, 3],
}
const stages = BRESME_ROUTE.slice(1)
const roadKm = stages.length * HEX_KM

export function Paper(p: { trip?: Crossing | null; fr: boolean; at?: number }) {
  const stops = p.trip?.stops ?? archive
  const label = (id: number) => BRESME_ROAD[id].name[p.fr ? 1 : 0]
  const stamp = (id: number) => "translate(" + sketch(stops[id]).join(" ") + ")"
  const course = bends(BRESME_ROUTE.map((id) => sketch(stops[id])))
    .flat()
    .join(" ")
  const grid = outline(100)
  const row = Math.sqrt(3) * 50
  return (
    <UI.Drawing
      class="folded-map"
      data-old-map=""
      viewBox="0 0 600 672"
      role="img"
      aria-label={
        LEAFLET.description[p.fr ? 1 : 0] +
        " " +
        (p.fr
          ? "De la Bresme vers l’ouest, " + roadKm + " km jusqu’au Studio Echo"
          : "From Bresme west to Studio Echo, " + roadKm + " km")
      }
    >
      <Prospectus />
      <UI.Layer transform="translate(0 120)">
        <UI.Definitions>
          <UI.Gradient id="forest-wash" x1="5%" y1="0%" x2="95%" y2="100%">
            <UI.Stop stop-color="#b3a052" />
            <UI.Stop offset=".45" stop-color="#617d4e" />
            <UI.Stop offset=".67" stop-color="#a8a952" />
            <UI.Stop offset="1" stop-color="#517458" />
          </UI.Gradient>
          <UI.Pattern id="forest-ink" patternUnits="userSpaceOnUse" width="56" height="39">
            <UI.Layer stroke="#3b4934" stroke-width="1.25" stroke-linejoin="round" fill="none">
              <UI.Path
                d="M4 28Q-2 22 5 17Q7 7 15 13Q23 19 18 25L9 29ZM23 14L32 1 36 10 34 9 39 15Z"
                fill="#75804a"
              />
              <UI.Path d="M39 31Q35 26 40 23Q36 18 43 15Q52 10 52 21Q59 30 49 32Z" fill="#9c9b57" />
              <UI.Path d="M11 18L9 34M6 22L10 28 15 21M2 35L18 33M32 9L31 19M25 20L40 19M44 21L45 37M49 24L45 30 41 27M37 37L52 35M24 28L27 24M29 29L32 25M8 5L13 4" />
              <UI.Path d="M4 21Q4 14 10 14M43 20L47 16" stroke="#f8dfa1" stroke-width="2" />
            </UI.Layer>
          </UI.Pattern>
          <UI.Pattern
            id="furrows"
            patternUnits="userSpaceOnUse"
            width="12"
            height="12"
            patternTransform="rotate(18)"
          >
            <UI.Path d="M0 4H12M0 8H12" stroke="#996331" stroke-width="1" />
            <UI.Path d="M0 1H12" stroke="#f9dda0" stroke-width="2" />
          </UI.Pattern>
          <UI.Path
            id="furrow-shapes"
            d="M160 300L197 314 168 378 127 371ZM184 404L201 353 295 372 271 428ZM310 202L352 213 323 253 288 245ZM35 313L58 250 111 269 78 312ZM435 87L468 89 450 140 422 137ZM505 127L556 110 571 151 521 164Z"
          />
          <UI.Path
            id="groves"
            d="M20 194Q77 188 99 154L151 163 186 129Q199 161 254 172L208 198 139 176Q107 198 90 255L20 267ZM182 22L334 19 342 52Q330 85 304 108L249 89 226 119 207 90ZM409 272Q491 249 528 219L579 233 579 345 530 339 531 314Q490 336 477 335Z"
          />
          <UI.Path
            id="river-ink"
            d="M394 16C321 95 501 79 390 121S343 219 354 262S373 333 304 390Q292 416 323 440"
          />
          <UI.Pattern id="ink-hex" patternUnits="userSpaceOnUse" x="25" y="100" width="100" height={row * 2}>
            <UI.Layer fill="none" stroke="#996331" stroke-width="1.25">
              <UI.Path d={grid} />
              <UI.Path d={grid} transform="translate(100 0)" />
              <UI.Path d={grid} transform={"translate(50 " + row + ")"} />
              <UI.Path d={grid} transform={"translate(0 " + row * 2 + ")"} />
              <UI.Path d={grid} transform={"translate(100 " + row * 2 + ")"} />
            </UI.Layer>
          </UI.Pattern>
        </UI.Definitions>
        <UI.Rect x="17" y="17" width="566" height="428" fill="url(#ink-hex)" opacity=".34" />
        <UI.Layer fill="none" stroke="#486558" stroke-linejoin="round" stroke-linecap="round">
          <UI.Path d="M20 17H580M20 20H580" stroke="#15474c" />
          <UI.Layer opacity=".46">
            <UI.Stamp
              href="#groves"
              fill="url(#forest-wash)"
              opacity=".55"
              stroke-width="4"
              stroke="#789856"
            />
            <UI.Stamp href="#groves" fill="url(#forest-ink)" opacity=".82" stroke-width=".7" />
            <UI.Stamp href="#furrow-shapes" fill="#da9e45" opacity=".48" />
            <UI.Stamp href="#furrow-shapes" fill="url(#furrows)" opacity=".68" />
            <UI.Layer opacity=".54">
              <UI.Path d="M27 166Q91 141 136 153L169 132 156 87 128 59M28 171Q77 147 137 157M42 144L34 151M48 146L40 155M54 144L46 153M63 143L56 151M73 144L66 150M82 141L75 150M90 143L86 148M101 142L98 148M109 144L107 149M116 143L114 150M126 146L121 151" />
              <UI.Path d="M369 256Q384 277 405 286T460 350Q482 334 509 333M369 265Q381 280 406 292T457 354M383 270L389 263M388 272L395 266M394 275L401 268M399 277L406 270M405 280L411 274M410 282L416 276M413 284L421 280M420 287L425 283M424 291L430 287M427 296L434 291M433 301L438 295M436 306L444 299M440 311L448 304M446 315L451 309M448 320L455 314M451 325L459 319M455 331L462 325M458 336L467 331" />
            </UI.Layer>
          </UI.Layer>
          <UI.Layer opacity=".68">
            <UI.Stamp href="#river-ink" stroke="#65764e" stroke-width="21" opacity=".22" />
            <UI.Stamp href="#river-ink" stroke="#375951" stroke-width="12" />
            <UI.Stamp href="#river-ink" stroke="#78a79c" stroke-width="8" />
            <UI.Stamp
              href="#river-ink"
              stroke="#d7e4c6"
              stroke-width="1.7"
              transform="translate(-2 0)"
              stroke-dasharray="39 8 18 3"
            />
            <UI.Path
              d="M208 210C339 90 295 343 352 315M564 420C569 373 485 329 350 362S190 432 35 358"
              stroke="#5d827a"
              stroke-width="3"
            />
            <UI.Layer stroke-width="3" stroke="#254644">
              <Show when={p.trip && !p.trip.active && p.trip.visited.includes(6)}>
                <UI.Path
                  data-studio-sketch=""
                  d="M40 351V331L57 314L75 332V348H40M58 315L93 318L105 334L75 332M91 318V306H96V323M77 348H100V334M52 348V336H61V348M83 338H89M41 414Q64 417 193 409"
                />
              </Show>
              <UI.Path d="M488 105L506 81L525 78L539 86L549 85L564 108Z" fill="#bd9460" />
              <UI.Path d="M504 106Q520 62 540 106Z" fill="#503722" />
              <UI.Path
                d="M496 101L508 86 520 81M539 92L550 105M544 90L554 102M548 89L557 102"
                stroke-width="1.3"
              />
              <UI.Path d="M215 201L218 174Q226 162 236 173L239 200ZM218 180L235 179" fill="#e1c383" />
              <UI.Path d="M223 186L223 194M228 185L233 194M233 185L228 194" stroke-width="1.8" />
              <UI.Layer transform="translate(273 246) rotate(-6)" stroke-width="2.5">
                <UI.Path d="M-21 -10H24L19 4H-16ZM-18 -3H20M0 4H37L48 -2" fill="#ae7247" />
                <UI.Circle cx="-10" cy="8" r="9" fill="#efcb86" />
                <UI.Circle cx="14" cy="8" r="7" fill="#efcb86" />
                <UI.Path d="M-16 2L-4 14M-16 14L-4 2M10 4L18 12M18 4L10 12" stroke-width="1.6" />
              </UI.Layer>
              <UI.Path
                d="M49 288L47 262H53L54 288ZM88 287L87 259H93L94 288ZM53 267L87 265M54 280L86 279M54 280L87 265"
                fill="#ae7247"
              />
            </UI.Layer>
          </UI.Layer>
          <UI.Polyline points={course} stroke="#fff1cd" stroke-width="12" />
          <UI.Polyline points={course} stroke="#b32644" stroke-width="4.5" />
          <For each={stages}>
            {(id, index) => (
              <UI.Layer transform={stamp(id)}>
                <UI.Circle data-mark={id} r="16" stroke-width="2.5" stroke="#ffe8b8" fill="#b32142" />
                <UI.Lettering
                  y="8"
                  text-anchor="middle"
                  fill="#fff1cd"
                  stroke="none"
                  font-family="Caveat, cursive"
                  font-size="24"
                  font-weight="600"
                >
                  {index() + 1}
                </UI.Lettering>
              </UI.Layer>
            )}
          </For>
          <Show when={p.at != null}>
            <UI.Layer data-road-pin={p.at} transform={stamp(p.at!)}>
              <UI.Circle r="21" stroke="#fff1cd" stroke-width="9" />
              <UI.Circle r="21" stroke="#005648" stroke-width="6" />
              <UI.Path d="M-10 31L0 22L10 31Z" stroke="#005648" stroke-width="3" fill="#005648" />
            </UI.Layer>
          </Show>
          <UI.Path d="M28 183H128M28 176v14M78 177v12M128 176v14M53 180v6M103 180v6" stroke-width="3" />
        </UI.Layer>
        <UI.Layer
          font-family="Arial, Helvetica, sans-serif"
          fill="#163e47"
          font-weight="bold"
          font-size="24"
          stroke="#f6e5bb"
          stroke-width="4"
          paint-order="stroke"
        >
          <UI.Lettering x="481" y="60">
            Bresme
          </UI.Lettering>
          <UI.Lettering x="34" y="405" font-size="24">
            Studio Echo
          </UI.Lettering>
          <UI.Lettering x="57" y="175" font-size="21">
            {HEX_KM} km
          </UI.Lettering>
          <UI.Layer font-family="Caveat, cursive" font-size="29" font-weight="600" fill="#183683">
            <UI.Lettering x="445" y="65" text-anchor="end" transform="rotate(-8 445 65)">
              {label(1)}
            </UI.Lettering>
            <UI.Lettering x="400" y="191" transform="rotate(5 400 191)">
              {label(8)}
            </UI.Lettering>
            <UI.Lettering x="251" y="227" transform="rotate(-4 251 227)">
              {label(3)}
            </UI.Lettering>
            <UI.Lettering x="135" y="321" transform="rotate(-8 135 321)">
              {label(9)}
            </UI.Lettering>
            <UI.Lettering x="46" y="234" transform="rotate(-5 46 234)">
              {label(10)}
            </UI.Lettering>
          </UI.Layer>
        </UI.Layer>
      </UI.Layer>
      <Marginalia fr={p.fr} />
      <UI.Rect width="600" height="672" fill="url(#screen-print)" opacity=".085" />
    </UI.Drawing>
  )
}

export function MapItem(p: {
  game: SimulationSnapshot
  trip?: Crossing | null
  fr: boolean
  hero: SimulationSnapshot["heroMap"]
  close: () => void
}) {
  const t = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  const at = createMemo(() => {
    const stops = p.trip?.stops ?? archive
    return BRESME_ROUTE.find((id) => {
      const [q, r] = stops[id]
      return q === p.hero.q && r === p.hero.r
    })
  })
  // Both sides of the threshold share a coordinate. Do not write a daylight
  // entry in the journal until the player has actually left the grotto.
  const place = (id: number) => (id === 0 && p.trip?.inside ? GROTTO : BRESME_ROAD[id])
  const [enlarged, enlarge] = createSignal(false)
  const magnify = (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    const pane = event.currentTarget
    const box = pane.getBoundingClientRect()
    const nearX = event.detail ? event.clientX - box.left : box.width / 2
    const nearY = event.detail ? event.clientY - box.top : box.height / 2
    enlarge(!enlarged())
    // Keep the touched point in view. Native scrolling takes over for panning.
    pane.scrollTo(enlarged() ? nearX * 2 - box.width / 2 : 0, enlarged() ? nearY * 2 - box.height / 2 : 0)
  }
  let dialog!: HTMLDialogElement
  let fold!: HTMLButtonElement
  onMount(() => {
    const opener = document.activeElement
    dialog.showModal()
    fold.focus({ preventScroll: true })
    onCleanup(() => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    })
  })
  return (
    <UI.Dialog
      ref={dialog}
      class="map-item"
      aria-labelledby="map-item-name"
      onCancel={(e) => {
        e.preventDefault()
        p.close()
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <UI.Header>
        <UI.Group>
          <UI.Hint>{t(LEAFLET.author)}</UI.Hint>
          <UI.Heading id="map-item-name">{t(LINDQUIST.titleMap)}</UI.Heading>
        </UI.Group>
        <UI.Button ref={fold} type="button" data-crossing="close" onClick={p.close}>
          <Icon name="close" />
          {t(["Fold", "Replier"])}
        </UI.Button>
      </UI.Header>
      <UI.Group class="map-pages">
        <UI.Group class="map-sheet">
          <UI.Button
            class="paper-lens"
            data-enlarge=""
            aria-pressed={enlarged()}
            aria-label={t(["Enlarge the leaflet", "Agrandir le dépliant"])}
            aria-description={t(LEAFLET.description)}
            onClick={magnify}
          >
            <Paper trip={p.trip} fr={p.fr} at={at()} />
          </UI.Button>
          <UI.Group class="map-location" data-road-position="">
            <Show when={at() != null} fallback={t(["Beyond this road", "Hors de cette route"])}>
              <UI.Inline aria-hidden="true" />
              {t(["You are here", "Ta position"])} · {t(place(at()!).name)}
            </Show>
          </UI.Group>
        </UI.Group>
        <UI.Section class="map-margin">
          <UI.Subheading>
            {t(["The west road", "La route de l’ouest"])}{" "}
            <UI.Inline>
              {roadKm} km · {stages.length} h
            </UI.Inline>
          </UI.Subheading>
          <UI.Paragraph>{t(LINDQUIST.instruction)}</UI.Paragraph>
          <UI.List class="map-stages">
            <For each={stages}>
              {(id, i) => (
                <UI.Item data-stage={i() + 1} aria-current={at() === id ? "location" : undefined}>
                  {t(BRESME_ROAD[id].name)}
                </UI.Item>
              )}
            </For>
          </UI.List>
          <Show when={p.trip?.active && p.trip.at !== 6}>
            <UI.Paragraph class="map-rule">{t(LINDQUIST.rule)}</UI.Paragraph>
          </Show>
          <UI.Paragraph class="map-aside">{t(LEAFLET.diary)}</UI.Paragraph>
          <UI.Disclosure
            data-journal=""
            onToggle={(event) => {
              const journal = event.currentTarget
              if (journal.open) journal.scrollIntoView({ block: "start" })
            }}
          >
            <UI.Summary>
              <Icon name="story" />
              {t(["Travel journal", "Carnet de voyage"])}{" "}
            </UI.Summary>
            <UI.Article class="map-origin">
              <UI.Image src={ART.bresme.src} alt={t(ART.bresme.alt)} />
              <UI.Subheading>{t(LINDQUIST.title)}</UI.Subheading>
              <UI.Paragraph>{t(LINDQUIST.memory)}</UI.Paragraph>
            </UI.Article>
            <UI.Subheading>{t(["My journey", "Ma route"])}</UI.Subheading>
            <DiaryLeaves game={p.game} fr={p.fr} />
          </UI.Disclosure>
        </UI.Section>
      </UI.Group>
    </UI.Dialog>
  )
}
