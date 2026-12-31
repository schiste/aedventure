import { preferences, pace } from "./preferences"
import { createSignal, onCleanup } from "solid-js"

// The simulation quotes a game hour as 60 clock units. This is the one
// playback setting. It never multiplies production, cooldowns or offline time.
type Walk = { local: boolean; path: number[]; external?: { local?: number[] } }
function playback(route: Walk, minutes: number) {
  const speed = pace()
  const scaled = (minutes * 1000 * speed) / 60
  // Test speed retains the exact 1 s/hour conversion. At reading speeds
  // a half-kilometre leg needs time for the eye to follow the brush.
  const path = route.local ? route.path : route.external?.local
  return path && speed !== 1 ? Math.max(scaled, (path.length - 1) * 400 * speed) : scaled
}

export type Bearing = { x: number; y: number; alt: boolean; shift: boolean }
const arrows = new Map([
  ["ArrowRight", [1, 0]],
  ["ArrowLeft", [-1, 0]],
  ["ArrowUp", [0, -1]],
  ["ArrowDown", [0, 1]],
])

// Roll two physical keys into one intent. A released single key doesn't
// wait for the chord window. Holding, repeating or releasing the second
// key cannot manufacture another turn.
export function arrowInput(step: (direction: Bearing) => void) {
  const held = new Set<string>()
  let pending: Bearing | undefined
  let timer: number | undefined
  const reset = () => {
    clearTimeout(timer)
    pending = undefined
    held.clear()
  }
  const flush = () => {
    clearTimeout(timer)
    const d = pending
    pending = undefined
    if (d && (d.x || d.y)) step(d)
  }
  const release = (e: KeyboardEvent) => {
    if (held.delete(e.key) && !held.size) flush()
  }
  const down = (e: KeyboardEvent) => {
    const pair = arrows.get(e.key)
    if (!pair || e.metaKey || e.ctrlKey || e.defaultPrevented) return false
    e.preventDefault()
    if (e.repeat || held.has(e.key)) return true
    held.add(e.key)
    const [x, y] = pair
    if (held.size === 1) {
      pending = { x, y, alt: e.altKey, shift: e.shiftKey }
      timer = window.setTimeout(flush, 120)
    } else if (pending) {
      pending.x += x
      pending.y += y
      pending.alt ||= e.altKey
      flush()
    }
    return true
  }
  window.addEventListener("keyup", release, true)
  window.addEventListener("blur", reset)
  document.addEventListener("visibilitychange", reset)
  onCleanup(() => {
    reset()
    window.removeEventListener("keyup", release, true)
    window.removeEventListener("blur", reset)
    document.removeEventListener("visibilitychange", reset)
  })
  return { down, reset }
}

// The departure remains the last committed save until the quoted time
// elapses. The worker rechecks risk and origin on arrival. Keep controls
// locked until the worker replies, including with reduced motion enabled.
export function useJourney<T extends Walk>() {
  const [durationMs, setDuration] = createSignal(0)
  const [trip, setTrip] = createSignal<T>()
  const [fraction, setFraction] = createSignal(0)
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  const still = () => reduced.matches || preferences().reducedMotion
  let handle = 0,
    timer = 0
  const busy = () => trip() !== undefined
  const clear = () => {
    cancelAnimationFrame(handle)
    clearTimeout(timer)
  }
  onCleanup(clear)
  const start = (route: T, seconds: number, submit: (ack: () => void) => void) => {
    if (busy() || !(seconds > 0)) return
    const duration = playback(route, seconds)
    setDuration(duration)
    setFraction(0)
    setTrip(() => route)
    const departure = performance.now()
    const frame = (now: number) => {
      setFraction(Math.max(0, Math.min(1, (now - departure) / duration)))
      if (!still() && now - departure < duration) handle = requestAnimationFrame(frame)
    }
    if (!still()) handle = requestAnimationFrame(frame)
    timer = window.setTimeout(() => {
      cancelAnimationFrame(handle)
      setFraction(1)
      submit(() => setTrip(undefined))
    }, duration)
  }
  return { start, trip, busy, durationMs, progress: () => (still() ? 0 : fraction()) }
}

type Point = [number, number]
export function along(path: number[], progress: number, at: (i: number) => Point): Point {
  const step = progress * (path.length - 1)
  const i = Math.min(Math.floor(step), path.length - 2)
  const t = step - i
  const [x, y] = at(path[i]),
    [u, v] = at(path[i + 1])
  return [x + (u - x) * t, y + (v - y) * t]
}
