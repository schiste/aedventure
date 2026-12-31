import { paintSurface } from "../design/geometry"
import * as UI from "../design/elements"
import * as geometry from "../design/geometry"
import { createMemo, Index } from "solid-js"
import { DISCOVERY_SITES } from "@aedventure/add-runtime-client"
import { surveyPoints, type Atlas } from "./geography"
import { fadeAt, labelPitch, localPitch, townPitch } from "./zoom"

type Bounds = { left: number; top: number; right: number; bottom: number }
type Point = readonly [number, number]
type Address = readonly [q: number, r: number, section: number]
type Known = (...address: Address) => boolean
type Label = {
  x: number
  y: number
  name: string
  source: string
  kind: string
  address?: Address
  regional: boolean
  minPitch: number
  face: (typeof faces)[keyof typeof faces]
  width: number
}

const faces = {
  commune: { font: "600 15px Georgia, serif", ink: "#263337", dot: "#fff2ac", radius: 3.4 },
  hamlet: { font: "500 12px system-ui, sans-serif", ink: "#3d382f", dot: "#fff2cb", radius: 2 },
  landmark: { font: "italic 14px Georgia, serif", ink: "#54323c", dot: "#f4a668", radius: 2.5 },
  water: { font: "italic 14px Georgia, serif", ink: "#23435c", dot: "#87dde7", radius: 2.5 },
}

// The landmark extract is already clipped to the 127 hexes. Unlike the centre
// of a game hex, each point here is an actual OSM position, in metres relative
// to the same origin as the painted landscape. Measure each name just once.
const prepared = new WeakMap<Atlas, Label[]>()
function prepare(atlas: Atlas): Label[] {
  const cached = prepared.get(atlas)
  if (cached) return cached
  const meter = paintSurface().getContext("2d")
  const scale = 20 / atlas.pitch
  // The atlas begins with the eleven REGION_PLACES commune references.
  // Their modern seats can differ from their authored sites by an entire
  // hex. Do not draw a second Ambillou, for example, on a different road.
  const gameNames = new Set(atlas.places.slice(0, 11).map((place) => place.name))
  // A real hamlet on the river also bears the name of the story caves.
  gameNames.add("Bresme")
  // Resolve sources once with the survey's exact boundary tie-breaks.
  // Cache only geography here. Knowledge belongs to the current save.
  const addresses = new Map<string, Address>()
  for (const key of Object.keys(atlas.terrain)) {
    const [q, r] = key.split(",").map(Number)
    for (const point of surveyPoints(atlas, q, r)) addresses.set(point.source, [q, r, point.index])
  }
  const authored = new Set(DISCOVERY_SITES.map((site) => site[4]))
  const labels = atlas.landmarks
    .filter(([, , name]) => !gameNames.has(name))
    .map(([u, v, name, kind, source], i) => {
      const centre = kind === "village" || kind === "town" || kind === "city"
      // Some actual commune centres also anchor fictional discoveries.
      // Those exact pins need a lead, even at the regional zoom level.
      const regional = centre && !authored.has(source)
      const address = addresses.get(source)
      const hamlet = kind === "hamlet"
      const water = kind === "spring" || kind === "watermill"
      const face = centre ? faces.commune : hamlet ? faces.hamlet : water ? faces.water : faces.landmark
      const minPitch = labelPitch(kind, i)
      if (meter) meter.font = face.font
      const width = Math.ceil(meter?.measureText(name).width ?? name.length * 8) + 4
      return { x: u * scale, y: v * scale, name, source, kind, address, regional, minPitch, face, width }
    })
    .sort((a, b) => a.minPitch - b.minPitch)
  prepared.set(atlas, labels)
  return labels
}

function overlaps(a: Bounds, b: Bounds) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

// Lay out in CSS pixels. A single inverse transform below holds both type
// and dots at a constant size throughout a pinch, including between levels.
function layout(
  points: Label[],
  known: Known,
  px: number,
  view: Bounds,
  avoid: readonly Point[],
  markers: readonly Point[],
) {
  const shown: { point: Label; dx: number; dy: number; sign: boolean }[] = []
  const k = px / 20
  const frame = {
    left: view.left * k + 5,
    top: view.top * k + 5,
    right: view.right * k - 5,
    bottom: view.bottom * k - 5,
  }
  // The caller already excludes the header, story and lens/OSM scale.
  // The quick slot and inventory occupy the remaining upper-left corner.
  const occupied: Bounds[] = [{ ...frame, right: frame.left + 95, bottom: frame.top + 48 }]
  for (const [u, v] of avoid) {
    const x = u * k
    const y = v * k
    // Settlement roofs, flags and Hero, plus the names above or below them.
    // At 500 m the section signs replace the old names and occupy their
    // own measured positions below. Leave space for the walker.
    if (px >= localPitch) {
      occupied.push({ left: x - 48, right: x + 44, top: y - 30, bottom: y + 30 })
      continue
    }
    occupied.push({ left: x - 58, right: x + 61, top: y - 53, bottom: y + 34 })
    const pitch = Math.min(px, 145)
    for (const baseline of [-pitch * 0.62, pitch * 0.34, pitch * 0.55 + 14]) {
      occupied.push({ left: x - 65, right: x + 65, top: y + baseline - 18, bottom: y + baseline + 5 })
    }
  }
  const radius = Math.min(0.06 * px, 26)
  const signs: Point[] = []
  for (const [u, v] of markers) {
    const x = u * k,
      y = v * k
    if (
      x + radius < frame.left ||
      x - radius > frame.right ||
      y + radius < frame.top ||
      y - radius > frame.bottom
    )
      continue
    signs.push([x, y])
    occupied.push({ left: x - radius, top: y - radius, right: x + radius, bottom: y + radius })
  }
  const names = new Set<string>()
  const spacing = 1 - fadeAt(px, townPitch, 315)
  for (const point of points) {
    if (point.minPitch > px) break
    const x = point.x * k
    const y = point.y * k
    if (x < frame.left || y < frame.top || x > frame.right || y > frame.bottom || names.has(point.name))
      continue
    if (!point.regional && (!point.address || !known(...point.address))) continue
    const half = point.width / 2
    // At survey scale a mill or castle may coincide with the discovery
    // illustration. Label that actual building directly. A second dot and
    // collision box at its centre would hide every caption on a phone.
    const sign = signs.some(([u, v]) => Math.abs(x - u) < 1 && Math.abs(y - v) < 1)
    const inset = Math.min(
      half * 0.6,
      Math.max(-half * 0.6, Math.max(frame.left + half, Math.min(frame.right - half, x)) - x),
    )
    for (const [dx, dy] of sign
      ? [
          [inset, radius + 12],
          [inset, -radius - 12],
          [half + radius + 2, 0],
          [-half - radius - 2, 0],
        ]
      : [
          [half + 6, 0],
          [-half - 6, 0],
          [0, -16],
          [0, 16],
        ]) {
      const box = sign
        ? {
            left: x + dx - half,
            right: x + dx + half,
            top: y + dy - 10,
            bottom: y + dy + 10,
          }
        : {
            left: x + Math.min(-5, dx - half),
            right: x + Math.max(5, dx + half),
            top: y + Math.min(-5, dy - 10),
            bottom: y + Math.max(5, dy + 10),
          }
      if (
        box.left < frame.left ||
        box.right > frame.right ||
        box.top < frame.top ||
        box.bottom > frame.bottom ||
        occupied.some((other) => overlaps(box, other))
      )
        continue
      shown.push({ point, dx, dy, sign })
      names.add(point.name)
      const gap = 11 + 42 * spacing
      occupied.push({
        left: box.left - gap,
        right: box.right + gap,
        top: box.top - gap * 0.55,
        bottom: box.bottom + gap * 0.55,
      })
      break
    }
  }
  return shown
}

export function PlaceNames(p: {
  atlas: Atlas
  known: Known
  visible?: (x: number, y: number) => boolean
  px: number
  bounds: Bounds
  avoid: readonly Point[]
  markers: readonly Point[]
}) {
  const visible = createMemo(() =>
    p.px < townPitch
      ? []
      : layout(
          prepare(p.atlas).filter(({ x, y }) => p.visible?.(x, y) ?? true),
          p.known,
          p.px,
          p.bounds,
          p.avoid,
          p.markers,
        ),
  )
  return (
    <UI.Layer
      data-place-names=""
      pointer-events="none"
      aria-hidden="true"
      transform={"scale(" + 20 / p.px + ")"}
      stroke-linejoin="round"
    >
      <Index each={visible()}>
        {(label) => {
          const point = () => label().point
          const face = () => point().face
          return (
            <UI.Layer
              data-osm={point().source}
              data-kind={point().kind}
              opacity={fadeAt(p.px, point().minPitch, 35)}
              transform={"translate(" + (point().x * p.px) / 20 + " " + (point().y * p.px) / 20 + ")"}
            >
              <UI.Circle
                r={label().sign ? 0 : face().radius}
                fill={face().dot}
                stroke="#3b3637"
                stroke-width="1.25"
              />
              <UI.Lettering
                x={label().dx}
                y={label().dy + 4.3}
                text-anchor="middle"
                paint-order="stroke"
                stroke="#ffefd7"
                stroke-opacity=".92"
                stroke-width="3"
                fill={face().ink}
                style={geometry.typeface(face().font)}
              >
                {point().name}
              </UI.Lettering>
            </UI.Layer>
          )
        }}
      </Index>
    </UI.Layer>
  )
}
