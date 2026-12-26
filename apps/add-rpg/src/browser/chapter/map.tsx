import { Index } from "solid-js"
import { TOURAINE, type SimulationSnapshot } from "@aedventure/add-runtime-client"

export function FieldMap(p: { game: SimulationSnapshot; fr: boolean }) {
  // The runtime uses axial coordinates. Render cells from that grid instead
  // of inferring safety from the modern villages' latitudes.
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <section class="field">
      <div class="eyebrow">{text("Acoustic survey", "Relevé acoustique")}</div>
      <svg
        viewBox="-145 -132 290 264"
        class="grid"
        role="img"
        aria-label={text("Bubble coverage", "Portée de la Bulle")}
      >
        <Index each={p.game.hexes}>
          {(cell) => {
            const x = () => cell().q * 17
            const y = () => (cell().r + cell().q / 2) * 19.63
            return (
              <g transform={`translate(${x()},${y()})`}>
                <title>
                  {cell().tileId} · {cell().q},{cell().r} · {cell().state}
                </title>
                <path class={cell().state} d="M-10.6 0 -5.3-9.2H5.3L10.6 0 5.3 9.2H-5.3Z" />
                {cell().distance === 0 && <circle r="4" fill="#ffffdf" />}
                {cell().q === 6 && cell().r === 0 && <path d="M-4 4L0-4 4 4Z" fill="#ffcc73" />}
              </g>
            )
          }}
        </Index>
      </svg>
      <div class="legend">
        <span>● Studio Echo</span>
        <span>▲ Bresme</span>
        <span>{text("Teal · safe", "Turquoise · sûr")}</span>
      </div>
      <p>
        {text(
          "Stored Bassline pushes the field across the terrain. Harmonics make it travel further. Spending can shrink it after a 10-second hold.",
          "Les Basses stockées étendent la Bulle sur le terrain. Les Harmoniques renforcent la portée. Une dépense peut la réduire après 10 secondes.",
        )}
      </p>
      <div class="eyebrow">{text("Before the Silence", "Avant le Silence")}</div>
      <p>
        {text(
          "Modern villages near the two sites. The six-hex journey is fictional.",
          "Les communes proches des deux sites. Le trajet de six cases est fictif.",
        )}
      </p>
      {TOURAINE.map((t) => (
        <div class="places">
          <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/relation/" + t.relation}>
            {t.name} ↗
          </a>
          <a target="_blank" rel="noreferrer" href={"https://www.wikidata.org/wiki/" + t.wikidata}>
            {t.wikidata}
          </a>
          <small>
            {t.lat.toFixed(5)}° N · {t.lon.toFixed(5)}° E
          </small>
        </div>
      ))}
      <a class="source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap contributors · ODbL
      </a>
    </section>
  )
}
