// The only dynamic UI styles. Inputs are derived from simulation, layout,
// the user's text setting or projection of the two painted maps.
export const progress = (value: number, total = 1) => ({
  width: Math.max(0, Math.min(1, total > 0 ? value / total : 0)) * 100 + "%",
})
export const rings = (count: number) => ({ "--rings": count })
export const reading = (scale: number) => ({ "--reading": String(scale) })
export const duration = (ms: number) => ({ "--duration": ms + "ms" })
export const lot = (x: number, y: number) => ({ left: x + "%", top: y + "%" })
export const dungeon = (index: number) => ({
  transform: `translate(${(index % 9) * 100}%,${Math.floor(index / 9) * 100}%)`,
})
export const delay = (seconds: number) => ({ "animation-delay": seconds + "s" })
export const courier = (index: number, target: string) => ({
  "--base": `translate(${418 + (index % 4) * 55}px,${297 + (index % 3) * 15}px)`,
  "--end": target,
  "--speed": 11 + index * 0.84 + "s",
  "--delay": -3 - index * 2.7 + "s",
})
export const shade = (light: number) => ({ "--cave-shade": light })
export const stride = (angle: string) => ({ "--stride": angle })
export const mask = (path?: string) => ({ "clip-path": path })
export const painting = (transform: string, width?: number) => ({
  transform,
  width: width == null ? undefined : width + "px",
})
export const visible = (shown: boolean) => ({
  visibility: shown ? ("visible" as const) : ("hidden" as const),
})
export const typeface = (font: string) => ({ font })
export const marker = (position?: { left: string; top: string }) =>
  position && { left: position.left, top: position.top }

export function dock(node: HTMLElement, side: number, foot: number, max: number) {
  node.style.setProperty("--inset-side", side + "px")
  node.style.setProperty("--inset-foot", foot + "px")
  node.style.setProperty("--dock-max", max + "px")
}

export function zoom(layer: HTMLCanvasElement, opacity: number, x = 0, y = 0, scale = 1) {
  if (opacity) layer.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")"
  layer.style.opacity = String(opacity)
}

export function saveFile(url: string, filename: string) {
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
}

export const paintSurface = () => document.createElement("canvas")
